export interface GroundingSource {
  title?: string;
  uri: string;
}

export type PlagiarismType = 'exact' | 'paraphrased';

export interface ScoreBreakdown {
  exactMatch: number;
  paraphrased: number;
  original: number;
}

export interface FlaggedSegment {
  text: string;
  type: PlagiarismType;
  explanation: string;
}

export interface AnalysisResult {
  originalityScore: number;
  scoreBreakdown: ScoreBreakdown;
  summary: string;
  flaggedSegments: FlaggedSegment[];
  sources: GroundingSource[];
}

export enum AnalysisStatus {
  IDLE = 'IDLE',
  ANALYZING = 'ANALYZING',
  COMPLETE = 'COMPLETE',
  ERROR = 'ERROR',
}