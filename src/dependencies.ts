import type { CapturedRequest, Dependency, ObservedRequest } from './types';

const API_RESOURCE_TYPES = new Set(['fetch', 'xhr']);
const NOISE_PATH_PATTERNS = [
  /(?:^|\/)(?:analytics|telemetry|metrics|collect)(?:\/|$)/i,
  /(?:^|\/)(?:sentry|error-reporting)(?:\/|$)/i,
  /(?:^|\/)(?:hot-update|sockjs|webpack-hmr|__vite|@vite|_next\/webpack-hmr)(?:\/|$)/i,
  /(?:^|\/)(?:favicon|service-worker)(?:[./]|$)/i,
];
const STATIC_FILE_PATTERN = /\.(?:css|gif|html?|ico|jpe?g|js|map|png|svg|webp|woff2?|ttf)$/i;

export function normalizePath(input: string): string {
  const pathname = getPathname(input);
  const segments = pathname.split('/').filter(Boolean).map(normalizeSegment);

  return segments.length === 0 ? '/' : `/${segments.join('/')}`;
}

function getPathname(input: string): string {
  try {
    return decodeURIComponent(new URL(input, 'http://localhost').pathname);
  } catch {
    return input.split(/[?#]/, 1)[0] || '/';
  }
}

function normalizeSegment(segment: string): string {
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(segment)) {
    return ':uuid';
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(segment)) {
    return ':date';
  }

  if (/^[0-9a-f]{16,}$/i.test(segment)) {
    return ':hash';
  }

  if (/^\d+$/.test(segment)) {
    return ':id';
  }

  return segment;
}

export function isFirstPartyUrl(url: string, firstPartyUrl: string): boolean {
  try {
    return new URL(url).origin === new URL(firstPartyUrl).origin;
  } catch {
    return false;
  }
}

export function isRelevantRequest(request: ObservedRequest, firstParty: boolean): boolean {
  if (!firstParty || !API_RESOURCE_TYPES.has(request.resourceType)) {
    return false;
  }

  let pathname: string;
  try {
    pathname = new URL(request.url).pathname;
  } catch {
    return false;
  }

  if (STATIC_FILE_PATTERN.test(pathname)) {
    return false;
  }

  return !NOISE_PATH_PATTERNS.some((pattern) => pattern.test(pathname));
}

export function filterApiRequests(requests: ObservedRequest[], firstPartyUrl: string): CapturedRequest[] {
  return requests.flatMap((request) => {
    const firstParty = isFirstPartyUrl(request.url, firstPartyUrl);

    if (!isRelevantRequest(request, firstParty)) {
      return [];
    }

    return [{
      ...request,
      method: request.method.toUpperCase(),
      normalizedPath: normalizePath(request.url),
      firstParty,
    }];
  });
}

export function deduplicateDependencies(requests: CapturedRequest[]): Dependency[] {
  const dependencies = new Map<string, Dependency>();

  for (const request of requests) {
    const method = request.method.toUpperCase();
    const id = `${method} ${request.normalizedPath}`;
    const existing = dependencies.get(id);

    if (existing) {
      existing.observedCount += 1;
      if (!existing.observedUrls.includes(request.url)) {
        existing.observedUrls.push(request.url);
      }
      if (request.status !== null && !existing.statuses.includes(request.status)) {
        existing.statuses.push(request.status);
      }
      continue;
    }

    dependencies.set(id, {
      id,
      method,
      url: request.url,
      host: request.host,
      status: request.status,
      normalizedPath: request.normalizedPath,
      firstParty: request.firstParty,
      observedCount: 1,
      observedUrls: [request.url],
      statuses: request.status === null ? [] : [request.status],
    });
  }

  return [...dependencies.values()];
}
