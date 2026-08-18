import assert from 'node:assert/strict';
import test from 'node:test';
import { createAbortScenarios, createHttp500Scenarios, matchesFaultScenario } from '../src/faults';
import type { Dependency } from '../src/types';

test('creates one HTTP 500 scenario for each first-party dependency', () => {
  const scenarios = createHttp500Scenarios([
    dependency({ method: 'GET', path: '/api/profile' }),
    dependency({ method: 'GET', path: '/api/cart' }),
    dependency({ method: 'POST', path: '/api/checkout' }),
    dependency({ method: 'GET', path: '/api/third-party', firstParty: false }),
  ]);

  assert.deepEqual(scenarios, [
    {
      method: 'GET',
      pattern: '/api/profile',
      dependency: 'GET /api/profile',
      fault: 'http-500',
    },
    {
      method: 'GET',
      pattern: '/api/cart',
      dependency: 'GET /api/cart',
      fault: 'http-500',
    },
    {
      method: 'POST',
      pattern: '/api/checkout',
      dependency: 'POST /api/checkout',
      fault: 'http-500',
    },
  ]);
});

test('skips ambiguous normalized dependencies instead of guessing a target request', () => {
  const scenarios = createHttp500Scenarios([
    dependency({ method: 'GET', path: '/api/one' }),
    dependency({
      method: 'GET',
      path: '/api/orders/:id',
      observedCount: 2,
      observedUrls: [
        'http://shop.test/api/orders/101',
        'http://shop.test/api/orders/202',
      ],
    }),
    dependency({
      method: 'GET',
      path: '/api/repeated',
      observedCount: 2,
      observedUrls: ['http://shop.test/api/repeated'],
    }),
  ]);

  assert.deepEqual(scenarios.map((scenario) => scenario.dependency), ['GET /api/one']);
});

test('creates one independent abort scenario for each first-party dependency', () => {
  const scenarios = createAbortScenarios([
    dependency({ method: 'GET', path: '/api/profile' }),
    dependency({ method: 'POST', path: '/api/checkout' }),
    dependency({ method: 'GET', path: '/api/third-party', firstParty: false }),
  ]);

  assert.deepEqual(scenarios, [
    {
      method: 'GET',
      pattern: '/api/profile',
      dependency: 'GET /api/profile',
      fault: 'abort',
    },
    {
      method: 'POST',
      pattern: '/api/checkout',
      dependency: 'POST /api/checkout',
      fault: 'abort',
    },
  ]);
});

test('matches the exact method and path without overmatching siblings', () => {
  const scenario = {
    method: 'GET',
    pattern: '/api/cart',
    dependency: 'GET /api/cart',
    fault: 'http-500' as const,
  };

  assert.equal(matchesFaultScenario({ method: 'GET', url: 'http://shop.test/api/cart' }, scenario, 'http://shop.test'), true);
  assert.equal(matchesFaultScenario({ method: 'GET', url: 'http://shop.test/api/cart/items' }, scenario, 'http://shop.test'), false);
  assert.equal(matchesFaultScenario({ method: 'POST', url: 'http://shop.test/api/cart' }, scenario, 'http://shop.test'), false);
  assert.equal(matchesFaultScenario({ method: 'GET', url: 'https://other.test/api/cart' }, scenario, 'http://shop.test'), false);
});

function dependency(options: {
  method: string;
  path: string;
  firstParty?: boolean;
  observedCount?: number;
  observedUrls?: string[];
}): Dependency {
  return {
    id: `${options.method} ${options.path}`,
    method: options.method,
    url: `http://shop.test${options.path}`,
    host: 'shop.test',
    status: 200,
    normalizedPath: options.path,
    firstParty: options.firstParty ?? true,
    observedCount: options.observedCount ?? 1,
    observedUrls: options.observedUrls ?? [`http://shop.test${options.path}`],
    statuses: [200],
  };
}
