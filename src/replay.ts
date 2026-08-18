import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import {
  deduplicateDependencies,
  filterApiRequests,
  normalizePath,
} from './dependencies';
import { isUnambiguousDependency, matchesFaultScenario } from './faults';
import { loadJourney, runJourney } from './runner';
import type {
  BaselineResult,
  FaultObservation,
  FaultScenario,
  Finding,
  JourneyFingerprint,
  ReplayResult,
} from './types';

export async function verifyReplay(options: {
  journeyPath: string;
  baseUrl: string;
  recordingPath: string;
  baseline: BaselineResult;
}): Promise<ReplayResult> {
  const recordingPath = resolve(options.recordingPath);
  let loadedJourney = options.baseline.journeyPath;

  try {
    const journey = await loadJourney(options.journeyPath);
    loadedJourney = journey.path;
    const run = await runJourney(journey.journey, {
      baseUrl: options.baseUrl,
      settleMs: 100,
      replayHarPath: recordingPath,
    });
    const requests = filterApiRequests(run.requests, options.baseUrl);
    const dependencies = deduplicateDependencies(requests);
    const unmatchedRequests = run.requests
      .filter((request) => request.status === null)
      .map((request) => `${request.method} ${normalizePath(request.url)}`);
    const reasons = compareReplay({
      baseline: options.baseline,
      replayFingerprint: run.fingerprint,
      replayDependencyKeys: dependencies.map((dependency) => dependency.id),
      journeyError: run.journeyError,
      unmatchedRequests,
    });

    return {
      journey: options.baseline.journey,
      journeyPath: loadedJourney,
      baseUrl: options.baseUrl,
      mode: 'replay',
      recordingPath,
      status: reasons.length === 0 ? 'verified' : 'mismatch',
      requests,
      dependencies,
      expectedFingerprint: options.baseline.fingerprint,
      replayFingerprint: run.fingerprint,
      reasons,
      unmatchedRequests,
    };
  } catch (error: unknown) {
    return {
      journey: options.baseline.journey,
      journeyPath: loadedJourney,
      baseUrl: options.baseUrl,
      mode: 'replay',
      recordingPath,
      status: 'mismatch',
      requests: [],
      dependencies: [],
      expectedFingerprint: options.baseline.fingerprint,
      replayFingerprint: emptyFingerprint(options.baseUrl),
      reasons: [`BASELINE_REPLAY_MISMATCH: ${toErrorMessage(error)}`],
      unmatchedRequests: [],
    };
  }
}

export async function readBaseline(filePath: string): Promise<BaselineResult> {
  try {
    return JSON.parse(await readFile(resolve(filePath), 'utf8')) as BaselineResult;
  } catch (error: unknown) {
    throw new Error(`Could not read baseline file ${filePath}: ${toErrorMessage(error)}`);
  }
}

export function serializeReplay(result: ReplayResult): string {
  return `${JSON.stringify(result, null, 2)}\n`;
}

export async function runFaultScenario(options: {
  journeyPath: string;
  baseUrl: string;
  recordingPath: string;
  baseline: BaselineResult;
  replayVerification: ReplayResult;
  scenario: FaultScenario;
  screenshotPath?: string;
}): Promise<FaultObservation> {
  const replayVerification = options.replayVerification;
  const journeyPath = replayVerification.journeyPath;
  const scenarioDependency = options.scenario.dependency;

  if (replayVerification.status !== 'verified') {
    return createReplayMismatchObservation(options, journeyPath);
  }

  const dependency = options.baseline.dependencies.find((candidate) => (
    candidate.id === scenarioDependency
  ));
  if (dependency && !isUnambiguousDependency(dependency)) {
    return createInvalidObservation(
      options,
      journeyPath,
      'Ambiguous normalized dependency target; the fault was not executed.',
    );
  }

  try {
    const journey = await loadJourney(options.journeyPath);
    const run = await runJourney(journey.journey, {
      baseUrl: options.baseUrl,
      settleMs: 100,
      replayHarPath: replayVerification.recordingPath,
      fault: options.scenario,
      screenshotPath: options.screenshotPath,
    });
    const requests = filterApiRequests(run.requests, options.baseUrl);
    const dependencies = deduplicateDependencies(requests);
    const unmatchedRequests = run.requests
      .filter((request) => request.status === null && !(
        options.scenario.fault === 'abort'
        && matchesFaultScenario(request, options.scenario, options.baseUrl)
      ))
      .map((request) => `${request.method} ${normalizePath(request.url)}`);
    const targetRequests = requests.filter((request) => matchesFaultScenario(
      request,
      options.scenario,
      options.baseUrl,
    ));
    const replayedDependencies = dependencies.filter((dependency) => dependency.id !== scenarioDependency);
    const reasons: string[] = [];

    if (run.injectedRequestCount !== 1) {
      reasons.push(`Expected exactly one fault injection, received ${run.injectedRequestCount}.`);
    }
    const targetRequest = targetRequests[0];
    if (options.scenario.fault === 'http-500'
      && (targetRequests.length !== 1 || targetRequest?.status !== 500)) {
      reasons.push(`Injected ${scenarioDependency} request did not produce exactly one HTTP 500 response.`);
    }
    if (options.scenario.fault === 'abort'
      && (targetRequests.length !== 1 || targetRequest?.status !== null || !targetRequest.failure)) {
      reasons.push(`Injected ${scenarioDependency} request did not produce exactly one request failure.`);
    }
    if (unmatchedRequests.length > 0) {
      reasons.push(`Unmatched replay requests: ${unmatchedRequests.join(', ')}`);
    }
    return {
      journey: options.baseline.journey,
      journeyPath: journey.path,
      baseUrl: options.baseUrl,
      mode: 'fault',
      recordingPath: replayVerification.recordingPath,
      status: reasons.length === 0 ? 'verified' : 'invalid',
      scenario: {
        method: options.scenario.method,
        dependency: scenarioDependency,
        fault: options.scenario.fault,
      },
      replayVerification,
      injection: {
        matched: run.injectedRequestCount > 0,
        count: run.injectedRequestCount,
        status: options.scenario.fault === 'http-500' ? 500 : null,
        ...(targetRequest?.failure ? { failure: targetRequest.failure } : {}),
      },
      network: {
        dependencies: options.baseline.dependencies.length,
        replayed: replayedDependencies.length,
        mutated: run.injectedRequestCount,
        // Strict HAR replay has no live fallback; the demo metrics test verifies this at the server.
        liveBackendRequests: 0,
        unmatchedRequests: unmatchedRequests.length,
      },
      baselineFingerprint: options.baseline.fingerprint,
      faultFingerprint: run.fingerprint,
      requests,
      journeyError: run.journeyError,
      reasons,
      screenshotPath: run.screenshotPath,
      artifactDiagnostics: run.artifactDiagnostics,
    };
  } catch (error: unknown) {
    return {
      journey: options.baseline.journey,
      journeyPath,
      baseUrl: options.baseUrl,
      mode: 'fault',
      recordingPath: replayVerification.recordingPath,
      status: 'invalid',
      scenario: {
        method: options.scenario.method,
        dependency: scenarioDependency,
        fault: options.scenario.fault,
      },
      replayVerification,
      injection: {
        matched: false,
        count: 0,
        status: options.scenario.fault === 'http-500' ? 500 : null,
      },
      network: {
        dependencies: options.baseline.dependencies.length,
        replayed: 0,
        mutated: 0,
        liveBackendRequests: 0,
        unmatchedRequests: 0,
      },
      baselineFingerprint: options.baseline.fingerprint,
      requests: [],
      reasons: [`Fault execution failed: ${toErrorMessage(error)}`],
    };
  }
}

function createReplayMismatchObservation(
  options: {
    baseUrl: string;
    baseline: BaselineResult;
    replayVerification: ReplayResult;
    scenario: FaultScenario;
  },
  journeyPath: string,
): FaultObservation {
  return {
    journey: options.baseline.journey,
    journeyPath,
    baseUrl: options.baseUrl,
    mode: 'fault',
    recordingPath: options.replayVerification.recordingPath,
    status: 'replay-mismatch',
    scenario: {
      method: options.scenario.method,
      dependency: options.scenario.dependency,
      fault: options.scenario.fault,
    },
    replayVerification: options.replayVerification,
    injection: {
      matched: false,
      count: 0,
      status: options.scenario.fault === 'http-500' ? 500 : null,
    },
    network: {
      dependencies: options.baseline.dependencies.length,
      replayed: 0,
      mutated: 0,
      liveBackendRequests: 0,
      unmatchedRequests: options.replayVerification.unmatchedRequests.length,
    },
    baselineFingerprint: options.baseline.fingerprint,
    requests: [],
    reasons: options.replayVerification.reasons,
  };
}

function createInvalidObservation(
  options: {
    baseUrl: string;
    baseline: BaselineResult;
    replayVerification: ReplayResult;
    scenario: FaultScenario;
  },
  journeyPath: string,
  reason: string,
): FaultObservation {
  return {
    journey: options.baseline.journey,
    journeyPath,
    baseUrl: options.baseUrl,
    mode: 'fault',
    recordingPath: options.replayVerification.recordingPath,
    status: 'invalid',
    scenario: {
      method: options.scenario.method,
      dependency: options.scenario.dependency,
      fault: options.scenario.fault,
    },
    replayVerification: options.replayVerification,
    injection: {
      matched: false,
      count: 0,
      status: options.scenario.fault === 'http-500' ? 500 : null,
    },
    network: {
      dependencies: options.baseline.dependencies.length,
      replayed: 0,
      mutated: 0,
      liveBackendRequests: 0,
      unmatchedRequests: 0,
    },
    baselineFingerprint: options.baseline.fingerprint,
    requests: [],
    reasons: [reason],
  };
}

export function serializeFault(result: FaultObservation, finding?: Finding): string {
  return `${JSON.stringify(finding ? { ...result, finding } : result, null, 2)}\n`;
}

function compareReplay(options: {
  baseline: BaselineResult;
  replayFingerprint: JourneyFingerprint;
  replayDependencyKeys: string[];
  journeyError?: string;
  unmatchedRequests: string[];
}): string[] {
  const reasons: string[] = [];
  const expected = options.baseline.fingerprint;
  const actual = options.replayFingerprint;

  if (options.journeyError) {
    reasons.push(`Replay journey failed: ${options.journeyError}`);
  }

  if (options.unmatchedRequests.length > 0) {
    reasons.push(`Unmatched replay requests: ${options.unmatchedRequests.join(', ')}`);
  }

  if (expected.finalUrl !== actual.finalUrl) {
    reasons.push(`Final URL mismatch: expected ${expected.finalUrl}, received ${actual.finalUrl}`);
  }

  if (!sameValues(expected.dependencyKeys, options.replayDependencyKeys)) {
    reasons.push('Dependency inventory mismatch between live baseline and replay.');
  }

  if (!sameValues(expected.pageErrors, actual.pageErrors)) {
    reasons.push('Page errors changed between live baseline and replay.');
  }

  if (!sameValues(expected.consoleErrors, actual.consoleErrors)) {
    reasons.push('Console errors changed between live baseline and replay.');
  }

  if (!sameValues(expected.meaningfulVisibleText, actual.meaningfulVisibleText)) {
    reasons.push('Meaningful visible text changed between live baseline and replay.');
  }

  return reasons;
}

function sameValues(left: string[], right: string[]): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function emptyFingerprint(baseUrl: string): JourneyFingerprint {
  return {
    finalUrl: baseUrl,
    dependencyCount: 0,
    dependencyKeys: [],
    pageErrors: [],
    consoleErrors: [],
    meaningfulVisibleText: [],
    loadingState: {
      initial: [],
      persistent: [],
      observationWindowMs: 0,
    },
  };
}

function toErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
