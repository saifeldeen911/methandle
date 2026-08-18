import type { FaultObservation, Finding, LoadingSignal } from './types';

const MUTATION_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const SUCCESS_WORD = /\b(?:success(?:ful(?:ly)?)?|succeed(?:ed)?)\b/i;
const COMPLETION_WORD = /\b(?:completed|created|saved|submitted|placed|confirmed)\b/i;
const ACTION_WORD = /\b(?:order|payment|checkout|request|submission|record|profile|account|transaction|operation|changes?)\b/i;
const NEGATION_WORD = /\b(?:not|never|no|failed|failure|error|unable|couldn't|could not|unsuccessful|cancelled|canceled)\b/i;
const HISTORICAL_WORD = /\b(?:previous|prior|earlier|last|former|already)\b/i;
const RUNTIME_EXCEPTION_PREFIX = /^(?:uncaught(?:\s+\(in promise\))?\s+)?(?:TypeError|ReferenceError|RangeError|SyntaxError|EvalError|URIError|AggregateError|Error)\s*:/i;
const UNHANDLED_REJECTION = /^UnhandledPromiseRejection(?:Warning)?\b/i;
const NETWORK_ERROR_CODE = /\b(?:ECONNREFUSED|ECONNRESET|ETIMEDOUT)\b/i;
const INTERNAL_SERVER_ERROR = /^Internal Server Error\.?$/i;
const TRACEBACK_HEADER = /^Traceback \(most recent call last\):$/i;
const PYTHON_STACK_FRAME = /^File ".+", line \d+(?:, in .+)?$/i;

interface SuccessSignal {
  value: string;
}

export type TechnicalErrorSignal = {
  source: 'visible-text';
  category:
    | 'runtime-exception'
    | 'network-error-code'
    | 'raw-json-error'
    | 'stack-trace'
    | 'generic-server-error';
  text: string;
  strength: 'strong' | 'medium';
};

export function classifyNewUncaughtPageException(
  observation: FaultObservation,
): Finding | undefined {
  if (observation.status !== 'verified' || !observation.faultFingerprint) {
    return undefined;
  }

  const baselineErrors = new Set(observation.baselineFingerprint.pageErrors);
  const newErrors = [...new Set(observation.faultFingerprint.pageErrors)]
    .filter((error) => !baselineErrors.has(error));

  if (newErrors.length === 0) {
    return undefined;
  }

  return {
    verdict: 'broken',
    confidence: 'high',
    rule: 'new-uncaught-page-exception',
    summary: 'Dependency failure introduced an uncaught page exception.',
    evidence: newErrors,
  };
}

export function classifyFaultObservation(observation: FaultObservation): Finding | undefined {
  if (!isFailedMutation(observation) || observation.injection.status === null) {
    return undefined;
  }

  const signal = findStrongSuccessSignal(observation.faultFingerprint?.meaningfulVisibleText ?? []);
  if (!signal) {
    return undefined;
  }

  return {
    verdict: 'broken',
    confidence: 'high',
    rule: 'failed-mutation-success-signal',
    summary: 'Failed mutation presented as success.',
    evidence: [
      `${formatDependency(observation)} was forced to return HTTP ${observation.injection.status}`,
      `visible success state appeared: ${JSON.stringify(signal.value)}`,
    ],
  };
}

export function extractTechnicalErrorSignals(observation: FaultObservation): TechnicalErrorSignal[] {
  if (!isVerifiedHttpFailure(observation)) {
    return [];
  }

  const baselineText = new Set(
    observation.baselineFingerprint.meaningfulVisibleText.map(normalizeVisibleText),
  );
  const signals: TechnicalErrorSignal[] = [];

  for (const value of observation.faultFingerprint?.meaningfulVisibleText ?? []) {
    const normalized = normalizeVisibleText(value);
    if (!normalized || baselineText.has(normalized)) {
      continue;
    }

    const signal = findTechnicalErrorSignal(normalized);
    if (signal) {
      signals.push(signal);
    }
  }

  return signals;
}

export function classifyRawTechnicalError(observation: FaultObservation): Finding | undefined {
  if (!isVerifiedHttpFailure(observation) || observation.injection.status === null) {
    return undefined;
  }

  const signals = extractTechnicalErrorSignals(observation);
  const signal = signals.find((candidate) => candidate.strength === 'strong') ?? signals[0];
  if (!signal) {
    return undefined;
  }

  return {
    verdict: 'broken',
    confidence: signal.strength === 'strong' ? 'high' : 'medium',
    rule: 'raw-technical-error-visible',
    summary: 'User-visible technical error detected.',
    evidence: [
      `${formatDependency(observation)} was forced to return HTTP ${observation.injection.status}`,
      `visible technical error (${signal.category}) appeared: ${JSON.stringify(signal.text)}`,
    ],
  };
}

export function classifyPersistentLoadingAfterFailure(
  observation: FaultObservation,
): Finding | undefined {
  if (!isVerifiedHttpFailure(observation) || observation.injection.status === null) {
    return undefined;
  }

  const faultFingerprint = observation.faultFingerprint;
  if (!faultFingerprint) {
    return undefined;
  }

  const baselinePersistent = new Set(
    observation.baselineFingerprint.loadingState?.persistent?.map(loadingSignalKey) ?? [],
  );
  const seenFaultSignals = new Set<string>();
  const newPersistentSignals = (faultFingerprint.loadingState?.persistent ?? [])
    .filter((signal) => {
      const key = loadingSignalKey(signal);
      if (baselinePersistent.has(key) || seenFaultSignals.has(key)) {
        return false;
      }
      seenFaultSignals.add(key);
      return true;
    })
    .filter((signal) => (
      signal.source === 'aria-busy'
      || signal.source === 'progressbar'
      || signal.source === 'status'
    ));
  const signal = newPersistentSignals.find((candidate) => (
    candidate.source === 'aria-busy' || candidate.source === 'progressbar'
  )) ?? newPersistentSignals.find((candidate) => candidate.source === 'status');
  const observationWindowMs = faultFingerprint.loadingState?.observationWindowMs ?? 0;

  if (!signal || observationWindowMs <= 0) {
    return undefined;
  }

  return {
    verdict: 'broken',
    confidence: signal.source === 'status' ? 'medium' : 'high',
    rule: 'persistent-loading-after-failure',
    summary: 'Semantic loading state persisted after an injected HTTP failure.',
    evidence: [
      `${formatDependency(observation)} was forced to return HTTP ${observation.injection.status}`,
      ...newPersistentSignals.map((candidate) => (
        `persistent loading signal (${candidate.source}) remained: ${formatLoadingText(candidate.text)}`
      )),
      `bounded loading observation window: ${observationWindowMs} ms`,
    ],
  };
}

function isFailedMutation(observation: FaultObservation): boolean {
  return isVerifiedHttpFailure(observation)
    && MUTATION_METHODS.has(observation.scenario.method.toUpperCase())
}

function isVerifiedHttpFailure(observation: FaultObservation): boolean {
  return observation.status === 'verified'
    && observation.scenario.fault === 'http-500'
    && observation.injection.matched
    && observation.injection.count === 1
    && observation.injection.status !== null
    && observation.injection.status >= 400
    && observation.faultFingerprint !== undefined;
}

function findStrongSuccessSignal(visibleText: string[]): SuccessSignal | undefined {
  for (const value of visibleText) {
    const normalized = normalizeVisibleText(value);
    if (!normalized || !isStrongSuccessText(normalized)) {
      continue;
    }

    return { value: normalized };
  }

  return undefined;
}

function isStrongSuccessText(value: string): boolean {
  if (NEGATION_WORD.test(value) || HISTORICAL_WORD.test(value)) {
    return false;
  }

  const hasSuccessWord = SUCCESS_WORD.test(value);
  const hasCompletionWord = COMPLETION_WORD.test(value);
  const hasActionWord = ACTION_WORD.test(value);

  return (hasSuccessWord && (hasCompletionWord || hasActionWord))
    || (hasCompletionWord && hasActionWord);
}

function findTechnicalErrorSignal(value: string): TechnicalErrorSignal | undefined {
  const jsonSignal = findRawJsonErrorSignal(value);
  if (jsonSignal) {
    return jsonSignal;
  }

  if (RUNTIME_EXCEPTION_PREFIX.test(value) || UNHANDLED_REJECTION.test(value)) {
    return {
      source: 'visible-text',
      category: 'runtime-exception',
      text: value,
      strength: 'strong',
    };
  }

  if (NETWORK_ERROR_CODE.test(value)) {
    return {
      source: 'visible-text',
      category: 'network-error-code',
      text: value,
      strength: 'strong',
    };
  }

  if (isStackTraceLine(value)) {
    return {
      source: 'visible-text',
      category: 'stack-trace',
      text: value,
      strength: 'strong',
    };
  }

  if (INTERNAL_SERVER_ERROR.test(value)) {
    return {
      source: 'visible-text',
      category: 'generic-server-error',
      text: value,
      strength: 'medium',
    };
  }

  return undefined;
}

function findRawJsonErrorSignal(value: string): TechnicalErrorSignal | undefined {
  if (!value.startsWith('{') || !value.endsWith('}')) {
    return undefined;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return undefined;
  }

  if (!parsed || Array.isArray(parsed) || typeof parsed !== 'object') {
    return undefined;
  }

  const record = parsed as Record<string, unknown>;
  const statusCode = readStatusCode(record.statusCode);
  const errorText = [record.error, record.message, record.exception]
    .filter((part): part is string => typeof part === 'string')
    .join(' ');
  const stackText = typeof record.stack === 'string' ? record.stack : '';

  if ((statusCode !== undefined && statusCode >= 500 && statusCode <= 599)
    || stackText.length > 0
    || isStrongTechnicalText(errorText)) {
    return {
      source: 'visible-text',
      category: 'raw-json-error',
      text: value,
      strength: 'strong',
    };
  }

  if (INTERNAL_SERVER_ERROR.test(errorText)) {
    return {
      source: 'visible-text',
      category: 'raw-json-error',
      text: value,
      strength: 'medium',
    };
  }

  return undefined;
}

function readStatusCode(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isInteger(value)) {
    return value;
  }

  if (typeof value === 'string' && /^\d{3}$/.test(value)) {
    return Number(value);
  }

  return undefined;
}

function isStrongTechnicalText(value: string): boolean {
  return RUNTIME_EXCEPTION_PREFIX.test(value)
    || UNHANDLED_REJECTION.test(value)
    || NETWORK_ERROR_CODE.test(value)
    || /\bHTTP\s+5\d{2}\b/i.test(value);
}

function isStackTraceLine(value: string): boolean {
  return TRACEBACK_HEADER.test(value)
    || PYTHON_STACK_FRAME.test(value)
    || /^at\s+.+\((?:[^)]*\d+:\d+|\.\.\.)\)$/i.test(value)
    || /^at\s+\S+:\d+:\d+$/i.test(value);
}

function normalizeVisibleText(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function loadingSignalKey(signal: LoadingSignal): string {
  return `${signal.source}\u0000${normalizeVisibleText(signal.text)}`;
}

function formatLoadingText(value: string): string {
  return value ? JSON.stringify(normalizeVisibleText(value)) : '(no accessible text)';
}

function formatDependency(observation: FaultObservation): string {
  const dependency = observation.scenario.dependency.trim();
  const method = observation.scenario.method.toUpperCase();

  return dependency.includes(' ') ? dependency : `${method} ${dependency}`;
}
