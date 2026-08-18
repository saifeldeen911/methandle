import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { basename, dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  chromium,
  type BrowserContext,
  type Page,
  type Request,
  type Response,
} from 'playwright';
import { deduplicateDependencies, filterApiRequests } from './dependencies';
import { matchesFaultScenario } from './faults';
import type {
  FaultScenario,
  Journey,
  JourneyFingerprint,
  LoadingSignal,
  LoadingState,
  JourneyRun,
  ObservedRequest,
} from './types';

interface JourneyModule {
  journey?: Journey;
  journeyName?: string;
  default?: Journey | { journey?: Journey; journeyName?: string };
}

export interface LoadedJourney {
  name: string;
  path: string;
  journey: Journey;
}

export interface CapturedResponseBody {
  method: string;
  url: string;
  status: number;
  mimeType?: string;
  body?: Buffer;
}

interface HarEntry {
  request: {
    method: string;
    url: string;
  };
  response: {
    content?: {
      size?: number;
      mimeType?: string;
      text?: string;
      encoding?: string;
    };
  };
}

interface HarDocument {
  log: {
    entries: HarEntry[];
  };
}

const LOADING_OBSERVATION_WINDOW_MS = 1_000;

export async function loadJourney(journeyPath: string): Promise<LoadedJourney> {
  const absolutePath = resolve(journeyPath);
  try {
    await access(absolutePath);
  } catch {
    throw new Error(`Journey file not found: ${journeyPath}`);
  }

  let module: JourneyModule;
  try {
    module = await import(pathToFileURL(absolutePath).href) as JourneyModule;
  } catch (error: unknown) {
    throw new Error(`Could not load journey file ${journeyPath}: ${toErrorMessage(error)}`);
  }

  const defaultExport = module.default;
  const journey = module.journey
    ?? (typeof defaultExport === 'function' ? defaultExport : defaultExport?.journey);

  if (!journey) {
    throw new Error(`Journey module ${journeyPath} must export an async journey(page) function.`);
  }

  const fallbackName = basename(journeyPath).replace(/\.[^.]+$/, '').replace(/\.spec$/, '');

  return {
    name: module.journeyName
      ?? (typeof defaultExport === 'object' ? defaultExport.journeyName : undefined)
      ?? fallbackName,
    path: absolutePath,
    journey,
  };
}

export async function runJourney(
  journey: Journey,
  options: {
    baseUrl: string;
    settleMs?: number;
    recordHarPath?: string;
    replayHarPath?: string;
    fault?: FaultScenario;
    screenshotPath?: string;
  },
): Promise<JourneyRun> {
  if (options.recordHarPath && options.replayHarPath) {
    throw new Error('A journey run cannot record and replay HAR traffic at the same time.');
  }
  if (options.fault && !options.replayHarPath) {
    throw new Error('Fault injection requires strict HAR replay.');
  }

  const browser = await chromium.launch({ headless: true });
  const observed = new Map<Request, ObservedRequest>();
  const responseBodies: CapturedResponseBody[] = [];
  const responseBodyTasks: Promise<void>[] = [];
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  let injectedRequestCount = 0;
  let context: BrowserContext | undefined;

  try {
    context = await browser.newContext({
      baseURL: options.baseUrl,
      serviceWorkers: 'block',
      ...(options.recordHarPath ? {
        recordHar: {
          path: resolve(options.recordHarPath),
          content: 'embed',
          mode: 'full',
        },
      } : {}),
    });

    if (options.replayHarPath) {
      await context.routeFromHAR(resolve(options.replayHarPath), { notFound: 'abort' });
    }

    if (options.fault) {
      const fault = options.fault;
      await context.route('**/*', async (route) => {
        const request = route.request();

        if (matchesFaultScenario({ method: request.method(), url: request.url() }, fault, options.baseUrl)) {
          injectedRequestCount += 1;
          if (fault.fault === 'http-500') {
            await route.fulfill({
              status: 500,
              contentType: 'application/json',
              body: JSON.stringify({ error: 'Injected HTTP 500' }),
            });
          } else {
            await route.abort('failed');
          }
          return;
        }

        // Keep non-target traffic on the previously registered HAR route.
        await route.fallback();
      });
    }

    const page = await context.newPage();
    page.on('pageerror', (error) => {
      pageErrors.push(error.message);
    });
    page.on('console', (message) => {
      if (message.type() === 'error') {
        consoleErrors.push(message.text());
      }
    });

    page.on('request', (request) => {
      observed.set(request, {
        method: request.method(),
        url: request.url(),
        host: getHost(request.url()),
        status: null,
        resourceType: request.resourceType(),
      });
    });

    page.on('response', (response) => {
      const responseRequest = response.request();
      const observedRequest = observed.get(responseRequest);
      if (observedRequest) {
        observedRequest.status = response.status();
      }

      if (options.recordHarPath
        && isSameOrigin(response.url(), options.baseUrl)) {
        responseBodyTasks.push(captureResponseBody(response, responseRequest, responseBodies));
      }
    });

    page.on('requestfailed', (request) => {
      const observedRequest = observed.get(request);
      if (observedRequest) {
        observedRequest.failure = request.failure()?.errorText;
      }
    });

    let journeyError: string | undefined;

    try {
      await journey(page);
    } catch (error: unknown) {
      journeyError = toErrorMessage(error);
    }

    if (options.settleMs) {
      await page.waitForTimeout(options.settleMs);
    }

    const screenshotPath = options.screenshotPath
      ? resolve(options.screenshotPath)
      : undefined;
    const artifactDiagnostics: string[] = [];
    if (screenshotPath) {
      try {
        await mkdir(dirname(screenshotPath), { recursive: true });
        await page.screenshot({ path: screenshotPath });
      } catch {
        // A missing screenshot is an artifact problem, not an invalid journey
        // or finding. Keep the observation and record only a safe category.
        artifactDiagnostics.push('Screenshot capture failed.');
      }
    }

    const requests = [...observed.values()];

    return {
      requests,
      fingerprint: await createFingerprint(page, requests, options.baseUrl, pageErrors, consoleErrors),
      journeyError,
      injectedRequestCount,
      ...(screenshotPath && artifactDiagnostics.length === 0 ? { screenshotPath } : {}),
      ...(artifactDiagnostics.length > 0 ? { artifactDiagnostics } : {}),
    };
  } finally {
    if (options.recordHarPath) {
      await Promise.allSettled(responseBodyTasks);
    }

    try {
      await context?.close();
    } finally {
      if (options.recordHarPath && context && responseBodies.length > 0) {
        await patchHarResponseBodies(resolve(options.recordHarPath), responseBodies);
      }
      await browser.close();
    }
  }
}

export async function patchHarResponseBodies(
  filePath: string,
  capturedBodies: CapturedResponseBody[],
): Promise<void> {
  const har = JSON.parse(await readFile(filePath, 'utf8')) as HarDocument;
  const bodyQueues = new Map<string, CapturedResponseBody[]>();

  for (const capturedBody of capturedBodies) {
    const key = requestKey(capturedBody.method, capturedBody.url);
    const queue = bodyQueues.get(key) ?? [];
    queue.push(capturedBody);
    bodyQueues.set(key, queue);
  }

  for (const entry of har.log.entries) {
    const capture = bodyQueues.get(requestKey(entry.request.method, entry.request.url))?.shift();
    if (!capture?.body || entry.response.content?.text !== undefined) {
      continue;
    }

    const content = entry.response.content ?? {};
    entry.response.content = {
      ...content,
      size: capture.body.byteLength,
      mimeType: content.mimeType ?? capture.mimeType,
      text: capture.body.toString('base64'),
      encoding: 'base64',
    };
  }

  await writeFile(filePath, `${JSON.stringify(har, null, 2)}\n`, 'utf8');
}

async function captureResponseBody(
  response: Response,
  request: Request,
  captures: CapturedResponseBody[],
): Promise<void> {
  const capture: CapturedResponseBody = {
    method: request.method(),
    url: response.url(),
    status: response.status(),
    mimeType: response.headers()['content-type'],
  };

  try {
    capture.body = await readResponseBody(response);
  } catch {
    // Body capture is best effort; native HAR replay remains the fallback.
  }

  captures.push(capture);
}

async function readResponseBody(response: Response): Promise<Buffer | undefined> {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      response.body(),
      new Promise<undefined>((resolveBody) => {
        timeout = setTimeout(() => resolveBody(undefined), 2_000);
      }),
    ]);
  } finally {
    if (timeout) {
      clearTimeout(timeout);
    }
  }
}

async function createFingerprint(
  page: Page,
  observedRequests: ObservedRequest[],
  baseUrl: string,
  pageErrors: string[],
  consoleErrors: string[],
): Promise<JourneyFingerprint> {
  const requests = filterApiRequests(observedRequests, baseUrl);
  const dependencies = deduplicateDependencies(requests);
  let meaningfulVisibleText: string[] = [];

  try {
    meaningfulVisibleText = (await page.locator('body').innerText())
      .split(/\r?\n/)
      .map((line) => line.replace(/\s+/g, ' ').trim())
      .filter(Boolean);
  } catch {
    // A partially loaded replay may not have a readable document.
  }

  const loadingState = await observeLoadingState(page);

  return {
    finalUrl: page.url(),
    dependencyCount: dependencies.length,
    dependencyKeys: dependencies.map((dependency) => dependency.id),
    pageErrors: [...pageErrors],
    consoleErrors: [...consoleErrors],
    meaningfulVisibleText,
    loadingState,
  };
}

async function observeLoadingState(page: Page): Promise<LoadingState> {
  const initial = await readLoadingSignals(page);
  if (initial.length === 0) {
    return emptyLoadingState();
  }

  const initialUrl = safePageUrl(page);
  if (initialUrl === undefined) {
    return {
      initial,
      persistent: [],
      observationWindowMs: LOADING_OBSERVATION_WINDOW_MS,
    };
  }

  try {
    await page.waitForTimeout(LOADING_OBSERVATION_WINDOW_MS);
    if (safePageUrl(page) !== initialUrl) {
      return {
        initial,
        persistent: [],
        observationWindowMs: LOADING_OBSERVATION_WINDOW_MS,
      };
    }

    const secondSample = await readLoadingSignals(page);
    if (safePageUrl(page) !== initialUrl) {
      return {
        initial,
        persistent: [],
        observationWindowMs: LOADING_OBSERVATION_WINDOW_MS,
      };
    }

    const secondSampleKeys = new Set(secondSample.map(loadingSignalKey));
    return {
      initial,
      persistent: initial.filter((signal) => secondSampleKeys.has(loadingSignalKey(signal))),
      observationWindowMs: LOADING_OBSERVATION_WINDOW_MS,
    };
  } catch {
    // Loading evidence is advisory. A closed or navigating page cannot prove persistence.
    return {
      initial,
      persistent: [],
      observationWindowMs: LOADING_OBSERVATION_WINDOW_MS,
    };
  }
}

async function readLoadingSignals(page: Page): Promise<LoadingSignal[]> {
  try {
    return await page.evaluate(readLoadingSignalsInPage);
  } catch {
    // A page transition or closed page must not become loading persistence evidence.
    return [];
  }
}

function readLoadingSignalsInPage(): LoadingSignal[] {
  const loadingStatusPhrase = /^(?:loading|please\s+wait|fetching|processing|saving|submitting|updating|refreshing|syncing|placing\s+order)(?:\s+[a-z0-9][a-z0-9\s'_-]*)?(?:[.!…]+)?$/i;
  const nonLoadingStatusPhrase = /\b(?:failed|failure|error|unable|couldn't|could\s+not|not|done|complete|completed|success|successful|ready)\b/i;
  const signals: LoadingSignal[] = [];
  const signalSelectors: Array<{
    selector: string;
    source: LoadingSignal['source'];
    statusOnly: boolean;
  }> = [
    { selector: '[aria-busy="true"]', source: 'aria-busy', statusOnly: false },
    { selector: '[role="progressbar"], progress', source: 'progressbar', statusOnly: false },
    { selector: '[role="status"]', source: 'status', statusOnly: true },
  ];

  for (const signalSelector of signalSelectors) {
    for (const element of Array.from(document.querySelectorAll(signalSelector.selector))) {
      const rect = element.getBoundingClientRect();
      if (element.closest('[aria-hidden="true"]')
        || rect.width <= 0
        || rect.height <= 0
        || window.getComputedStyle(element).visibility === 'hidden') {
        continue;
      }

      const textCandidates = [
        element.getAttribute('aria-label') ?? '',
        ...(element.getAttribute('aria-labelledby') ?? '')
          .split(/\s+/)
          .filter(Boolean)
          .map((id) => document.getElementById(id)?.textContent ?? ''),
        element.getAttribute('aria-valuetext') ?? '',
        (element as HTMLElement).innerText ?? element.textContent ?? '',
      ];
      let text = '';
      for (const candidate of textCandidates) {
        const normalized = candidate.replace(/\s+/g, ' ').trim();
        if (normalized) {
          text = normalized;
          break;
        }
      }

      if (signalSelector.statusOnly
        && (!loadingStatusPhrase.test(text) || nonLoadingStatusPhrase.test(text))) {
        continue;
      }

      signals.push({ source: signalSelector.source, text });
    }
  }

  const seen = new Set<string>();
  return signals.filter((signal) => {
    const key = `${signal.source}\u0000${signal.text}`;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

function emptyLoadingState(): LoadingState {
  return {
    initial: [],
    persistent: [],
    observationWindowMs: 0,
  };
}

function loadingSignalKey(signal: LoadingSignal): string {
  return `${signal.source}\u0000${signal.text}`;
}

function safePageUrl(page: Page): string | undefined {
  try {
    return page.url();
  } catch {
    return undefined;
  }
}

function toErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function getHost(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return '';
  }
}

function isSameOrigin(url: string, baseUrl: string): boolean {
  try {
    return new URL(url).origin === new URL(baseUrl).origin;
  } catch {
    return false;
  }
}

function requestKey(method: string, url: string): string {
  return `${method.toUpperCase()} ${url}`;
}
