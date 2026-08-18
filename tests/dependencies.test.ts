import assert from 'node:assert/strict';
import test from 'node:test';
import {
  deduplicateDependencies,
  filterApiRequests,
  normalizePath,
} from '../src/dependencies';
import type { CapturedRequest, ObservedRequest } from '../src/types';

test('normalizes only obvious dynamic path segments', () => {
  assert.equal(normalizePath('/api/orders/98127'), '/api/orders/:id');
  assert.equal(normalizePath('/api/users/550e8400-e29b-41d4-a716-446655440000'), '/api/users/:uuid');
  assert.equal(normalizePath('/api/report/2026-08-16'), '/api/report/:date');
  assert.equal(normalizePath('/assets/0123456789abcdef0123456789abcdef'), '/assets/:hash');
  assert.equal(normalizePath('/api/orders/98127?include=items#summary'), '/api/orders/:id');
  assert.equal(normalizePath('/api/v1/orders'), '/api/v1/orders');
});

test('filters third-party, static, analytics, and dev-server traffic', () => {
  const requests: ObservedRequest[] = [
    observed({ url: 'http://shop.test/api/profile', resourceType: 'fetch' }),
    observed({ url: 'http://shop.test/analytics/collect', resourceType: 'fetch' }),
    observed({ url: 'http://shop.test/assets/app.js', resourceType: 'script' }),
    observed({ url: 'http://shop.test/@vite/client', resourceType: 'script' }),
    observed({ url: 'https://cdn.example.test/api/profile', resourceType: 'fetch' }),
  ];

  const filtered = filterApiRequests(requests, 'http://shop.test/');

  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].normalizedPath, '/api/profile');
  assert.equal(filtered[0].firstParty, true);
});

test('enforces the full same-origin boundary for first-party traffic', () => {
  const requests: ObservedRequest[] = [
    observed({ url: 'http://shop.test/api/same-origin' }),
    observed({ url: 'http://shop.test:8443/api/different-port' }),
    observed({ url: 'https://shop.test/api/different-protocol' }),
  ];

  const filtered = filterApiRequests(requests, 'http://shop.test/');

  assert.deepEqual(filtered.map((request) => request.normalizedPath), ['/api/same-origin']);
});

test('deduplicates repeated dynamic forms by method and normalized path', () => {
  const requests: CapturedRequest[] = [
    captured({
      method: 'GET',
      url: 'http://shop.test/api/orders/98127',
      normalizedPath: '/api/orders/:id',
      status: 200,
    }),
    captured({
      method: 'GET',
      url: 'http://shop.test/api/orders/77422',
      normalizedPath: '/api/orders/:id',
      status: 200,
    }),
    captured({
      method: 'POST',
      url: 'http://shop.test/api/orders/98127',
      normalizedPath: '/api/orders/:id',
      status: 201,
    }),
  ];

  const dependencies = deduplicateDependencies(requests);

  assert.deepEqual(dependencies.map((dependency) => dependency.id), [
    'GET /api/orders/:id',
    'POST /api/orders/:id',
  ]);
  assert.equal(dependencies[0].observedCount, 2);
  assert.deepEqual(dependencies[0].observedUrls, [
    'http://shop.test/api/orders/98127',
    'http://shop.test/api/orders/77422',
  ]);
});

function observed(overrides: Partial<ObservedRequest>): ObservedRequest {
  return {
    method: 'GET',
    url: 'http://shop.test/api/default',
    host: 'shop.test',
    status: 200,
    resourceType: 'fetch',
    ...overrides,
  };
}

function captured(overrides: Partial<CapturedRequest>): CapturedRequest {
  return {
    ...observed(overrides),
    normalizedPath: '/api/default',
    firstParty: true,
    ...overrides,
  };
}
