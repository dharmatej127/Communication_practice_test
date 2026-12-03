import {
  Assessment,
  AssessmentConfig,
  Question,
  QuestionBankEntry,
} from '@/types';
import {
  SEED_JAM_TOPICS,
  SEED_READING_SENTENCES,
  SEED_REPEATING_SENTENCES,
} from '@/lib/question-generator/seed-sentences';
import { SEED_STORIES } from '@/lib/question-generator/seed-stories';
import { createVerbalQuestionsForAssessment } from '@/lib/question-generator/seed-verbal';
import { normalizeText } from '@/lib/question-deduplication/dedup';

export const DEFAULT_ASSESSMENT_CONFIG: AssessmentConfig = {
  sentenceReadingCount: 15,
  sentenceRepeatingCount: 10,
  jamCount: 3,
  storyCount: 5,
  mcqCount: 3,
  jamDurationSeconds: 60,
  storyMaxReplays: 0,
};

export function createSeededAssessments(): {
  assessments: Assessment[];
  questionBank: QuestionBankEntry[];
} {
  const assessments: Assessment[] = [];
  const questionBank: QuestionBankEntry[] = [];
  const baseDate = new Date();
  baseDate.setHours(9, 0, 0, 0);

  for (let i = 0; i < 30; i++) {
    const num = i + 1;
    const padded = String(num).padStart(2, '0');
    const assessmentId = `cts-mock-${padded}`;
    const title = `CTS Communication Mock Assessment-${padded}`;

    // Stagger published dates across the last 29 days up to today
    const pubDate = new Date(baseDate);
    pubDate.setDate(baseDate.getDate() - (29 - i));
    const expDate = new Date(pubDate);
    expDate.setDate(pubDate.getDate() + 30);

    const createdAt = pubDate.toISOString();

    const readingSlice = SEED_READING_SENTENCES.slice(i * 15, i * 15 + 15);
    const repeatingSlice = SEED_REPEATING_SENTENCES.slice(i * 10, i * 10 + 10);
    const jamSlice = SEED_JAM_TOPICS.slice(i * 3, i * 3 + 3);

    const sentenceReading: Question[] = readingSlice.map((text, idx) => {
      const id = `${assessmentId}-sr-${idx + 1}`;
      questionBank.push({
        id,
        category: 'sentence_reading',
        text,
        normalizedText: normalizeText(text),
        difficulty: idx < 5 ? 'easy' : idx < 11 ? 'medium' : 'hard',
        createdAt,
        assessmentId,
        usageStatus: 'used',
      });
      return {
        id,
        category: 'sentence_reading',
        text,
        difficulty: idx < 5 ? 'easy' : idx < 11 ? 'medium' : 'hard',
        createdAt,
        assessmentId,
        usageStatus: 'used',
      };
    });

    const sentenceRepeating: Question[] = repeatingSlice.map((text, idx) => {
      const id = `${assessmentId}-rep-${idx + 1}`;
      questionBank.push({
        id,
        category: 'sentence_repeating',
        text,
        normalizedText: normalizeText(text),
        difficulty: idx < 3 ? 'easy' : idx < 7 ? 'medium' : 'hard',
        createdAt,
        assessmentId,
        usageStatus: 'used',
      });
      return {
        id,
        category: 'sentence_repeating',
        text,
        difficulty: idx < 3 ? 'easy' : idx < 7 ? 'medium' : 'hard',
        createdAt,
        assessmentId,
        usageStatus: 'used',
      };
    });

    const jam: Question[] = jamSlice.map((text, idx) => {
      const id = `${assessmentId}-jam-${idx + 1}`;
      questionBank.push({
        id,
        category: 'jam',
        text,
        normalizedText: normalizeText(text),
        difficulty: 'medium',
        createdAt,
        assessmentId,
        usageStatus: 'used',
      });
      return {
        id,
        category: 'jam',
        text,
        difficulty: 'medium',
        createdAt,
        assessmentId,
        usageStatus: 'used',
      };
    });

    const stories: Question[] = Array.from({ length: 5 }, (_, sIdx) => {
      const storyItem = SEED_STORIES[(i * 5 + sIdx) % SEED_STORIES.length];
      const storyId = `${assessmentId}-story-${sIdx + 1}`;
      questionBank.push({
        id: storyId,
        category: 'storytelling',
        text: storyItem.text,
        normalizedText: normalizeText(storyItem.text),
        difficulty: 'medium',
        createdAt,
        assessmentId,
        usageStatus: 'used',
      });

      return {
        id: storyId,
        category: 'storytelling',
        text: storyItem.text,
        difficulty: 'medium',
        createdAt,
        assessmentId,
        usageStatus: 'used',
        mcqs: storyItem.mcqs.map((m, idx) => ({
          id: `${storyId}-mcq-${idx + 1}`,
          question: m.question,
          options: m.options,
          correctIndex: m.correctIndex,
          explanation: m.explanation,
        })),
      };
    });

    assessments.push({
      id: assessmentId,
      number: num,
      title,
      publishedAt: pubDate.toISOString(),
      expiresAt: expDate.toISOString(),
      durationMinutes: 60,
      isPublished: false,
      version: 1,
      config: { ...DEFAULT_ASSESSMENT_CONFIG },
      rounds: {
        sentenceReading,
        sentenceRepeating,
        jam,
        verbalAbility: createVerbalQuestionsForAssessment(assessmentId, num),
        storytelling: stories[0],
        stories,
      },
    });
  }

  return { assessments, questionBank };
}
