import type { Page } from 'playwright';

export type Journey = (page: Page) => Promise<void>;

export interface ObservedRequest {
  method: string;
  url: string;
  host: string;
  status: number | null;
  resourceType: string;
  failure?: string;
}

export interface CapturedRequest extends ObservedRequest {
  normalizedPath: string;
  firstParty: boolean;
}

export interface Dependency {
  id: string;
  method: string;
  url: string;
  host: string;
  status: number | null;
  normalizedPath: string;
  firstParty: boolean;
  observedCount: number;
  observedUrls: string[];
  statuses: number[];
}

export type LoadingSignalSource = 'aria-busy' | 'progressbar' | 'status';

export interface LoadingSignal {
  source: LoadingSignalSource;
  text: string;
}

export interface LoadingState {
  initial: LoadingSignal[];
  persistent: LoadingSignal[];
  observationWindowMs: number;
}

export interface JourneyFingerprint {
  finalUrl: string;
  dependencyCount: number;
  dependencyKeys: string[];
  pageErrors: string[];
  consoleErrors: string[];
  meaningfulVisibleText: string[];
  loadingState: LoadingState;
}

export interface JourneyRun {
  requests: ObservedRequest[];
  fingerprint: JourneyFingerprint;
  journeyError?: string;
  injectedRequestCount: number;
  screenshotPath?: string;
  artifactDiagnostics?: string[];
}

export interface BaselineResult {
  journey: string;
  journeyPath: string;
  baseUrl: string;
  mode: 'live';
  recordingPath?: string;
  requests: CapturedRequest[];
  dependencies: Dependency[];
  fingerprint: JourneyFingerprint;
}

export interface ReplayResult {
  journey: string;
  journeyPath: string;
  baseUrl: string;
  mode: 'replay';
  recordingPath: string;
  status: 'verified' | 'mismatch';
  requests: CapturedRequest[];
  dependencies: Dependency[];
  expectedFingerprint: JourneyFingerprint;
  replayFingerprint: JourneyFingerprint;
  reasons: string[];
  unmatchedRequests: string[];
}

export type FaultKind = 'http-500' | 'abort';

export interface FaultScenario {
  method: string;
  pattern: string;
  dependency: string;
  fault: FaultKind;
}

export type Verdict =
  | 'healthy'
  | 'handled'
  | 'broken'
  | 'review';

export type Confidence =
  | 'high'
  | 'medium'
  | 'low';

export interface Finding {
  verdict: Verdict;
  confidence: Confidence;
  rule: string;
  summary: string;
  evidence: string[];
}

export type ScenarioStatus =
  | 'verified'
  | 'replay-mismatch'
  | 'invalid';

export interface FaultObservation {
  journey: string;
  journeyPath: string;
  baseUrl: string;
  mode: 'fault';
  recordingPath: string;
  status: ScenarioStatus;
  scenario: {
    method: string;
    dependency: string;
    fault: FaultScenario['fault'];
  };
  replayVerification: ReplayResult;
  injection: {
    matched: boolean;
    count: number;
    status: number | null;
    failure?: string;
  };
  network: {
    dependencies: number;
    replayed: number;
    mutated: number;
    liveBackendRequests: number;
    unmatchedRequests: number;
  };
  baselineFingerprint: JourneyFingerprint;
  faultFingerprint?: JourneyFingerprint;
  requests: CapturedRequest[];
  journeyError?: string;
  reasons: string[];
  screenshotPath?: string;
  artifactDiagnostics?: string[];
}

export interface ScenarioResult {
  scenario: FaultScenario;
  observation: FaultObservation;
  findings: Finding[];
}

export interface SweepSummary {
  scenarios: number;
  verified: number;
  invalid: number;
  replayMismatch: number;
  findings: number;
  highConfidenceBroken: number;
}

export interface SweepResult {
  journey: string;
  journeyPath: string;
  baseUrl: string;
  faults: FaultKind[];
  replayVerification: ReplayResult;
  summary: SweepSummary;
  scenarios: ScenarioResult[];
}
