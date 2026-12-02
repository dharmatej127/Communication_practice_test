export type AIProvider = 'gemini' | 'openai';

export type RoundType =
  | 'sentence_reading'
  | 'sentence_repeating'
  | 'jam'
  | 'verbal_ability'
  | 'storytelling';

export type VerbalCategory =
  | 'Subject–Verb Agreement'
  | 'Tenses'
  | 'Articles'
  | 'Prepositions'
  | 'Voice'
  | 'Grammar Correction';

export interface VerbalQuestion {
  id: string;
  category: VerbalCategory;
  format: 'mcq' | 'fill_blank';
  question: string;
  options?: [string, string, string, string];
  correctIndex?: number;
  correctAnswers?: string[];
  explanation: string;
}

export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export type RecordingState =
  | 'ready'
  | 'recording'
  | 'processing'
  | 'transcription_ready'
  | 'submitted';

export interface Student {
  id: string;
  name: string;
  initials: string;
  createdAt: string;
  lastActiveAt: string;
}

export interface ComprehensionMCQ {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface Question {
  id: string;
  category: RoundType;
  text: string;
  difficulty: DifficultyLevel;
  createdAt: string;
  assessmentId: string;
  usageStatus: 'active' | 'used' | 'archived';
  mcqs?: ComprehensionMCQ[];
}

export interface AssessmentConfig {
  sentenceReadingCount: number;
  sentenceRepeatingCount: number;
  jamCount: number;
  storyCount: number;
  mcqCount: number;
  jamDurationSeconds: number;
  storyMaxReplays: number;
}

export interface Assessment {
  id: string;
  number: number;
  title: string;
  publishedAt: string;
  expiresAt: string;
  durationMinutes: number;
  isPublished: boolean;
  version: number;
  config: AssessmentConfig;
  rounds: {
    sentenceReading: Question[];
    sentenceRepeating: Question[];
    jam: Question[];
    verbalAbility?: VerbalQuestion[];
    storytelling: Question;
    stories?: Question[];
  };
}

export type AssessmentDisplayStatus =
  | 'New'
  | 'Available'
  | 'In Progress'
  | 'Completed'
  | 'Expired';

export interface WordDiffResult {
  missed: string[];
  extra: string[];
  matchedCount: number;
  totalExpected: number;
  matchPercentage: number;
}

export interface EvaluationResult {
  score: number;
  accuracy: number;
  fluency: number;
  grammar: number;
  vocabulary: number;
  relevance: number;
  strengths: string[];
  improvements: string[];
  corrected_transcription: string;
  feedback: string;
  wordDiff?: WordDiffResult;
  grammarCorrections?: string[];
  vocabularySuggestions?: string[];
  sampleAnswer?: string;
  status: 'evaluated' | 'pending' | 'failed';
  providerUsed?: AIProvider | 'deterministic';
}

export interface QuestionResponse {
  studentId: string;
  assessmentId: string;
  questionId: string;
  round: RoundType;
  transcription: string;
  audioBlobId?: string;
  audioDurationSec?: number;
  mcqAnswers?: Record<string, number>;
  evaluation: EvaluationResult;
  score: number;
  submittedAt: string;
}

export interface AssessmentProgress {
  studentId: string;
  assessmentId: string;
  currentRound: RoundType;
  currentQuestionIndex: number;
  completedRounds: RoundType[];
  completedQuestionIds: string[];
  remainingSeconds: number;
  verbalRemainingSeconds?: number;
  verbalAnswers?: Record<string, number | string>;
  status: 'not_started' | 'in_progress' | 'completed';
  startedAt: string;
  completedAt?: string;
  responses: Record<string, QuestionResponse>;
}

export interface AssessmentAttempt {
  id: string;
  studentId: string;
  assessmentId: string;
  assessmentTitle: string;
  completedAt: string;
  roundScores: {
    sentenceReading: number;
    sentenceRepeating: number;
    jam: number;
    verbalAbility?: number;
    storytelling: number;
  };
  overallScore: number;
  responses: Record<string, QuestionResponse>;
}

export interface AdminSettings {
  aiProvider: AIProvider;
  publishPerDay: 1 | 2;
  defaultDurationMinutes: number;
  defaultExpiryDays: number;
  sentenceReadingCount: number;
  sentenceRepeatingCount: number;
  jamCount: number;
  jamDurationSeconds: number;
  storyMaxReplays: number;
  allowQuestionReuse: boolean;
  difficulty: 'mixed' | DifficultyLevel;
}

export interface QuestionBankEntry {
  id: string;
  category: RoundType;
  text: string;
  normalizedText: string;
  difficulty: DifficultyLevel;
  createdAt: string;
  assessmentId: string;
  usageStatus: 'active' | 'used' | 'archived';
}
