import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { recordBaseline, serializeBaseline } from './baseline';
import { runFaultSweep, serializeSweep } from './sweep';
import type { BaselineResult, SweepResult } from './types';

export interface CheckResult {
  baseline: BaselineResult;
  sweep: SweepResult;
  baselinePath: string;
  outputPath: string;
}

export async function runCheck(options: {
  journeyPath: string;
  baseUrl: string;
  recordingPath: string;
  baselinePath: string;
  outputPath: string;
  screenshotPath?: string;
}): Promise<CheckResult> {
  const baseline = await recordBaseline({
    journeyPath: options.journeyPath,
    baseUrl: options.baseUrl,
    recordingPath: options.recordingPath,
  });
  const baselinePath = await writeArtifact(options.baselinePath, serializeBaseline(baseline));

  const sweep = await runFaultSweep({
    journeyPath: options.journeyPath,
    baseUrl: options.baseUrl,
    recordingPath: baseline.recordingPath ?? options.recordingPath,
    baseline,
    screenshotPath: options.screenshotPath,
  });
  const outputPath = await writeArtifact(options.outputPath, serializeSweep(sweep));

  return { baseline, sweep, baselinePath, outputPath };
}

async function writeArtifact(filePath: string, content: string): Promise<string> {
  const absolutePath = resolve(filePath);
  await mkdir(dirname(absolutePath), { recursive: true });
  await writeFile(absolutePath, content, 'utf8');
  return absolutePath;
}
