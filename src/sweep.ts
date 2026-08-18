import { basename, dirname, extname, join } from 'node:path';
import {
  classifyFaultObservation,
  classifyNewUncaughtPageException,
  classifyPersistentLoadingAfterFailure,
  classifyRawTechnicalError,
} from './oracle';
import { createAbortScenarios, createHttp500Scenarios } from './faults';
import { runFaultScenario, verifyReplay } from './replay';
import type {
  BaselineResult,
  FaultScenario,
  FaultKind,
  Finding,
  ScenarioResult,
  ScenarioStatus,
  SweepResult,
  SweepSummary,
} from './types';

export interface MatrixCell {
  dependencyId: string;
  fault: FaultScenario['fault'];
  scenarioStatus: ScenarioStatus;
  findings: Finding[];
}

export interface MatrixRow {
  dependencyId: string;
  cells: MatrixCell[];
}

export interface Matrix {
  faults: FaultKind[];
  rows: MatrixRow[];
}

export async function runFaultSweep(options: {
  journeyPath: string;
  baseUrl: string;
  recordingPath: string;
  baseline: BaselineResult;
  screenshotPath?: string;
}): Promise<SweepResult> {
  const replayVerification = await verifyReplay(options);
  const scenarios = [
    ...createHttp500Scenarios(options.baseline.dependencies),
    ...createAbortScenarios(options.baseline.dependencies),
  ];
  const scenarioResults: ScenarioResult[] = [];

  for (const [index, scenario] of scenarios.entries()) {
    const observation = await runFaultScenario({
      ...options,
      scenario,
      replayVerification,
      screenshotPath: options.screenshotPath
        ? scenarioScreenshotPath(
          options.screenshotPath,
          scenario.fault,
          scenario.method,
          scenario.pattern,
          index,
        )
        : undefined,
    });
    const findings = observation.status === 'verified'
      ? [
        classifyFaultObservation(observation),
        classifyRawTechnicalError(observation),
        classifyNewUncaughtPageException(observation),
        classifyPersistentLoadingAfterFailure(observation),
      ].filter((finding): finding is Finding => finding !== undefined)
      : [];

    scenarioResults.push({
      scenario,
      observation,
      findings,
    });
  }

  return {
    journey: options.baseline.journey,
    journeyPath: replayVerification.journeyPath,
    baseUrl: options.baseUrl,
    faults: ['http-500', 'abort'],
    replayVerification,
    summary: summarize(scenarioResults),
    scenarios: scenarioResults,
  };
}

export function serializeSweep(result: SweepResult): string {
  return `${JSON.stringify(result, null, 2)}\n`;
}

export function buildMatrix(result: SweepResult): Matrix {
  const faults = [...new Set(result.scenarios.map(({ scenario }) => scenario.fault))];
  const rows = new Map<string, MatrixRow>();

  for (const { scenario, observation, findings } of result.scenarios) {
    const row = rows.get(scenario.dependency) ?? {
      dependencyId: scenario.dependency,
      cells: [],
    };
    row.cells.push({
      dependencyId: scenario.dependency,
      fault: scenario.fault,
      scenarioStatus: observation.status,
      findings,
    });
    rows.set(scenario.dependency, row);
  }

  return { faults, rows: [...rows.values()] };
}

export function summarizeCell(cell: MatrixCell): string {
  if (cell.scenarioStatus === 'invalid') {
    return 'INVALID';
  }

  if (cell.scenarioStatus === 'replay-mismatch') {
    return 'REPLAY MISMATCH';
  }

  if (cell.findings.length === 0) {
    return 'NO FINDING';
  }

  const finding = cell.findings.find((candidate) => (
    candidate.verdict === 'broken' && candidate.confidence === 'high'
  )) ?? cell.findings.find((candidate) => candidate.verdict === 'broken') ?? cell.findings[0];

  return `${finding.verdict.toUpperCase()} / ${finding.confidence.toUpperCase()}`;
}

function summarize(scenarios: ScenarioResult[]): SweepSummary {
  const findings = scenarios.flatMap((scenario) => scenario.findings);

  return {
    scenarios: scenarios.length,
    verified: scenarios.filter((scenario) => scenario.observation.status === 'verified').length,
    invalid: scenarios.filter((scenario) => scenario.observation.status === 'invalid').length,
    replayMismatch: scenarios.filter((scenario) => scenario.observation.status === 'replay-mismatch').length,
    findings: findings.length,
    highConfidenceBroken: findings.filter((finding) => (
      finding.verdict === 'broken' && finding.confidence === 'high'
    )).length,
  };
}

function scenarioScreenshotPath(
  basePath: string,
  fault: FaultKind,
  method: string,
  pattern: string,
  index: number,
): string {
  const extension = extname(basePath) || '.png';
  const stem = basename(basePath, extname(basePath));
  const slug = `${fault}-${method}-${pattern}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  return join(dirname(basePath), `${stem}-${index + 1}-${slug}${extension}`);
}
