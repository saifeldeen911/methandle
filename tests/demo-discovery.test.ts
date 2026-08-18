import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import test from 'node:test';
import { startDemoServer } from '../demo/api/server';
import { discoverBaseline } from '../src/baseline';

test('discovers the five clean first-party checkout dependencies', async () => {
  const server = await startDemoServer(0);
  const address = server.address();

  if (!address || typeof address === 'string') {
    throw new Error('Demo server did not expose an address.');
  }

  try {
    const result = await discoverBaseline({
      journeyPath: resolve('demo/tests/checkout.journey.ts'),
      baseUrl: `http://127.0.0.1:${address.port}`,
    });

    assert.deepEqual(result.dependencies.map((dependency) => dependency.id), [
      'GET /api/profile',
      'GET /api/cart',
      'GET /api/recommendations',
      'GET /api/address',
      'POST /api/checkout',
    ]);
    assert.equal(result.requests.every((request) => request.firstParty), true);
    assert.equal(result.requests.every((request) => request.status !== null), true);
  } finally {
    await closeServer(server);
  }
});

function closeServer(server: Awaited<ReturnType<typeof startDemoServer>>): Promise<void> {
  return new Promise((resolveClose, rejectClose) => {
    server.close((error) => error ? rejectClose(error) : resolveClose());
  });
}
