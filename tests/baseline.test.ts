import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import test from 'node:test';
import { startDemoServer } from '../demo/api/server';
import { redactHarHeaders, recordBaseline, serializeBaseline } from '../src/baseline';
import type { BaselineResult } from '../src/types';

test('serializes an inspectable baseline result', () => {
  const result: BaselineResult = {
    journey: 'checkout',
    journeyPath: 'demo/tests/checkout.journey.ts',
    baseUrl: 'http://127.0.0.1:4173',
    mode: 'live',
    requests: [],
    dependencies: [],
    fingerprint: {
      finalUrl: 'http://127.0.0.1:4173/',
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
    },
  };

  const serialized = serializeBaseline(result);
  const parsed = JSON.parse(serialized) as BaselineResult;

  assert.equal(parsed.journey, 'checkout');
  assert.equal(parsed.baseUrl, 'http://127.0.0.1:4173');
  assert.deepEqual(parsed.dependencies, []);
  assert.equal(serialized.endsWith('\n'), true);
});

test('redacts every sensitive HAR header name', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'methandle-har-redaction-'));
  const harPath = join(directory, 'partial.har');
  const sensitiveNames = [
    'authorization',
    'cookie',
    'set-cookie',
    'proxy-authorization',
    'x-api-key',
  ];

  try {
    await writeFile(harPath, JSON.stringify({
      log: {
        entries: [{
          request: {
            headers: sensitiveNames.map((name) => ({ name, value: `secret-${name}` })),
          },
          response: {
            headers: sensitiveNames.map((name) => ({ name: name.toUpperCase(), value: `secret-${name}` })),
          },
        }],
      },
    }), 'utf8');

    await redactHarHeaders(harPath);

    const har = JSON.parse(await readFile(harPath, 'utf8')) as {
      log: { entries: Array<{ request: { headers: Array<{ value?: string }> }; response: { headers: Array<{ value?: string }> } }> };
    };
    const values = har.log.entries[0].request.headers
      .concat(har.log.entries[0].response.headers)
      .map((header) => header.value);
    assert.equal(values.every((value) => value === '[REDACTED]'), true);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('redacts a partial HAR when the live baseline journey fails', async () => {
  const server = await startDemoServer(0);
  const address = server.address();
  const directory = await mkdtemp(join(tmpdir(), 'methandle-failed-baseline-'));

  if (!address || typeof address === 'string') {
    throw new Error('Demo server did not expose an address.');
  }

  const baseUrl = `http://127.0.0.1:${address.port}`;
  const journeyPath = join(directory, 'failed.journey.ts');
  const harPath = join(directory, 'baseline.har');

  try {
    await writeFile(journeyPath, `
      export async function journey(page) {
        await page.context().addCookies([{ name: 'session', value: 'failed-baseline-cookie', url: '${baseUrl}/' }]);
        await page.setExtraHTTPHeaders({
          authorization: 'failed-baseline-authorization',
          'x-api-key': 'failed-baseline-api-key',
        });
        await page.goto('/');
        throw new Error('failed-baseline-sentinel');
      }
    `, 'utf8');

    await assert.rejects(
      () => recordBaseline({
        journeyPath,
        baseUrl,
        recordingPath: harPath,
      }),
      /Baseline journey failed: failed-baseline-sentinel/,
    );

    const harText = await readFile(harPath, 'utf8');
    assert.equal(harText.includes('failed-baseline-'), false);
    assert.match(harText, /\[REDACTED\]/);
  } finally {
    await new Promise<void>((resolveClose, rejectClose) => {
      server.close((error) => error ? rejectClose(error) : resolveClose());
    });
    await rm(directory, { recursive: true, force: true });
  }
});
