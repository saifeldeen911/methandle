import type { Dependency, FaultKind, FaultScenario, ObservedRequest } from './types';

export function createHttp500Scenarios(dependencies: Dependency[]): FaultScenario[] {
  return createScenarios(dependencies, 'http-500');
}

export function createAbortScenarios(dependencies: Dependency[]): FaultScenario[] {
  return createScenarios(dependencies, 'abort');
}

function createScenarios(dependencies: Dependency[], fault: FaultKind): FaultScenario[] {
  return dependencies
    .filter((dependency) => dependency.firstParty && isUnambiguousDependency(dependency))
    .map((dependency) => ({
      method: dependency.method,
      pattern: getPathname(dependency.url, dependency.normalizedPath),
      dependency: dependency.id,
      fault,
    }));
}

export function isUnambiguousDependency(dependency: Dependency): boolean {
  return dependency.observedCount === 1 && dependency.observedUrls.length === 1;
}

export function matchesFaultScenario(
  request: Pick<ObservedRequest, 'method' | 'url'>,
  scenario: FaultScenario,
  baseUrl: string,
): boolean {
  try {
    const requestUrl = new URL(request.url);
    const targetUrl = new URL(baseUrl);

    return request.method.toUpperCase() === scenario.method.toUpperCase()
      && requestUrl.origin === targetUrl.origin
      && requestUrl.pathname === scenario.pattern;
  } catch {
    return false;
  }
}

function getPathname(url: string, fallback: string): string {
  try {
    return new URL(url).pathname;
  } catch {
    return fallback;
  }
}
