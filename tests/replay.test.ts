import assert from 'node:assert/strict';
import { access, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import test from 'node:test';
import {
  getDemoMetrics,
  resetDemoMetrics,
  startDemoServer,
  type DemoServer,
} from '../demo/api/server';
import {
  classifyFaultObservation,
  classifyNewUncaughtPageException,
  classifyRawTechnicalError,
} from '../src/oracle';
import { runCheck } from '../src/check';
import { runFaultScenario, verifyReplay } from '../src/replay';
import { buildMatrix, runFaultSweep, serializeSweep, summarizeCell } from '../src/sweep';
import type { FaultScenario } from '../src/types';

interface HarEntry {
  request: {
    method: string;
    url: string;
    headers?: Array<{ name: string; value: string }>;
    postData?: { text?: string };
  };
  response: {
    status: number;
    headers?: Array<{ name: string; value: string }>;
    content?: { text?: string };
  };
}

interface HarDocument {
  log: { entries: HarEntry[] };
}

test('check records once, then replays and sweeps without application API calls', async () => {
  const server = await startDemoServer(0);
  const address = server.address();
  const artifactDirectory = await mkdtemp(join(tmpdir(), 'failure-matrix-replay-'));

  if (!address || typeof address === 'string') {
    throw new Error('Demo server did not expose an address.');
  }

  const baseUrl = `http://127.0.0.1:${address.port}`;
  const journeyPath = resolve('demo/tests/checkout.journey.ts');
  const recordingPath = join(artifactDirectory, 'baseline.har');
  const baselinePath = join(artifactDirectory, 'baseline.json');
  const checkPath = join(artifactDirectory, 'check.json');
  const faultScreenshotPath = join(artifactDirectory, 'fault.png');

  try {
    resetDemoMetrics(server);
    const check = await runCheck({
      journeyPath,
      baseUrl,
      recordingPath,
      baselinePath,
      outputPath: checkPath,
      screenshotPath: faultScreenshotPath,
    });
    const baseline = check.baseline;
    const replay = check.sweep.replayVerification;
    const sweep = check.sweep;

    assert.equal(getDemoMetrics(server).apiRequests, 5);
    assert.equal(replay.status, 'verified');
    assert.equal(check.baselinePath, resolve(baselinePath));
    assert.equal(check.outputPath, resolve(checkPath));
    assert.equal((JSON.parse(await readFile(baselinePath, 'utf8')) as typeof baseline).mode, 'live');
    assert.equal((JSON.parse(await readFile(checkPath, 'utf8')) as typeof sweep).summary.scenarios, 10);

    const har = JSON.parse(await readFile(recordingPath, 'utf8')) as HarDocument;
    const checkoutEntry = har.log.entries.find((entry) => entry.request.url.endsWith('/api/checkout'));
    assert.ok(checkoutEntry);
    assert.equal(checkoutEntry.request.method, 'POST');
    assert.ok(checkoutEntry.request.headers?.some((header) => header.name.toLowerCase() === 'content-type'));
    assert.match(checkoutEntry.request.postData?.text ?? '', /cart-demo/);
    assert.equal(checkoutEntry.response.status, 200);
    assert.ok(checkoutEntry.response.headers?.some((header) => header.name.toLowerCase() === 'content-type'));
    assert.ok(checkoutEntry.response.content?.text);

    assert.deepEqual(replay.replayFingerprint, baseline.fingerprint);
    assert.equal(getDemoMetrics(server).apiRequests, 5);

    assert.deepEqual(sweep.summary, {
      scenarios: 10,
      verified: 10,
      invalid: 0,
      replayMismatch: 0,
      findings: 4,
      highConfidenceBroken: 4,
    });
    assert.deepEqual(sweep.scenarios.map((scenario) => (
      `${scenario.scenario.dependency} x ${scenario.scenario.fault}`
    )), [
      'GET /api/profile x http-500',
      'GET /api/cart x http-500',
      'GET /api/recommendations x http-500',
      'GET /api/address x http-500',
      'POST /api/checkout x http-500',
      'GET /api/profile x abort',
      'GET /api/cart x abort',
      'GET /api/recommendations x abort',
      'GET /api/address x abort',
      'POST /api/checkout x abort',
    ]);
    const httpScenarios = sweep.scenarios.filter((scenario) => scenario.scenario.fault === 'http-500');
    const abortScenarios = sweep.scenarios.filter((scenario) => scenario.scenario.fault === 'abort');
    assert.deepEqual(httpScenarios.map((scenario) => scenario.scenario.dependency), [
      'GET /api/profile',
      'GET /api/cart',
      'GET /api/recommendations',
      'GET /api/address',
      'POST /api/checkout',
    ]);
    assert.equal(abortScenarios.length, 5);
    assert.equal(sweep.scenarios.every((scenario) => scenario.observation.status === 'verified'), true);
    assert.equal(sweep.scenarios.every((scenario) => scenario.observation.injection.count === 1), true);
    assert.equal(sweep.scenarios.every((scenario) => scenario.observation.network.liveBackendRequests === 0), true);
    assert.equal(sweep.scenarios.every((scenario) => scenario.observation.network.unmatchedRequests === 0), true);
    assert.equal(getDemoMetrics(server).apiRequests, 5);

    const profile = httpScenarios.find((scenario) => scenario.scenario.dependency === 'GET /api/profile');
    const cart = httpScenarios.find((scenario) => scenario.scenario.dependency === 'GET /api/cart');
    const recommendations = httpScenarios.find((scenario) => scenario.scenario.dependency === 'GET /api/recommendations');
    const address = httpScenarios.find((scenario) => scenario.scenario.dependency === 'GET /api/address');
    const checkout = httpScenarios.find((scenario) => scenario.scenario.dependency === 'POST /api/checkout');
    assert.ok(profile);
    assert.ok(cart);
    assert.ok(recommendations);
    assert.ok(address);
    assert.ok(checkout);
    assert.deepEqual(profile.findings, [{
      verdict: 'broken',
      confidence: 'high',
      rule: 'raw-technical-error-visible',
      summary: 'User-visible technical error detected.',
      evidence: [
        'GET /api/profile was forced to return HTTP 500',
        `visible technical error (raw-json-error) appeared: ${JSON.stringify('{"error":"Injected HTTP 500"}')}`,
      ],
    }]);
    assert.deepEqual(cart.findings, [{
      verdict: 'broken',
      confidence: 'high',
      rule: 'persistent-loading-after-failure',
      summary: 'Semantic loading state persisted after an injected HTTP failure.',
      evidence: [
        'GET /api/cart was forced to return HTTP 500',
        'persistent loading signal (aria-busy) remained: "Loading your cart..."',
        'bounded loading observation window: 1000 ms',
      ],
    }]);
    assert.deepEqual(recommendations.findings, []);
    assert.deepEqual(address.findings, []);
    assert.deepEqual(checkout.findings, [{
      verdict: 'broken',
      confidence: 'high',
      rule: 'failed-mutation-success-signal',
      summary: 'Failed mutation presented as success.',
      evidence: [
        'POST /api/checkout was forced to return HTTP 500',
        'visible success state appeared: "Order placed successfully."',
      ],
    }]);

    const matrix = buildMatrix(sweep);
    assert.deepEqual(matrix.faults, ['http-500', 'abort']);
    assert.deepEqual(matrix.rows.map((row) => row.dependencyId), [
      'GET /api/profile',
      'GET /api/cart',
      'GET /api/recommendations',
      'GET /api/address',
      'POST /api/checkout',
    ]);
    assert.equal(matrix.rows.every((row) => row.cells.length === 2), true);
    assert.equal(matrix.rows.every((row) => row.cells[0]?.fault === 'http-500'), true);
    assert.equal(matrix.rows.every((row) => row.cells[1]?.fault === 'abort'), true);
    assert.deepEqual(matrix.rows.map((row) => row.cells.map(summarizeCell)), [
      ['BROKEN / HIGH', 'NO FINDING'],
      ['BROKEN / HIGH', 'NO FINDING'],
      ['NO FINDING', 'NO FINDING'],
      ['NO FINDING', 'BROKEN / HIGH'],
      ['BROKEN / HIGH', 'NO FINDING'],
    ]);

    const additionalFinding = {
      verdict: 'broken' as const,
      confidence: 'medium' as const,
      rule: 'secondary-test-rule',
      summary: 'A second finding is retained.',
      evidence: ['secondary evidence'],
    };
    const multipleFindingMatrix = buildMatrix({
      ...sweep,
      scenarios: sweep.scenarios.map((scenario) => (
        scenario.scenario.dependency === 'POST /api/checkout'
        && scenario.scenario.fault === 'http-500'
      )
        ? { ...scenario, findings: [...scenario.findings, additionalFinding] }
        : scenario),
    });
    const multipleFindingCell = multipleFindingMatrix.rows
      .find((row) => row.dependencyId === 'POST /api/checkout')
      ?.cells.find((cell) => cell.fault === 'http-500');
    assert.ok(multipleFindingCell);
    assert.equal(summarizeCell(multipleFindingCell), 'BROKEN / HIGH');
    assert.deepEqual(multipleFindingCell.findings, [...checkout.findings, additionalFinding]);

    assert.equal(checkout.observation.faultFingerprint?.finalUrl, `${baseUrl}/`);
    assert.equal(checkout.observation.faultFingerprint?.meaningfulVisibleText.includes('Order placed successfully.'), true);
    assert.deepEqual(checkout.observation.faultFingerprint?.pageErrors, []);
    assert.equal(checkout.observation.faultFingerprint?.consoleErrors.some((message) => message.includes('status of 500')), true);
    assert.deepEqual(cart.observation.baselineFingerprint.loadingState, {
      initial: [],
      persistent: [],
      observationWindowMs: 0,
    });
    assert.deepEqual(cart.observation.faultFingerprint?.loadingState, {
      initial: [{ source: 'aria-busy', text: 'Loading your cart...' }],
      persistent: [{ source: 'aria-busy', text: 'Loading your cart...' }],
      observationWindowMs: 1000,
    });
    assert.equal(cart.observation.faultFingerprint?.loadingState.persistent[0]?.source, 'aria-busy');
    assert.equal(cart.observation.faultFingerprint?.loadingState.persistent[0]?.text, 'Loading your cart...');
    assert.equal(checkout.observation.requests.find((request) => request.normalizedPath === '/api/checkout')?.status, 500);
    assert.equal(checkout.observation.requests.filter((request) => request.normalizedPath !== '/api/checkout').every((request) => request.status === 200), true);
    await access(checkout.observation.screenshotPath ?? '');
    assert.equal(profile.observation.faultFingerprint?.meaningfulVisibleText.includes('{"error":"Injected HTTP 500"}'), true);
    assert.equal(profile.observation.faultFingerprint?.consoleErrors.some((message) => message.includes('status of 500')), true);

    assert.equal(abortScenarios.filter((scenario) => (
      scenario.scenario.dependency !== 'GET /api/address'
    )).every((scenario) => scenario.findings.length === 0), true);
    assert.equal(abortScenarios.every((scenario) => scenario.observation.injection.status === null), true);
    assert.equal(abortScenarios.every((scenario) => Boolean(scenario.observation.injection.failure)), true);
    for (const abortScenario of abortScenarios) {
      const targetRequest = abortScenario.observation.requests.find((request) => (
        request.method === abortScenario.scenario.method
        && request.normalizedPath === abortScenario.scenario.pattern
      ));
      assert.ok(targetRequest);
      assert.equal(targetRequest.status, null);
      assert.equal(targetRequest.failure, abortScenario.observation.injection.failure);
      assert.match(targetRequest.failure ?? '', /ERR_FAILED/);
      assert.equal(abortScenario.observation.requests.filter((request) => (
        request !== targetRequest
      )).every((request) => request.status === 200), true);
      assert.equal(
        abortScenario.observation.network.replayed,
        abortScenario.observation.requests.filter((request) => request !== targetRequest).length,
      );
    }
    const addressAbort = abortScenarios.find((scenario) => scenario.scenario.dependency === 'GET /api/address');
    assert.ok(addressAbort);
    assert.equal((addressAbort.observation.faultFingerprint?.pageErrors.length ?? 0) > 0, true);
    for (const abortScenario of abortScenarios.filter((scenario) => (
      scenario.scenario.dependency !== 'GET /api/address'
    ))) {
      assert.deepEqual(
        abortScenario.observation.faultFingerprint?.pageErrors,
        abortScenario.observation.baselineFingerprint.pageErrors,
      );
    }
    assert.deepEqual(addressAbort.findings, [{
      verdict: 'broken',
      confidence: 'high',
      rule: 'new-uncaught-page-exception',
      summary: 'Dependency failure introduced an uncaught page exception.',
      evidence: addressAbort.observation.faultFingerprint?.pageErrors ?? [],
    }]);

    const serializedSweep = serializeSweep(sweep);
    const parsedSweep = JSON.parse(serializedSweep) as typeof sweep;
    assert.equal(parsedSweep.summary.scenarios, 10);
    assert.deepEqual(parsedSweep.faults, ['http-500', 'abort']);
    assert.equal(parsedSweep.scenarios[0].findings[0]?.rule, 'raw-technical-error-visible');
    assert.equal(parsedSweep.scenarios[1].findings[0]?.rule, 'persistent-loading-after-failure');
    assert.equal(parsedSweep.scenarios[4].findings[0]?.rule, 'failed-mutation-success-signal');
    assert.equal(parsedSweep.scenarios[8].findings[0]?.rule, 'new-uncaught-page-exception');
    assert.equal(parsedSweep.scenarios.filter((scenario) => (
      scenario.scenario.fault === 'abort'
      && scenario.scenario.dependency !== 'GET /api/address'
    )).every((scenario) => scenario.findings.length === 0), true);
    assert.equal(serializedSweep.endsWith('\n'), true);

    const invalidScenario: FaultScenario = {
      method: 'GET',
      pattern: '/api/not-recorded',
      dependency: 'GET /api/not-recorded',
      fault: 'http-500',
    };
    const invalidObservation = await runFaultScenario({
      journeyPath,
      baseUrl,
      recordingPath,
      baseline,
      replayVerification: replay,
      scenario: invalidScenario,
    });
    assert.equal(invalidObservation.status, 'invalid');
    assert.equal(invalidObservation.injection.count, 0);
    assert.equal(classifyFaultObservation(invalidObservation), undefined);
    assert.equal(classifyRawTechnicalError(invalidObservation), undefined);
    assert.equal(classifyNewUncaughtPageException(invalidObservation), undefined);

    const invalidCell = buildMatrix({
      ...sweep,
      scenarios: [{
        scenario: invalidScenario,
        observation: invalidObservation,
        findings: [],
      }],
    }).rows[0]?.cells[0];
    assert.ok(invalidCell);
    assert.equal(summarizeCell(invalidCell), 'INVALID');

    const ambiguousBaseline = {
      ...baseline,
      dependencies: baseline.dependencies.map((dependency) => (
        dependency.id === 'GET /api/profile'
          ? {
            ...dependency,
            observedCount: 2,
            observedUrls: [
              `${baseUrl}/api/profile/101`,
              `${baseUrl}/api/profile/202`,
            ],
          }
          : dependency
      )),
    };
    const ambiguousScenario: FaultScenario = {
      method: 'GET',
      pattern: '/api/profile',
      dependency: 'GET /api/profile',
      fault: 'http-500',
    };
    const ambiguousObservation = await runFaultScenario({
      journeyPath,
      baseUrl,
      recordingPath,
      baseline: ambiguousBaseline,
      replayVerification: replay,
      scenario: ambiguousScenario,
    });
    assert.equal(ambiguousObservation.status, 'invalid');
    assert.equal(ambiguousObservation.injection.count, 0);
    assert.deepEqual(ambiguousObservation.reasons, [
      'Ambiguous normalized dependency target; the fault was not executed.',
    ]);
    const ambiguousCell = buildMatrix({
      ...sweep,
      scenarios: [{
        scenario: ambiguousScenario,
        observation: ambiguousObservation,
        findings: [],
      }],
    }).rows[0]?.cells[0];
    assert.ok(ambiguousCell);
    assert.equal(summarizeCell(ambiguousCell), 'INVALID');

    const missingAddressPath = join(artifactDirectory, 'missing-address.har');
    await writeFile(missingAddressPath, JSON.stringify({
      ...har,
      log: {
        entries: har.log.entries.filter((entry) => !entry.request.url.endsWith('/api/address')),
      },
    }), 'utf8');

    const recommendationsAbort = abortScenarios.find((scenario) => (
      scenario.scenario.dependency === 'GET /api/recommendations'
    ));
    assert.ok(recommendationsAbort);
    resetDemoMetrics(server);
    const unmatchedNonTarget = await runFaultScenario({
      journeyPath,
      baseUrl,
      recordingPath: missingAddressPath,
      baseline,
      replayVerification: { ...replay, recordingPath: missingAddressPath },
      scenario: recommendationsAbort.scenario,
    });
    assert.equal(unmatchedNonTarget.status, 'invalid');
    assert.equal(unmatchedNonTarget.injection.count, 1);
    assert.equal(unmatchedNonTarget.network.unmatchedRequests, 1);
    assert.match(unmatchedNonTarget.reasons.join('\n'), /Unmatched replay requests: GET \/api\/address/);
    assert.equal(getDemoMetrics(server).apiRequests, 0);

    resetDemoMetrics(server);
    const missingAddressSweep = await runFaultSweep({
      journeyPath,
      baseUrl,
      recordingPath: missingAddressPath,
      baseline,
    });

    assert.deepEqual(missingAddressSweep.summary, {
      scenarios: 10,
      verified: 0,
      invalid: 0,
      replayMismatch: 10,
      findings: 0,
      highConfidenceBroken: 0,
    });
    assert.equal(missingAddressSweep.scenarios.every((scenario) => scenario.observation.faultFingerprint === undefined), true);
    assert.equal(missingAddressSweep.scenarios.every((scenario) => scenario.findings.length === 0), true);
    assert.ok(missingAddressSweep.replayVerification.unmatchedRequests.includes('GET /api/address'));
    assert.equal(getDemoMetrics(server).apiRequests, 0);
    assert.equal(summarizeCell(buildMatrix(missingAddressSweep).rows[0]!.cells[0]!), 'REPLAY MISMATCH');

    const brokenRecordingPath = join(artifactDirectory, 'missing-checkout.har');
    await writeFile(brokenRecordingPath, JSON.stringify({
      ...har,
      log: {
        entries: har.log.entries.filter((entry) => !entry.request.url.endsWith('/api/checkout')),
      },
    }), 'utf8');

    resetDemoMetrics(server);
    const mismatch = await verifyReplay({
      journeyPath,
      baseUrl,
      recordingPath: brokenRecordingPath,
      baseline,
    });

    assert.equal(mismatch.status, 'mismatch');
    assert.ok(mismatch.unmatchedRequests.includes('POST /api/checkout'));
    assert.match(mismatch.reasons.join('\n'), /Replay journey failed|Unmatched replay requests/);
    assert.equal(getDemoMetrics(server).apiRequests, 0);

    resetDemoMetrics(server);
    const missingFixture = await verifyReplay({
      journeyPath,
      baseUrl,
      recordingPath: join(artifactDirectory, 'does-not-exist.har'),
      baseline,
    });

    assert.equal(missingFixture.status, 'mismatch');
    assert.match(missingFixture.reasons.join('\n'), /BASELINE_REPLAY_MISMATCH/);
    assert.equal(getDemoMetrics(server).apiRequests, 0);
  } finally {
    await closeServer(server);
    await rm(artifactDirectory, { recursive: true, force: true });
  }
});

function closeServer(server: DemoServer): Promise<void> {
  return new Promise((resolveClose, rejectClose) => {
    server.close((error) => error ? rejectClose(error) : resolveClose());
  });
}
