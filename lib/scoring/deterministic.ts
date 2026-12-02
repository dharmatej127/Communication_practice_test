import {
  AssessmentProgress,
  ComprehensionMCQ,
  EvaluationResult,
  VerbalCategory,
  VerbalQuestion,
  WordDiffResult,
} from '@/types';
import { normalizeText } from '@/lib/question-deduplication/dedup';

const NUMBER_WORDS: Record<string, string> = {
  zero: '0',
  one: '1',
  two: '2',
  three: '3',
  four: '4',
  five: '5',
  six: '6',
  seven: '7',
  eight: '8',
  nine: '9',
  ten: '10',
  eleven: '11',
  twelve: '12',
  thirteen: '13',
  fourteen: '14',
  fifteen: '15',
  sixteen: '16',
  seventeen: '17',
  eighteen: '18',
  nineteen: '19',
  twenty: '20',
  thirty: '30',
  forty: '40',
  fifty: '50',
  sixty: '60',
  seventy: '70',
  eighty: '80',
  ninety: '90',
  hundred: '100',
};

function canonicalizeWords(text: string): string[] {
  const raw = normalizeText(text).split(' ').filter(Boolean);
  const out: string[] = [];
  for (let i = 0; i < raw.length; i++) {
    const w = raw[i];
    // Combine compound number words like "twenty four" -> "24"
    if (
      (w === 'twenty' ||
        w === 'thirty' ||
        w === 'forty' ||
        w === 'fifty' ||
        w === 'sixty' ||
        w === 'seventy' ||
        w === 'eighty' ||
        w === 'ninety') &&
      i + 1 < raw.length &&
      NUMBER_WORDS[raw[i + 1]] &&
      Number(NUMBER_WORDS[raw[i + 1]]) < 10
    ) {
      out.push(String(Number(NUMBER_WORDS[w]) + Number(NUMBER_WORDS[raw[i + 1]])));
      i++;
      continue;
    }
    out.push(NUMBER_WORDS[w] ?? w);
  }
  return out;
}

/**
 * Computes word-level alignment (LCS) between expected sentence and spoken transcription.
 */
export function computeWordDiff(
  expected: string,
  spoken: string
): WordDiffResult {
  const expectedWords = canonicalizeWords(expected);
  const spokenWords = canonicalizeWords(spoken);

  if (expectedWords.length === 0) {
    return {
      missed: [],
      extra: spokenWords,
      matchedCount: 0,
      totalExpected: 0,
      matchPercentage: 0,
    };
  }

  if (spokenWords.length === 0) {
    return {
      missed: expectedWords,
      extra: [],
      matchedCount: 0,
      totalExpected: expectedWords.length,
      matchPercentage: 0,
    };
  }

  const m = expectedWords.length;
  const n = spokenWords.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array(n + 1).fill(0)
  );

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (expectedWords[i - 1] === spokenWords[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  // Backtrack to find matched indices
  const matchedExpected = new Set<number>();
  const matchedSpoken = new Set<number>();
  let i = m;
  let j = n;
  while (i > 0 && j > 0) {
    if (expectedWords[i - 1] === spokenWords[j - 1]) {
      matchedExpected.add(i - 1);
      matchedSpoken.add(j - 1);
      i--;
      j--;
    } else if (dp[i - 1][j] >= dp[i][j - 1]) {
      i--;
    } else {
      j--;
    }
  }

  const missed = expectedWords.filter((_, idx) => !matchedExpected.has(idx));
  const extra = spokenWords.filter((_, idx) => !matchedSpoken.has(idx));
  const matchedCount = matchedExpected.size;

  // Penalize extra words slightly so rambling doesn't get 100%
  const rawPct = (matchedCount / m) * 100;
  const extraPenalty = Math.min(25, extra.length * 4);
  const matchPercentage = Math.max(
    0,
    Math.min(100, Math.round(rawPct - (matchedCount > 0 ? extraPenalty : 0)))
  );

  return {
    missed,
    extra,
    matchedCount,
    totalExpected: m,
    matchPercentage,
  };
}

export function buildDeterministicSentenceEvaluation(
  expected: string,
  transcription: string
): EvaluationResult {
  const diff = computeWordDiff(expected, transcription);
  const hasSpeech = normalizeText(transcription).length > 0;

  if (!hasSpeech) {
    return {
      score: 0,
      accuracy: 0,
      fluency: 0,
      grammar: 0,
      vocabulary: 0,
      relevance: 0,
      strengths: [],
      improvements: [
        'No speech was detected in the recording. Speak clearly into your microphone and try again.',
      ],
      corrected_transcription: expected,
      feedback: 'No audible speech was transcribed from your recording.',
      wordDiff: diff,
      status: 'evaluated',
      providerUsed: 'deterministic',
    };
  }

  const score = diff.matchPercentage;
  const strengths: string[] = [];
  const improvements: string[] = [];

  if (score >= 90) {
    strengths.push('High word-for-word accuracy matching the prompt.');
    strengths.push('Clear articulation recognized cleanly by speech-to-text.');
  } else if (score >= 70) {
    strengths.push('Good overall sentence structure and key words captured.');
  }

  if (diff.missed.length > 0) {
    improvements.push(
      `Missed or mispronounced words: ${diff.missed.slice(0, 6).join(', ')}.`
    );
  }
  if (diff.extra.length > 0) {
    improvements.push(
      `Extra or substituted words detected: ${diff.extra.slice(0, 5).join(', ')}.`
    );
  }
  if (improvements.length === 0) {
    improvements.push('Maintain a steady, natural pace for optimal clarity.');
  }

  return {
    score,
    accuracy: score,
    fluency: Math.min(100, Math.max(score - 2, 0)),
    grammar: score,
    vocabulary: score,
    relevance: score,
    strengths,
    improvements,
    corrected_transcription: expected,
    feedback:
      score >= 90
        ? 'Excellent reading accuracy and clarity.'
        : score >= 70
          ? 'Good attempt. Review the missed words to reach 100% accuracy.'
          : 'Needs practice. Focus on pronouncing each word clearly without skipping.',
    wordDiff: diff,
    status: 'evaluated',
    providerUsed: 'deterministic',
  };
}

export function scoreComprehensionMCQs(
  mcqs: ComprehensionMCQ[],
  answers: Record<string, number>
): {
  score: number;
  correctCount: number;
  totalCount: number;
  details: Array<{
    mcqId: string;
    question: string;
    selectedIndex: number;
    correctIndex: number;
    isCorrect: boolean;
    explanation: string;
  }>;
} {
  let correctCount = 0;
  const details = mcqs.map((mcq) => {
    const selectedIndex = answers[mcq.id] ?? -1;
    const isCorrect = selectedIndex === mcq.correctIndex;
    if (isCorrect) correctCount++;
    return {
      mcqId: mcq.id,
      question: mcq.question,
      selectedIndex,
      correctIndex: mcq.correctIndex,
      isCorrect,
      explanation: mcq.explanation,
    };
  });

  const totalCount = mcqs.length;
  const score = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;

  return { score, correctCount, totalCount, details };
}

export function scoreVerbalAbility(
  questions: VerbalQuestion[],
  answers: Record<string, number | string>
): {
  obtainedMarks: number;
  totalQuestions: number;
  percentage: number;
  correctCount: number;
  incorrectCount: number;
  unattemptedCount: number;
  categoryBreakdown: Array<{
    category: VerbalCategory;
    correct: number;
    total: number;
    percentage: number;
  }>;
  details: Array<{
    questionId: string;
    category: VerbalCategory;
    question: string;
    studentAnswer: string;
    correctAnswer: string;
    status: 'correct' | 'incorrect' | 'unattempted';
    explanation: string;
  }>;
} {
  let correctCount = 0;
  let incorrectCount = 0;
  let unattemptedCount = 0;

  const catMap = new Map<VerbalCategory, { correct: number; total: number }>();

  const details = questions.map((q) => {
    const entry = catMap.get(q.category) ?? { correct: 0, total: 0 };
    entry.total += 1;
    catMap.set(q.category, entry);

    const raw = answers[q.id];
    const isUnattempted =
      raw === undefined ||
      raw === null ||
      (typeof raw === 'string' && raw.trim() === '');

    if (q.format === 'mcq') {
      const correctIdx = q.correctIndex ?? 0;
      const correctAnswer = q.options?.[correctIdx] ?? '';
      if (isUnattempted) {
        unattemptedCount += 1;
        return {
          questionId: q.id,
          category: q.category,
          question: q.question,
          studentAnswer: 'Unattempted',
          correctAnswer,
          status: 'unattempted' as const,
          explanation: q.explanation,
        };
      }
      const chosenIdx = Number(raw);
      const studentAnswer = q.options?.[chosenIdx] ?? 'Unattempted';
      if (chosenIdx === correctIdx) {
        correctCount += 1;
        entry.correct += 1;
        return {
          questionId: q.id,
          category: q.category,
          question: q.question,
          studentAnswer,
          correctAnswer,
          status: 'correct' as const,
          explanation: q.explanation,
        };
      }
      incorrectCount += 1;
      return {
        questionId: q.id,
        category: q.category,
        question: q.question,
        studentAnswer,
        correctAnswer,
        status: 'incorrect' as const,
        explanation: q.explanation,
      };
    } else {
      // Tenses fill-in-the-blank
      const accepted = (q.correctAnswers ?? []).map((a) =>
        a.toLowerCase().replace(/\s+/g, ' ').trim()
      );
      const correctAnswer = q.correctAnswers?.[0] ?? '';
      if (isUnattempted) {
        unattemptedCount += 1;
        return {
          questionId: q.id,
          category: q.category,
          question: q.question,
          studentAnswer: 'Unattempted',
          correctAnswer,
          status: 'unattempted' as const,
          explanation: q.explanation,
        };
      }
      const typed = String(raw).replace(/\s+/g, ' ').trim();
      if (accepted.includes(typed.toLowerCase())) {
        correctCount += 1;
        entry.correct += 1;
        return {
          questionId: q.id,
          category: q.category,
          question: q.question,
          studentAnswer: typed,
          correctAnswer,
          status: 'correct' as const,
          explanation: q.explanation,
        };
      }
      incorrectCount += 1;
      return {
        questionId: q.id,
        category: q.category,
        question: q.question,
        studentAnswer: typed,
        correctAnswer,
        status: 'incorrect' as const,
        explanation: q.explanation,
      };
    }
  });

  const totalQuestions = questions.length || 34;
  const percentage = Math.round((correctCount / totalQuestions) * 100);
  const categoryBreakdown = Array.from(catMap.entries()).map(
    ([category, stats]) => ({
      category,
      correct: stats.correct,
      total: stats.total,
      percentage:
        stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0,
    })
  );

  return {
    obtainedMarks: correctCount,
    totalQuestions,
    percentage,
    correctCount,
    incorrectCount,
    unattemptedCount,
    categoryBreakdown,
    details,
  };
}

export function computeRoundScores(progress: AssessmentProgress): {
  sentenceReading: number;
  sentenceRepeating: number;
  jam: number;
  verbalAbility: number;
  storytelling: number;
  overallScore: number;
} {
  const responses = Object.values(progress.responses);

  const avgForRound = (round: string) => {
    const items = responses.filter((r) => r.round === round);
    if (items.length === 0) return 0;
    const sum = items.reduce((acc, item) => acc + (item.score || 0), 0);
    return Math.round(sum / items.length);
  };

  const sentenceReading = avgForRound('sentence_reading');
  const sentenceRepeating = avgForRound('sentence_repeating');
  const jam = avgForRound('jam');
  const verbalAbility = avgForRound('verbal_ability');
  const storytelling = avgForRound('storytelling');

  const overallScore = Number(
    (
      (sentenceReading +
        sentenceRepeating +
        jam +
        verbalAbility +
        storytelling) /
      5
    ).toFixed(2)
  );

  return {
    sentenceReading,
    sentenceRepeating,
    jam,
    verbalAbility,
    storytelling,
    overallScore,
  };
}
