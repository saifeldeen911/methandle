import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import {
  discoverBaseline,
  recordBaseline,
  serializeBaseline,
} from './baseline';
import { runCheck } from './check';
import { normalizePath } from './dependencies';
import {
  readBaseline,
  serializeReplay,
  verifyReplay,
} from './replay';
import { buildMatrix, runFaultSweep, serializeSweep, summarizeCell } from './sweep';
import type { BaselineResult, FaultKind, ReplayResult, SweepResult } from './types';

type Command = 'check' | 'discover' | 'record' | 'replay' | 'fault';

interface RunOptions {
  kind: 'run';
  command: Command;
  journeyPath: string;
  baseUrl: string;
  outputPath: string;
  recordingPath: string;
  baselinePath: string;
  screenshotPath: string;
}

type CliOptions = RunOptions | { kind: 'help' };

export async function main(): Promise<void> {
  const parsed = parseArgs(process.argv.slice(2));
  if (parsed.kind === 'help') {
    console.log(usage());
    return;
  }

  const options = parsed;

  if (options.command === 'check') {
    const result = await runCheck({
      journeyPath: options.journeyPath,
      baseUrl: options.baseUrl,
      recordingPath: options.recordingPath,
      baselinePath: options.baselinePath,
      outputPath: options.outputPath,
      screenshotPath: options.screenshotPath,
    });

    printCheck(result.sweep, result.baselinePath, result.outputPath);
    if (hasInfrastructureFailure(result.sweep)) {
      process.exitCode = 1;
    }
    return;
  }

  if (options.command === 'replay') {
    const baseline = await readBaseline(options.baselinePath);
    const result = await verifyReplay({
      journeyPath: options.journeyPath,
      baseUrl: options.baseUrl,
      recordingPath: options.recordingPath,
      baseline,
    });

    const outputPath = await writeResult(options.outputPath, serializeReplay(result));
    printReplay(result, outputPath);

    if (result.status === 'mismatch') {
      process.exitCode = 1;
    }
    return;
  }

  if (options.command === 'fault') {
    const baseline = await readBaseline(options.baselinePath);
    const result = await runFaultSweep({
      journeyPath: options.journeyPath,
      baseUrl: options.baseUrl,
      recordingPath: options.recordingPath,
      baseline,
      screenshotPath: options.screenshotPath,
    });

    const outputPath = await writeResult(options.outputPath, serializeSweep(result));
    printSweep(result, outputPath);

    if (result.replayVerification.status === 'mismatch'
      || result.summary.invalid > 0
      || result.summary.replayMismatch > 0) {
      process.exitCode = 1;
    }
    return;
  }

  const result = options.command === 'record'
    ? await recordBaseline({
      journeyPath: options.journeyPath,
      baseUrl: options.baseUrl,
      recordingPath: options.recordingPath,
    })
    : await discoverBaseline({
      journeyPath: options.journeyPath,
      baseUrl: options.baseUrl,
    });

  const outputPath = await writeResult(options.outputPath, serializeBaseline(result));
  printBaseline(result, outputPath, options.command === 'record');
}

export function parseArgs(args: string[]): CliOptions {
  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    return { kind: 'help' };
  }

  let command: Command = 'discover';
  let index = 0;

  if (isCommand(args[0])) {
    command = args[0];
    index = 1;
  }

  let journeyPath: string | undefined;
  let baseUrl: string | undefined;
  let outputPath: string | undefined;
  let recordingPath: string | undefined;
  let baselinePath: string | undefined;
  let screenshotPath: string | undefined;

  for (; index < args.length; index += 1) {
    const argument = args[index];

    if (argument.startsWith('--')) {
      const value = args[index + 1];
      if (!value || value.startsWith('-')) {
        throw new Error(`Missing value for ${argument}\n\n${usage()}`);
      }

      if (argument === '--base-url') baseUrl = value;
      else if (argument === '--output') outputPath = value;
      else if (argument === '--har' || argument === '--recording') recordingPath = value;
      else if (argument === '--baseline') baselinePath = value;
      else if (argument === '--screenshot') screenshotPath = value;
      else throw new Error(`Unknown option ${argument}\n\n${usage()}`);

      index += 1;
      continue;
    }

    if (argument.startsWith('-')) {
      throw new Error(`Unknown option ${argument}\n\n${usage()}`);
    }

    if (journeyPath) {
      throw new Error(`Unexpected argument ${argument}\n\n${usage()}`);
    }
    journeyPath = argument;
  }

  if (!journeyPath) {
    throw new Error(`Missing journey file.\n\n${commandUsage(command)}`);
  }

  const resolvedBaseUrl = baseUrl ?? process.env.BASE_URL;
  if (!resolvedBaseUrl) {
    throw new Error(`Missing base URL.\n\n${commandUsage(command)}`);
  }
  validateBaseUrl(resolvedBaseUrl);

  return {
    kind: 'run',
    command,
    journeyPath,
    baseUrl: resolvedBaseUrl,
    outputPath: outputPath
      ?? (command === 'check'
        ? '.methandle/check.json'
        : command === 'replay'
        ? '.methandle/replay.json'
        : command === 'fault' ? '.methandle/fault.json' : '.methandle/baseline.json'),
    recordingPath: recordingPath ?? '.methandle/baseline.har',
    baselinePath: baselinePath ?? '.methandle/baseline.json',
    screenshotPath: screenshotPath ?? '.methandle/fault.png',
  };
}

function validateBaseUrl(value: string): void {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`Invalid base URL "${value}". Use an absolute http:// or https:// URL.`);
  }

  if (!['http:', 'https:'].includes(parsed.protocol) || !parsed.hostname) {
    throw new Error(`Invalid base URL "${value}". Use an absolute http:// or https:// URL.`);
  }
}

async function writeResult(outputPath: string, content: string): Promise<string> {
  const absolutePath = resolve(outputPath);
  await mkdir(dirname(absolutePath), { recursive: true });
  await writeFile(absolutePath, content, 'utf8');
  return absolutePath;
}

function printBaseline(result: BaselineResult, outputPath: string, showSafetyNotice = false): void {
  console.log(`Journey: ${result.journey}`);
  console.log(`First-party dependencies: ${result.dependencies.length}`);
  console.log('');

  for (const dependency of result.dependencies) {
    console.log(`${dependency.method.padEnd(4)} ${dependency.normalizedPath}`);
  }

  console.log('');
  if (result.recordingPath) {
    console.log(`Baseline HAR: ${result.recordingPath}`);
  }
  console.log(`Baseline JSON: ${outputPath}`);
  if (showSafetyNotice) {
    console.log('');
    printArtifactSafetyNotice();
  }
}

function printCheck(result: SweepResult, baselinePath: string, outputPath: string): void {
  if (result.replayVerification.status === 'mismatch') {
    console.log('Replay verification failed');
    console.log('');
    console.log('methandle stopped before fault injection because the clean journey could not be reproduced deterministically.');
    if (result.replayVerification.unmatchedRequests[0]) {
      console.log(`First unmatched request: ${sanitizeTerminalRequest(result.replayVerification.unmatchedRequests[0]) ?? 'normalized request unavailable'}`);
    }
    console.log('No fault scenarios were executed.');
    console.log('No live fallback was used.');
    console.log('');
  }

  printSweep(result, outputPath);
  console.log(`Baseline HAR: ${result.replayVerification.recordingPath}`);
  console.log(`Baseline JSON: ${baselinePath}`);
  console.log('');
  printArtifactSafetyNotice();
}

function printArtifactSafetyNotice(): void {
  console.log('Artifact safety: HAR and result artifacts may contain credentials, tokens, personal data, and response bodies.');
  console.log('Default artifacts stay under .methandle/. Do not commit or upload recorded artifacts.');
}

function printReplay(result: ReplayResult, outputPath: string): void {
  console.log(`Replay: ${result.status === 'verified' ? 'VERIFIED' : 'BASELINE_REPLAY_MISMATCH'}`);
  console.log(`Journey: ${result.journey}`);
  console.log(`Replay dependencies: ${result.dependencies.length}`);

  if (result.status === 'mismatch') {
    console.log('');
    console.log('Replay verification failed. No live fallback was used.');
    console.log('');
    for (const reason of result.reasons) {
      console.log(`- ${sanitizeTerminalDiagnostic(reason)}`);
    }
  }

  console.log('');
  console.log(`Replay JSON: ${outputPath}`);
}

function printSweep(result: SweepResult, outputPath: string): void {
  const matrix = buildMatrix(result);
  const dependencyWidth = Math.max(
    'Dependency'.length,
    ...matrix.rows.map((row) => row.dependencyId.length),
  );
  const columns = matrix.faults.map((fault) => ({
    fault,
    label: formatFaultLabel(fault),
    width: Math.max(
      formatFaultLabel(fault).length,
      ...matrix.rows.map((row) => summarizeCell(
        row.cells.find((cell) => cell.fault === fault)!,
      ).length),
    ),
  }));

  console.log('Failure Matrix');
  console.log(`Journey: ${result.journey}`);
  console.log('');

  if (result.scenarios.length === 0) {
    console.log('No first-party same-origin dependencies were discovered.');
    console.log('No fault scenarios were generated.');
    console.log('');
  }

  console.log(`${'Dependency'.padEnd(dependencyWidth)}  ${columns.map((column) => column.label.padEnd(column.width)).join('  ')}`);
  console.log(`${'-'.repeat(dependencyWidth)}  ${columns.map((column) => '-'.repeat(column.width)).join('  ')}`);

  for (const row of matrix.rows) {
    const summaries = columns.map((column) => summarizeCell(
      row.cells.find((cell) => cell.fault === column.fault)!,
    ).padEnd(column.width));
    console.log(`${row.dependencyId.padEnd(dependencyWidth)}  ${summaries.join('  ')}`);
  }

  const findingScenarios = result.scenarios.filter((scenario) => (
    scenario.observation.status === 'verified' && scenario.findings.length > 0
  ));
  if (findingScenarios.length > 0) {
    console.log('');
    console.log('Findings');
    console.log('');

    for (const scenarioResult of findingScenarios) {
      console.log(`${scenarioResult.scenario.dependency} x ${formatFaultLabel(scenarioResult.scenario.fault)}`);
      for (const [index, finding] of scenarioResult.findings.entries()) {
        if (index > 0) {
          console.log('');
        }
        console.log(`  ${finding.verdict.toUpperCase()} / ${finding.confidence.toUpperCase()}`);
        console.log(`  ${finding.summary}`);
        console.log(`  Rule: ${finding.rule}`);
        for (const evidence of finding.evidence) {
          console.log(`  - ${sanitizeTerminalEvidence(evidence)}`);
        }
      }
      console.log('');
    }
  }

  const diagnosticScenarios = result.scenarios.filter((scenario) => (
    scenario.observation.status !== 'verified'
  ));
  if (diagnosticScenarios.length > 0) {
    console.log('Scenario diagnostics');
    console.log('');

    for (const scenarioResult of result.scenarios) {
      if (scenarioResult.observation.status === 'verified') {
        continue;
      }

      console.log(`${scenarioResult.scenario.dependency} x ${formatFaultLabel(scenarioResult.scenario.fault)}`);
      console.log(`  ${summarizeCell({
        dependencyId: scenarioResult.scenario.dependency,
        fault: scenarioResult.scenario.fault,
        scenarioStatus: scenarioResult.observation.status,
        findings: scenarioResult.findings,
      })}`);
      for (const reason of scenarioResult.observation.reasons) {
        console.log(`  - ${sanitizeTerminalDiagnostic(reason)}`);
      }
      console.log('');
    }
  }

  const backendRequests = result.scenarios.reduce(
    (total, scenario) => total + scenario.observation.network.liveBackendRequests,
    0,
  );
  console.log(`${result.summary.findings} finding${result.summary.findings === 1 ? '' : 's'} across ${result.summary.verified} verified scenario${result.summary.verified === 1 ? '' : 's'}.`);
  console.log('');
  console.log(`Verified scenarios: ${result.summary.verified}/${result.summary.scenarios}`);
  console.log(`Invalid scenarios: ${result.summary.invalid}`);
  console.log(`Clean replay: ${result.replayVerification.status === 'verified' ? 'VERIFIED' : 'MISMATCH'}`);
  console.log(`Replay mismatches: ${result.summary.replayMismatch}`);
  console.log(`High-confidence broken: ${result.summary.highConfidenceBroken}`);
  console.log(`Backend API requests: ${backendRequests}`);
  console.log('');
  console.log(`Sweep JSON: ${outputPath}`);
}

function formatFaultLabel(fault: FaultKind): string {
  return fault === 'http-500' ? 'HTTP 500' : 'ABORT';
}

function hasInfrastructureFailure(result: SweepResult): boolean {
  return result.replayVerification.status === 'mismatch'
    || result.summary.invalid > 0
    || result.summary.replayMismatch > 0;
}

function isCommand(value: string | undefined): value is Command {
  return value === 'check'
    || value === 'discover'
    || value === 'record'
    || value === 'replay'
    || value === 'fault';
}

export function usage(): string {
  return [
    'methandle tests how your frontend handles API failures along a Playwright journey.',
    '',
    'Usage:',
    '  methandle check <journey> --base-url <url>',
    '  methandle discover <journey> --base-url <url>',
    '  methandle record <journey> --base-url <url>',
    '  methandle replay <journey> --base-url <url>',
    '  methandle fault <journey> --base-url <url>',
    '',
    'Commands:',
    '  check      Run the full methandle workflow',
    '  discover   Inspect runtime dependencies',
    '  record     Record a clean baseline',
    '  replay     Verify deterministic replay',
    '  fault      Run fault experiments from a recorded baseline',
    '',
    'Options:',
    '  --base-url URL',
    '  --output FILE',
    '  --har FILE',
    '  --baseline FILE',
    '  --screenshot FILE',
    '',
    'check records one live baseline, verifies strict replay, and runs the Failure Matrix.',
    'Default artifacts: .methandle/baseline.json, .methandle/baseline.har,',
    'and .methandle/check.json.',
  ].join('\n');
}

function commandUsage(command: Command): string {
  return [
    'Usage:',
    `  methandle ${command} <journey> --base-url <url>`,
  ].join('\n');
}

export function formatCliError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  if (/browserType\.launch|Executable doesn't exist|Failed to launch browser/i.test(message)) {
    return [
      'Could not launch Chromium.',
      '',
      'Install the supported browser with:',
      '  npx playwright install chromium',
    ].join('\n');
  }

  if (/^Could not load journey file\b/i.test(message)) {
    return 'Could not load the journey module. Check the file and its exported journey(page) function.';
  }
  if (/^Journey file not found\b/i.test(message)) {
    return 'Journey file not found.';
  }
  if (/^Journey module .* must export/i.test(message)) {
    return 'Journey module must export an async journey(page) function.';
  }
  if (/^Baseline journey failed:/i.test(message)) {
    return 'Baseline journey failed. The live journey did not complete.';
  }
  if (/^Fault execution failed:/i.test(message)) {
    return 'Fault execution failed. See the local JSON artifact for details.';
  }

  return message;
}

export function sanitizeTerminalDiagnostic(reason: string): string {
  const trimmed = reason.trim();

  if (/^Unmatched replay requests:/i.test(trimmed)) {
    const requests = trimmed.slice(trimmed.indexOf(':') + 1)
      .split(',')
      .map(sanitizeTerminalRequest)
      .filter((request): request is string => request !== undefined);
    return requests.length > 0
      ? `Unmatched replay requests: ${requests.join(', ')}`
      : 'Unmatched replay request (normalized path unavailable).';
  }

  if (/^BASELINE_REPLAY_MISMATCH:/i.test(trimmed)) {
    return 'Replay setup failed (recording or journey could not be loaded).';
  }
  if (/^Replay journey failed:/i.test(trimmed)) {
    return 'Replay journey failed (assertion or execution error; see local JSON artifact for details).';
  }
  if (/^Fault execution failed:/i.test(trimmed)) {
    return 'Fault execution failed (browser or journey error; see local JSON artifact for details).';
  }
  if (/^Final URL mismatch:/i.test(trimmed)) {
    return 'Final URL mismatch between the live baseline and replay.';
  }
  if (/^Injected .* request did not produce exactly one HTTP 500 response\.$/i.test(trimmed)) {
    return 'Target fault injection did not produce exactly one HTTP 500 response.';
  }
  if (/^Injected .* request did not produce exactly one request failure\.$/i.test(trimmed)) {
    return 'Target fault injection did not produce exactly one request failure.';
  }
  if (/^Ambiguous normalized dependency target/i.test(trimmed)) {
    return 'Ambiguous normalized dependency target; the fault was not executed.';
  }
  if (/^Expected exactly one fault injection, received \d+\.$/i.test(trimmed)) {
    return trimmed;
  }
  if (/^(?:Dependency inventory|Page errors|Console errors|Meaningful visible text) changed/i.test(trimmed)) {
    return trimmed;
  }

  return 'Diagnostic omitted from terminal output; see the local JSON artifact for details.';
}

function sanitizeTerminalRequest(value: string): string | undefined {
  const match = value.trim().match(/^([A-Za-z]+)\s+(.+)$/);
  if (!match || !/^[A-Za-z]+$/.test(match[1])) {
    return undefined;
  }

  const path = normalizePath(match[2]);
  return path.startsWith('/') ? `${match[1].toUpperCase()} ${path}` : undefined;
}

function sanitizeTerminalEvidence(evidence: string): string {
  if (/^\w+\s+.+ was forced to return HTTP \d+$/.test(evidence)) {
    return evidence;
  }
  if (/^bounded loading observation window: \d+ ms$/.test(evidence)) {
    return evidence;
  }

  const technicalError = evidence.match(/^visible technical error \(([^)]+)\) appeared:/);
  if (technicalError) {
    return `visible technical error (${technicalError[1]}) appeared (details in local JSON artifact).`;
  }
  const loadingSignal = evidence.match(/^persistent loading signal \(([^)]+)\) remained:/);
  if (loadingSignal) {
    return `persistent loading signal (${loadingSignal[1]}) remained (details in local JSON artifact).`;
  }
  if (evidence.startsWith('visible success state appeared:')) {
    return 'visible success state appeared after the failed mutation (details in local JSON artifact).';
  }

  return 'Evidence retained in the local JSON artifact.';
}
