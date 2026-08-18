import assert from 'node:assert/strict';
import test from 'node:test';
import {
  classifyFaultObservation,
  classifyNewUncaughtPageException,
  classifyPersistentLoadingAfterFailure,
  classifyRawTechnicalError,
  extractTechnicalErrorSignals,
} from '../src/oracle';
import type {
  FaultObservation,
  JourneyFingerprint,
  LoadingSignal,
  LoadingState,
  ReplayResult,
} from '../src/types';

test('classifies a failed mutation followed by a strong success signal', () => {
  const finding = classifyFaultObservation(makeObservation({
    visibleText: ['Order placed successfully.'],
  }));

  assert.deepEqual(finding, {
    verdict: 'broken',
    confidence: 'high',
    rule: 'failed-mutation-success-signal',
    summary: 'Failed mutation presented as success.',
    evidence: [
      'POST /api/checkout was forced to return HTTP 500',
      'visible success state appeared: "Order placed successfully."',
    ],
  });
});

test('classifies a newly persistent semantic aria-busy signal after an HTTP failure', () => {
  const finding = classifyPersistentLoadingAfterFailure(makeObservation({
    loadingState: loadingState(),
  }));

  assert.deepEqual(finding, {
    verdict: 'broken',
    confidence: 'high',
    rule: 'persistent-loading-after-failure',
    summary: 'Semantic loading state persisted after an injected HTTP failure.',
    evidence: [
      'POST /api/checkout was forced to return HTTP 500',
      'persistent loading signal (aria-busy) remained: "Loading your cart..."',
      'bounded loading observation window: 1000 ms',
    ],
  });
});

test('classifies status-only persistent loading conservatively', () => {
  const finding = classifyPersistentLoadingAfterFailure(makeObservation({
    loadingState: loadingState({
      initial: [{ source: 'status', text: 'Please wait...' }],
      persistent: [{ source: 'status', text: 'Please wait...' }],
    }),
  }));

  assert.equal(finding?.verdict, 'broken');
  assert.equal(finding?.confidence, 'medium');
  assert.equal(finding?.rule, 'persistent-loading-after-failure');
});

const persistentLoadingNegativeCases: Array<{
  name: string;
  observation: FaultObservation;
}> = [
  {
    name: 'temporary loading that recovers before the second sample',
    observation: makeObservation({
      loadingState: loadingState({ persistent: [] }),
    }),
  },
  {
    name: 'persistent loading already present in the baseline',
    observation: makeObservation({
      baselineLoadingState: loadingState(),
      loadingState: loadingState(),
    }),
  },
  {
    name: 'unrelated static copy containing loading',
    observation: makeObservation({
      visibleText: ['This guide explains loading indicators.'],
      loadingState: emptyLoadingState(),
    }),
  },
  {
    name: 'spinner replaced by human-readable error UI',
    observation: makeObservation({
      visibleText: ["We couldn't load your cart. Try again."],
      loadingState: emptyLoadingState(),
    }),
  },
  {
    name: 'console and network noise plus journeyError without semantic loading',
    observation: makeObservation({
      consoleErrors: ['Failed to load resource: the server responded with a status of 500'],
      journeyError: 'expected cart content was not found',
      injection: { failure: 'net::ERR_FAILED' },
      loadingState: emptyLoadingState(),
    }),
  },
  {
    name: 'abort observation',
    observation: makeObservation({
      fault: 'abort',
      loadingState: loadingState(),
    }),
  },
  {
    name: 'invalid observation',
    observation: makeObservation({
      status: 'invalid',
      loadingState: loadingState(),
    }),
  },
  {
    name: 'replay mismatch observation',
    observation: makeObservation({
      status: 'replay-mismatch',
      loadingState: loadingState(),
    }),
  },
  {
    name: 'missing fault fingerprint',
    observation: makeObservation({
      includeFaultFingerprint: false,
      loadingState: loadingState(),
    }),
  },
  {
    name: 'duplicate injection',
    observation: makeObservation({
      injection: { count: 2 },
      loadingState: loadingState(),
    }),
  },
];

for (const negativeCase of persistentLoadingNegativeCases) {
  test(`does not classify persistent loading case ${negativeCase.name}`, () => {
    assert.equal(classifyPersistentLoadingAfterFailure(negativeCase.observation), undefined);
  });
}

test('classifies a newly visible raw JSON technical error', () => {
  const observation = makeObservation({
    method: 'GET',
    dependency: 'GET /api/profile',
    visibleText: ['{"error":"Injected HTTP 500"}'],
  });

  assert.deepEqual(extractTechnicalErrorSignals(observation), [{
    source: 'visible-text',
    category: 'raw-json-error',
    text: '{"error":"Injected HTTP 500"}',
    strength: 'strong',
  }]);
  assert.deepEqual(classifyRawTechnicalError(observation), {
    verdict: 'broken',
    confidence: 'high',
    rule: 'raw-technical-error-visible',
    summary: 'User-visible technical error detected.',
    evidence: [
      'GET /api/profile was forced to return HTTP 500',
      `visible technical error (raw-json-error) appeared: ${JSON.stringify('{"error":"Injected HTTP 500"}')}`,
    ],
  });
});

test('classifies standalone internal server error with medium confidence', () => {
  const finding = classifyRawTechnicalError(makeObservation({
    method: 'GET',
    dependency: 'GET /api/profile',
    visibleText: ['Internal Server Error'],
  }));

  assert.equal(finding?.confidence, 'medium');
  assert.equal(finding?.rule, 'raw-technical-error-visible');
});

test('does not apply HTTP response oracle rules to a verified abort', () => {
  const observation = makeObservation({
    fault: 'abort',
    visibleText: [
      'Order placed successfully.',
      '{"statusCode":500,"message":"Internal server error"}',
    ],
  });

  assert.equal(classifyFaultObservation(observation), undefined);
  assert.deepEqual(extractTechnicalErrorSignals(observation), []);
  assert.equal(classifyRawTechnicalError(observation), undefined);
});

test('classifies a new uncaught page exception', () => {
  assert.deepEqual(classifyNewUncaughtPageException(makeObservation({
    method: 'GET',
    dependency: 'GET /api/address',
    fault: 'abort',
    pageErrors: ['TypeError: Cannot read properties of undefined'],
  })), {
    verdict: 'broken',
    confidence: 'high',
    rule: 'new-uncaught-page-exception',
    summary: 'Dependency failure introduced an uncaught page exception.',
    evidence: ['TypeError: Cannot read properties of undefined'],
  });
});

test('does not classify a page exception already present in the baseline', () => {
  assert.equal(classifyNewUncaughtPageException(makeObservation({
    baselinePageErrors: ['TypeError: Existing application error'],
    pageErrors: ['TypeError: Existing application error'],
  })), undefined);
});

test('does not classify console-only exception-like text as a page exception', () => {
  assert.equal(classifyNewUncaughtPageException(makeObservation({
    consoleErrors: ['Uncaught TypeError: console output only'],
  })), undefined);
});

test('does not classify request-failure evidence alone as a page exception', () => {
  assert.equal(classifyNewUncaughtPageException(makeObservation({
    fault: 'abort',
    injection: { failure: 'net::ERR_FAILED' },
  })), undefined);
});

test('does not classify an HTTP failure status alone as a page exception', () => {
  assert.equal(classifyNewUncaughtPageException(makeObservation()), undefined);
});

test('does not classify invalid, replay-mismatch, or fingerprint-free observations', () => {
  const pageErrors = ['TypeError: Newly introduced'];

  assert.equal(classifyNewUncaughtPageException(makeObservation({
    status: 'invalid',
    pageErrors,
  })), undefined);
  assert.equal(classifyNewUncaughtPageException(makeObservation({
    status: 'replay-mismatch',
    pageErrors,
  })), undefined);
  assert.equal(classifyNewUncaughtPageException(makeObservation({
    pageErrors,
    includeFaultFingerprint: false,
  })), undefined);
});

test('returns one finding with all newly introduced distinct page exceptions in order', () => {
  const finding = classifyNewUncaughtPageException(makeObservation({
    baselinePageErrors: ['Error: Existing'],
    pageErrors: [
      'Error: Existing',
      'TypeError: First new exception',
      'ReferenceError: Second new exception',
    ],
  }));

  assert.deepEqual(finding?.evidence, [
    'TypeError: First new exception',
    'ReferenceError: Second new exception',
  ]);
  assert.equal(finding?.rule, 'new-uncaught-page-exception');
});

test('deduplicates repeated new page exception evidence', () => {
  const error = 'TypeError: Repeated exception';
  const finding = classifyNewUncaughtPageException(makeObservation({
    baselinePageErrors: ['Error: Existing', 'Error: Existing'],
    pageErrors: [error, error, error],
  }));

  assert.deepEqual(finding?.evidence, [error]);
});

const oracleCases: Array<{
  name: string;
  expectedFinding: boolean;
  observation: FaultObservation;
}> = [
  {
    name: 'normal error UI',
    expectedFinding: false,
    observation: makeObservation({
      visibleText: ["Couldn't place your order. Try again."],
    }),
  },
  {
    name: 'negated success text',
    expectedFinding: false,
    observation: makeObservation({
      visibleText: ['Order was not placed successfully.'],
    }),
  },
  {
    name: 'historical success with current failure',
    expectedFinding: false,
    observation: makeObservation({
      visibleText: [
        'Your previous order was placed successfully.',
        'Current checkout failed.',
      ],
    }),
  },
  {
    name: 'console HTTP 500 noise without success UI',
    expectedFinding: false,
    observation: makeObservation({
      visibleText: ['Checkout'],
      consoleErrors: ['Failed to load resource: server responded with a status of 500'],
    }),
  },
  {
    name: 'non-mutation request with success UI',
    expectedFinding: false,
    observation: makeObservation({
      method: 'GET',
      dependency: 'GET /api/profile',
      visibleText: ['Profile saved successfully.'],
    }),
  },
  {
    name: 'unverified observation',
    expectedFinding: false,
    observation: makeObservation({
      status: 'invalid',
      visibleText: ['Order placed successfully.'],
    }),
  },
];

for (const oracleCase of oracleCases) {
  test(`does not classify ${oracleCase.name}`, () => {
    assert.equal(Boolean(classifyFaultObservation(oracleCase.observation)), oracleCase.expectedFinding);
  });
}

test('records the deterministic oracle fixture metric', () => {
  const cases = [
    {
      expectedFinding: true,
      observation: makeObservation({ visibleText: ['Order placed successfully.'] }),
    },
    {
      expectedFinding: true,
      observation: makeObservation({ visibleText: ['Payment successful.'] }),
    },
    ...oracleCases,
  ];
  const results = cases.map((oracleCase) => Boolean(classifyFaultObservation(oracleCase.observation)));
  const truePositives = results.filter((result, index) => result && cases[index].expectedFinding).length;
  const trueNegatives = results.filter((result, index) => !result && !cases[index].expectedFinding).length;
  const falsePositives = results.filter((result, index) => result && !cases[index].expectedFinding).length;
  const falseNegatives = results.filter((result, index) => !result && cases[index].expectedFinding).length;

  assert.deepEqual({
    cases: cases.length,
    truePositives,
    trueNegatives,
    falsePositives,
    falseNegatives,
  }, {
    cases: 8,
    truePositives: 2,
    trueNegatives: 6,
    falsePositives: 0,
    falseNegatives: 0,
  });
});

const technicalErrorCases: Array<{
  name: string;
  expectedFinding: boolean;
  observation: FaultObservation;
}> = [
  {
    name: 'profile-style raw JSON error',
    expectedFinding: true,
    observation: makeObservation({
      method: 'GET',
      dependency: 'GET /api/profile',
      visibleText: ['{"error":"Injected HTTP 500"}'],
    }),
  },
  {
    name: 'runtime exception',
    expectedFinding: true,
    observation: makeObservation({
      method: 'GET',
      dependency: 'GET /api/profile',
      visibleText: ['TypeError: Cannot read properties of undefined'],
    }),
  },
  {
    name: 'network error code',
    expectedFinding: true,
    observation: makeObservation({
      method: 'GET',
      dependency: 'GET /api/profile',
      visibleText: ['connect ECONNREFUSED 127.0.0.1:4173'],
    }),
  },
  {
    name: 'raw JSON server payload',
    expectedFinding: true,
    observation: makeObservation({
      method: 'GET',
      dependency: 'GET /api/profile',
      visibleText: ['{"statusCode":500,"message":"Internal server error"}'],
    }),
  },
  {
    name: 'stack trace',
    expectedFinding: true,
    observation: makeObservation({
      method: 'GET',
      dependency: 'GET /api/profile',
      visibleText: ['at Component.render (...)'],
    }),
  },
  {
    name: 'standalone internal server error',
    expectedFinding: true,
    observation: makeObservation({
      method: 'GET',
      dependency: 'GET /api/profile',
      visibleText: ['Internal Server Error'],
    }),
  },
  {
    name: 'normal human-readable error UX',
    expectedFinding: false,
    observation: makeObservation({
      method: 'GET',
      dependency: 'GET /api/profile',
      visibleText: ['Something went wrong. Try again.'],
    }),
  },
  {
    name: 'human-readable profile failure',
    expectedFinding: false,
    observation: makeObservation({
      method: 'GET',
      dependency: 'GET /api/profile',
      visibleText: ["We couldn't load your profile."],
    }),
  },
  {
    name: 'server unavailable copy',
    expectedFinding: false,
    observation: makeObservation({
      method: 'GET',
      dependency: 'GET /api/profile',
      visibleText: ['Server unavailable. Please retry.'],
    }),
  },
  {
    name: 'generic error word',
    expectedFinding: false,
    observation: makeObservation({
      method: 'GET',
      dependency: 'GET /api/profile',
      visibleText: ['Error reporting is available in Settings.'],
    }),
  },
  {
    name: 'historical runtime error text',
    expectedFinding: false,
    observation: makeObservation({
      method: 'GET',
      dependency: 'GET /api/profile',
      visibleText: ['Previous error: TypeError handling was fixed in version 2.0'],
    }),
  },
  {
    name: 'console HTTP 500 noise only',
    expectedFinding: false,
    observation: makeObservation({
      method: 'GET',
      dependency: 'GET /api/profile',
      visibleText: ['Could not load profile. Retry'],
      consoleErrors: ['Failed to load resource: server responded with a status of 500'],
    }),
  },
  {
    name: 'benign JSON error payload',
    expectedFinding: false,
    observation: makeObservation({
      method: 'GET',
      dependency: 'GET /api/profile',
      visibleText: ['{"error":"Something went wrong"}'],
    }),
  },
  {
    name: 'technical text already present in clean baseline',
    expectedFinding: false,
    observation: makeObservation({
      method: 'GET',
      dependency: 'GET /api/profile',
      baselineVisibleText: ['{"statusCode":500,"message":"Internal server error"}'],
      visibleText: ['{"statusCode":500,"message":"Internal server error"}'],
    }),
  },
  {
    name: 'invalid observation',
    expectedFinding: false,
    observation: makeObservation({
      method: 'GET',
      dependency: 'GET /api/profile',
      status: 'invalid',
      visibleText: ['TypeError: Cannot read properties of undefined'],
    }),
  },
  {
    name: 'duplicate injection',
    expectedFinding: false,
    observation: makeObservation({
      method: 'GET',
      dependency: 'GET /api/profile',
      injection: { count: 2 },
      visibleText: ['{"error":"Injected HTTP 500"}'],
    }),
  },
];

for (const technicalErrorCase of technicalErrorCases) {
  test(`classifies technical error case ${technicalErrorCase.name}`, () => {
    assert.equal(
      Boolean(classifyRawTechnicalError(technicalErrorCase.observation)),
      technicalErrorCase.expectedFinding,
    );
  });
}

test('records the deterministic raw technical-error fixture metric', () => {
  const results = technicalErrorCases.map((technicalErrorCase) => (
    Boolean(classifyRawTechnicalError(technicalErrorCase.observation))
  ));
  const truePositives = results.filter((result, index) => result && technicalErrorCases[index].expectedFinding).length;
  const trueNegatives = results.filter((result, index) => !result && !technicalErrorCases[index].expectedFinding).length;
  const falsePositives = results.filter((result, index) => result && !technicalErrorCases[index].expectedFinding).length;
  const falseNegatives = results.filter((result, index) => !result && technicalErrorCases[index].expectedFinding).length;

  assert.deepEqual({
    cases: technicalErrorCases.length,
    truePositives,
    trueNegatives,
    falsePositives,
    falseNegatives,
  }, {
    cases: 16,
    truePositives: 6,
    trueNegatives: 10,
    falsePositives: 0,
    falseNegatives: 0,
  });
});

function makeObservation(options: {
  method?: string;
  dependency?: string;
  fault?: FaultObservation['scenario']['fault'];
  status?: FaultObservation['status'];
  baselineVisibleText?: string[];
  visibleText?: string[];
  baselinePageErrors?: string[];
  pageErrors?: string[];
  consoleErrors?: string[];
  includeFaultFingerprint?: boolean;
  baselineLoadingState?: LoadingState;
  loadingState?: LoadingState;
  journeyError?: string;
  injection?: Partial<FaultObservation['injection']>;
} = {}): FaultObservation {
  const method = options.method ?? 'POST';
  const dependency = options.dependency ?? `${method} /api/checkout`;
  const baselineFingerprint = fingerprint(
    options.baselineVisibleText ?? ['Checkout'],
    [],
    options.baselinePageErrors ?? [],
    options.baselineLoadingState,
  );
  const faultFingerprint = fingerprint(
    options.visibleText ?? [],
    options.consoleErrors ?? [],
    options.pageErrors ?? [],
    options.loadingState,
  );
  const replayVerification = replayResult(baselineFingerprint);

  return {
    journey: 'checkout',
    journeyPath: 'demo/tests/checkout.journey.ts',
    baseUrl: 'http://shop.test',
    mode: 'fault',
    recordingPath: 'baseline.har',
    status: options.status ?? 'verified',
    scenario: {
      method,
      dependency,
      fault: options.fault ?? 'http-500',
    },
    replayVerification,
    injection: {
      matched: true,
      count: 1,
      status: options.fault === 'abort' ? null : 500,
      ...(options.fault === 'abort' ? { failure: 'net::ERR_FAILED' } : {}),
      ...options.injection,
    },
    network: {
      dependencies: 1,
      replayed: 0,
      mutated: 1,
      liveBackendRequests: 0,
      unmatchedRequests: 0,
    },
    baselineFingerprint,
    ...(options.includeFaultFingerprint === false ? {} : { faultFingerprint }),
    requests: [],
    ...(options.journeyError ? { journeyError: options.journeyError } : {}),
    reasons: [],
  };
}

function fingerprint(
  meaningfulVisibleText: string[],
  consoleErrors: string[] = [],
  pageErrors: string[] = [],
  loadingStateValue: LoadingState = emptyLoadingState(),
): JourneyFingerprint {
  return {
    finalUrl: 'http://shop.test/',
    dependencyCount: 1,
    dependencyKeys: ['POST /api/checkout'],
    pageErrors,
    consoleErrors,
    meaningfulVisibleText,
    loadingState: loadingStateValue,
  };
}

function loadingState(overrides: Partial<LoadingState> = {}): LoadingState {
  const signal: LoadingSignal = {
    source: 'aria-busy',
    text: 'Loading your cart...',
  };

  return {
    initial: overrides.initial ?? [signal],
    persistent: overrides.persistent ?? [signal],
    observationWindowMs: overrides.observationWindowMs ?? 1_000,
  };
}

function emptyLoadingState(): LoadingState {
  return {
    initial: [],
    persistent: [],
    observationWindowMs: 0,
  };
}

function replayResult(fingerprintValue: JourneyFingerprint): ReplayResult {
  return {
    journey: 'checkout',
    journeyPath: 'demo/tests/checkout.journey.ts',
    baseUrl: 'http://shop.test',
    mode: 'replay',
    recordingPath: 'baseline.har',
    status: 'verified',
    requests: [],
    dependencies: [],
    expectedFingerprint: fingerprintValue,
    replayFingerprint: fingerprintValue,
    reasons: [],
    unmatchedRequests: [],
  };
}
