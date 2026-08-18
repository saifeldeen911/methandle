import assert from 'node:assert/strict';
import test from 'node:test';
import { formatCliError, parseArgs, sanitizeTerminalDiagnostic } from '../src/cli';

test('CLI help is available without a journey', () => {
  assert.deepEqual(parseArgs(['--help']), { kind: 'help' });
  assert.deepEqual(parseArgs([]), { kind: 'help' });
});

test('CLI reports a missing journey with command-specific usage', () => {
  assert.throws(
    () => parseArgs(['check', '--base-url', 'http://localhost:3000']),
    new Error('Missing journey file.\n\nUsage:\n  methandle check <journey> --base-url <url>'),
  );
});

test('CLI validates the base URL before launching Chromium', () => {
  assert.throws(
    () => parseArgs(['check', './checkout.journey.ts', '--base-url', 'not-a-url']),
    new Error('Invalid base URL "not-a-url". Use an absolute http:// or https:// URL.'),
  );
});

test('CLI defaults artifacts to the .methandle directory', () => {
  const options = parseArgs([
    'check',
    './checkout.journey.ts',
    '--base-url',
    'http://localhost:3000',
  ]);

  assert.equal(options.kind, 'run');
  if (options.kind !== 'run') {
    return;
  }

  assert.equal(options.recordingPath, '.methandle/baseline.har');
  assert.equal(options.baselinePath, '.methandle/baseline.json');
  assert.equal(options.outputPath, '.methandle/check.json');
  assert.equal(options.screenshotPath, '.methandle/fault.png');
});

test('CLI turns Chromium launch failures into an actionable error', () => {
  assert.match(
    formatCliError(new Error('browserType.launch: Executable does not exist at /tmp/chromium')),
    /Could not launch Chromium[\s\S]*npx playwright install chromium/,
  );
});

test('terminal diagnostics omit raw journey, loader, and fault secrets', () => {
  const secret = 'terminal-sentinel-secret';
  const output = [
    sanitizeTerminalDiagnostic(`Replay journey failed: expected assertion contained ${secret}`),
    sanitizeTerminalDiagnostic(`Fault execution failed: loader returned ${secret}`),
    formatCliError(new Error(`Could not load journey file /private/${secret}.ts: ${secret}`)),
  ].join('\n');

  assert.equal(output.includes(secret), false);
  assert.match(output, /Replay journey failed/);
  assert.match(output, /Fault execution failed/);
  assert.match(output, /Could not load the journey module/);
});
