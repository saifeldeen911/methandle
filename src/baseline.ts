import { access, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { deduplicateDependencies, filterApiRequests } from './dependencies';
import { loadJourney, runJourney } from './runner';
import type { BaselineResult } from './types';

export async function discoverBaseline(options: {
  journeyPath: string;
  baseUrl: string;
}): Promise<BaselineResult> {
  return executeBaseline(options);
}

export async function recordBaseline(options: {
  journeyPath: string;
  baseUrl: string;
  recordingPath: string;
}): Promise<BaselineResult> {
  const recordingPath = resolve(options.recordingPath);
  await mkdir(dirname(recordingPath), { recursive: true });
  // A failed browser launch must not leave an older, possibly unsafe HAR at the
  // requested path. A new recording replaces the path atomically from the
  // caller's perspective only after the browser context has closed.
  await rm(recordingPath, { force: true });

  let result: BaselineResult;
  try {
    result = await executeBaseline({
      ...options,
      recordHarPath: recordingPath,
    });
  } catch (error: unknown) {
    // Playwright closes the recording context in runJourney's finally block.
    // Redact the partial HAR before rethrowing the journey failure.
    await redactHarOrRemove(recordingPath);
    throw error;
  }

  await redactHarOrRemove(recordingPath);

  return {
    ...result,
    recordingPath,
  };
}

async function executeBaseline(options: {
  journeyPath: string;
  baseUrl: string;
  recordHarPath?: string;
}): Promise<BaselineResult> {
  const loadedJourney = await loadJourney(options.journeyPath);
  const run = await runJourney(loadedJourney.journey, {
    baseUrl: options.baseUrl,
    settleMs: 100,
    recordHarPath: options.recordHarPath,
  });
  if (run.journeyError) {
    throw new Error(`Baseline journey failed: ${run.journeyError}`);
  }

  const requests = filterApiRequests(run.requests, options.baseUrl);

  return {
    journey: loadedJourney.name,
    journeyPath: loadedJourney.path,
    baseUrl: options.baseUrl,
    mode: 'live',
    requests,
    dependencies: deduplicateDependencies(requests),
    fingerprint: run.fingerprint,
  };
}

export function serializeBaseline(result: BaselineResult): string {
  return `${JSON.stringify(result, null, 2)}\n`;
}

interface HarHeader {
  name?: string;
  value?: string;
}

interface HarCookie {
  name?: string;
  value?: string;
}

interface HarEntry {
  request?: { headers?: HarHeader[]; cookies?: HarCookie[] };
  response?: { headers?: HarHeader[]; cookies?: HarCookie[] };
}

interface HarDocument {
  log?: { entries?: HarEntry[] };
}

const SENSITIVE_HEADER = /^(authorization|cookie|set-cookie|proxy-authorization|x-api-key)$/i;

export async function redactHarHeaders(filePath: string): Promise<void> {
  const har = JSON.parse(await readFile(filePath, 'utf8')) as HarDocument;

  for (const entry of har.log?.entries ?? []) {
    if (entry.request?.headers) {
      entry.request.headers = redactHeaders(entry.request.headers);
    }
    if (entry.request?.cookies) {
      entry.request.cookies = redactCookies(entry.request.cookies);
    }
    if (entry.response?.headers) {
      entry.response.headers = redactHeaders(entry.response.headers);
    }
    if (entry.response?.cookies) {
      entry.response.cookies = redactCookies(entry.response.cookies);
    }
  }

  await writeFile(filePath, `${JSON.stringify(har, null, 2)}\n`, 'utf8');
}

async function redactHarOrRemove(filePath: string): Promise<void> {
  try {
    await access(filePath);
  } catch (error: unknown) {
    if (isMissingPathError(error)) {
      return;
    }

    await removeUnsafeHar(filePath);
    throw new Error('Could not safely inspect the baseline HAR; the unsafe artifact was removed.');
  }

  try {
    await redactHarHeaders(filePath);
  } catch {
    await removeUnsafeHar(filePath);
    throw new Error('Could not safely redact the baseline HAR; the unsafe artifact was removed.');
  }
}

async function removeUnsafeHar(filePath: string): Promise<void> {
  try {
    await rm(filePath, { force: true });
  } catch {
    try {
      await rename(filePath, `${filePath}.unsafe`);
    } catch {
      throw new Error('Could not safely redact or remove the baseline HAR artifact.');
    }
  }
}

function isMissingPathError(error: unknown): boolean {
  return typeof error === 'object'
    && error !== null
    && 'code' in error
    && (error as { code?: unknown }).code === 'ENOENT';
}

function redactHeaders(headers: HarHeader[]): HarHeader[] {
  return headers.map((header) => SENSITIVE_HEADER.test(header.name ?? '')
    ? { ...header, value: '[REDACTED]' }
    : header);
}

function redactCookies(cookies: HarCookie[]): HarCookie[] {
  return cookies.map((cookie) => ({ ...cookie, value: '[REDACTED]' }));
}
