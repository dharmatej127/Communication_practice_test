'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  XCircle,
} from 'lucide-react';
import { scoreVerbalAbility } from '@/lib/scoring/deterministic';
import { EvaluationResult, QuestionResponse, VerbalQuestion } from '@/types';

interface Round4VerbalAbilityProps {
  questions: VerbalQuestion[];
  currentIndex: number;
  savedAnswers: Record<string, number | string>;
  initialRemainingSeconds: number;
  existingResponse?: QuestionResponse;
  onSaveAnswer: (
    questionId: string,
    answer: number | string,
    nextIndex: number
  ) => void;
  onNavigateIndex: (index: number) => void;
  onTimerTick: (remainingSeconds: number) => void;
  onSubmitVerbal: (payload: {
    answers: Record<string, number | string>;
    evaluation: EvaluationResult;
    score: number;
  }) => Promise<void>;
  onProceedToSection5: () => void;
}

export default function Round4VerbalAbility({
  questions,
  currentIndex,
  savedAnswers,
  initialRemainingSeconds,
  existingResponse,
  onSaveAnswer,
  onNavigateIndex,
  onTimerTick,
  onSubmitVerbal,
  onProceedToSection5,
}: Round4VerbalAbilityProps) {
  const [answers, setAnswers] =
    useState<Record<string, number | string>>(savedAnswers);
  const [remainingSec, setRemainingSec] = useState(initialRemainingSeconds);
  const [draftMcq, setDraftMcq] = useState<number | undefined>(() => {
    const q = questions[currentIndex];
    if (!q || q.format !== 'mcq') return undefined;
    const val = savedAnswers[q.id];
    return typeof val === 'number' ? val : undefined;
  });
  const [draftText, setDraftText] = useState<string>(() => {
    const q = questions[currentIndex];
    if (!q || q.format !== 'fill_blank') return '';
    const val = savedAnswers[q.id];
    return typeof val === 'string' ? val : '';
  });

  const autoSubmittedRef = useRef(false);
  const currentQ = questions[currentIndex];

  // Sync local draft when switching question index
  useEffect(() => {
    if (!currentQ) return;
    const val = answers[currentQ.id];
    if (currentQ.format === 'mcq') {
      setDraftMcq(typeof val === 'number' ? val : undefined);
      setDraftText('');
    } else {
      setDraftText(typeof val === 'string' ? val : '');
      setDraftMcq(undefined);
    }
  }, [currentIndex, currentQ, answers]);

  const handleFinalSubmit = useCallback(
    async (finalAnswers: Record<string, number | string>) => {
      const scored = scoreVerbalAbility(questions, finalAnswers);
      const evaluation: EvaluationResult = {
        score: scored.percentage,
        accuracy: scored.percentage,
        fluency: scored.percentage,
        grammar: scored.percentage,
        vocabulary: scored.percentage,
        relevance: scored.percentage,
        strengths: [
          `Scored ${scored.obtainedMarks}/${scored.totalQuestions} (${scored.percentage}%) in Verbal Ability.`,
        ],
        improvements: scored.categoryBreakdown
          .filter((c) => c.percentage < 70)
          .map(
            (c) =>
              `Practice ${c.category} (${c.correct}/${c.total} correct).`
          ),
        corrected_transcription: '',
        feedback: `Verbal Ability: ${scored.correctCount} correct, ${scored.incorrectCount} incorrect, ${scored.unattemptedCount} unattempted.`,
        status: 'evaluated',
        providerUsed: 'deterministic',
      };
      await onSubmitVerbal({
        answers: finalAnswers,
        evaluation,
        score: scored.percentage,
      });
    },
    [questions, onSubmitVerbal]
  );

  // 20-minute Section 4 countdown timer
  useEffect(() => {
    if (existingResponse) return;
    const timer = setInterval(() => {
      setRemainingSec((prev) => {
        const next = Math.max(0, prev - 1);
        onTimerTick(next);
        return next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [existingResponse, onTimerTick]);

  // Auto-submit when 20-minute timer expires
  useEffect(() => {
    if (existingResponse || remainingSec > 0 || autoSubmittedRef.current) {
      return;
    }
    autoSubmittedRef.current = true;
    const merged = { ...answers };
    if (currentQ) {
      if (currentQ.format === 'mcq' && draftMcq !== undefined) {
        merged[currentQ.id] = draftMcq;
      } else if (currentQ.format === 'fill_blank' && draftText.trim()) {
        merged[currentQ.id] = draftText.trim();
      }
    }
    handleFinalSubmit(merged);
  }, [
    remainingSec,
    existingResponse,
    answers,
    currentQ,
    draftMcq,
    draftText,
    handleFinalSubmit,
  ]);

  if (!currentQ) return null;

  const isAnswerReady =
    currentQ.format === 'mcq'
      ? draftMcq !== undefined
      : draftText.trim().length > 0;

  const handleSubmitCurrent = async () => {
    if (!isAnswerReady) return;
    const val = currentQ.format === 'mcq' ? (draftMcq as number) : draftText.trim();
    const updated = { ...answers, [currentQ.id]: val };
    setAnswers(updated);

    const isLast = currentIndex === questions.length - 1;
    const nextIdx = isLast ? currentIndex : currentIndex + 1;
    onSaveAnswer(currentQ.id, val, nextIdx);

    if (isLast) {
      await handleFinalSubmit(updated);
    } else {
      onNavigateIndex(nextIdx);
    }
  };

  const highestAnsweredIdx = (() => {
    let highest = -1;
    for (let i = 0; i < questions.length; i++) {
      const val = answers[questions[i].id];
      const hasVal =
        val !== undefined &&
        val !== null &&
        !(typeof val === 'string' && val.trim() === '');
      if (hasVal) highest = i;
    }
    return highest;
  })();

  const maxReachableIdx = Math.min(questions.length - 1, highestAnsweredIdx + 1);

  const answeredCount = questions.filter((q) => {
    const val = answers[q.id];
    return (
      val !== undefined &&
      val !== null &&
      !(typeof val === 'string' && val.trim() === '')
    );
  }).length;

  const sectionProgressPct = Math.round(
    (answeredCount / Math.max(1, questions.length)) * 100
  );

  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;
  const formattedTimer = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  if (existingResponse) {
    const review = scoreVerbalAbility(questions, answers);

    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Section 4 of 5: Verbal Ability
            </span>
            <h2 className="text-xl font-bold text-slate-900 mt-0.5">
              Verbal Ability Results
            </h2>
          </div>
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2 rounded-xl text-sm font-bold">
            Score: {review.obtainedMarks} / {review.totalQuestions} (
            {review.percentage}%)
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 text-center text-xs">
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3">
            <span className="text-emerald-700 font-semibold block">
              Correct
            </span>
            <span className="text-lg font-bold text-emerald-800">
              {review.correctCount}
            </span>
          </div>
          <div className="bg-red-50 border border-red-200 rounded-xl p-3">
            <span className="text-red-700 font-semibold block">Incorrect</span>
            <span className="text-lg font-bold text-red-800">
              {review.incorrectCount}
            </span>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
            <span className="text-slate-600 font-semibold block">
              Unattempted
            </span>
            <span className="text-lg font-bold text-slate-800">
              {review.unattemptedCount}
            </span>
          </div>
        </div>

        {/* Category-wise performance */}
        <div className="space-y-2">
          <h3 className="text-sm font-bold text-slate-900">
            Category-wise Performance
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            {review.categoryBreakdown.map((cat) => (
              <div
                key={cat.category}
                className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-between"
              >
                <span className="font-semibold text-slate-800">
                  {cat.category}
                </span>
                <span className="font-bold text-blue-700">
                  {cat.correct}/{cat.total} ({cat.percentage}%)
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Correct Answers & Explanations */}
        <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
          <h3 className="text-sm font-bold text-slate-900">
            Answers &amp; Explanations
          </h3>
          {review.details.map((d, idx) => (
            <div
              key={d.questionId}
              className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs space-y-1.5"
            >
              <div className="flex items-center justify-between font-bold">
                <span className="text-blue-700">
                  Q{idx + 1} • {d.category}
                </span>
                {d.status === 'correct' ? (
                  <span className="inline-flex items-center gap-1 text-emerald-700">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Correct
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-red-600">
                    <XCircle className="w-3.5 h-3.5" />{' '}
                    {d.status === 'unattempted' ? 'Unattempted' : 'Incorrect'}
                  </span>
                )}
              </div>
              <p className="text-slate-900 font-medium">{d.question}</p>
              <p className="text-slate-600">
                <strong>Your Answer:</strong> {d.studentAnswer} •{' '}
                <strong className="text-emerald-700">Correct Answer:</strong>{' '}
                {d.correctAnswer}
              </p>
              <p className="text-slate-600 bg-white p-2 rounded-lg border border-slate-200">
                <strong>Explanation:</strong> {d.explanation}
              </p>
            </div>
          ))}
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={onProceedToSection5}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm cursor-pointer"
          >
            Proceed to Section 5: Short Stories
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
            Section 4 of 5: Verbal Ability
          </span>
          <h2 className="text-xl font-bold text-slate-900 mt-0.5">
            Verbal Ability
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Choose the correct grammatical answer.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
            {currentQ.category}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border ${
              remainingSec <= 180
                ? 'bg-red-50 text-red-700 border-red-200'
                : 'bg-slate-100 text-slate-800 border-slate-200'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            {formattedTimer}
          </span>
        </div>
      </div>

      {/* Section 4 Progress */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
          <span>
            Question {currentIndex + 1} of {questions.length}
          </span>
          <span>{sectionProgressPct}% Completed</span>
        </div>
        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-600 transition-all duration-300"
            style={{ width: `${sectionProgressPct}%` }}
          />
        </div>
      </div>

      {/* Question Card */}
      <div className="bg-slate-50 rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
        <p className="text-base sm:text-lg font-semibold text-slate-900 leading-relaxed">
          Q{currentIndex + 1}. {currentQ.question}
        </p>

        {currentQ.format === 'mcq' && currentQ.options ? (
          <div className="grid grid-cols-1 gap-2.5">
            {currentQ.options.map((opt, idx) => {
              const letter = ['A', 'B', 'C', 'D'][idx];
              const isSelected = draftMcq === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setDraftMcq(idx)}
                  className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-blue-50 border-blue-500 text-blue-900 font-semibold'
                      : 'bg-white border-slate-200 hover:border-blue-400 text-slate-800'
                  }`}
                >
                  <strong className="mr-2">{letter}.</strong>
                  {opt}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="space-y-2">
            <label
              htmlFor={`tense-input-${currentQ.id}`}
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
            >
              Type the missing word or phrase
            </label>
            <input
              id={`tense-input-${currentQ.id}`}
              type="text"
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              placeholder="Type your tense answer here..."
              className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        )}
      </div>

      {/* Question Navigator (revisit answered questions, no skipping unanswered) */}
      <div className="space-y-2">
        <span className="text-xs font-semibold text-slate-500 block">
          Question Navigator (click any answered question to review):
        </span>
        <div className="flex flex-wrap gap-1.5">
          {questions.map((q, idx) => {
            const isAnswered =
              answers[q.id] !== undefined &&
              answers[q.id] !== null &&
              !(typeof answers[q.id] === 'string' && String(answers[q.id]).trim() === '');
            const isCurrent = idx === currentIndex;
            const canClick = idx <= maxReachableIdx;

            return (
              <button
                key={q.id}
                type="button"
                disabled={!canClick}
                onClick={() => onNavigateIndex(idx)}
                className={`w-8 h-8 rounded-lg text-xs font-bold transition-colors ${
                  isCurrent
                    ? 'bg-blue-600 text-white'
                    : isAnswered
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 cursor-pointer'
                      : canClick
                        ? 'bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer'
                        : 'bg-slate-50 text-slate-300 border border-slate-100 cursor-not-allowed'
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
        <button
          type="button"
          disabled={currentIndex === 0}
          onClick={() => onNavigateIndex(Math.max(0, currentIndex - 1))}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-xs sm:text-sm font-semibold text-slate-700 cursor-pointer disabled:cursor-not-allowed"
        >
          <ArrowLeft className="w-4 h-4" />
          Previous
        </button>

        <button
          type="button"
          disabled={!isAnswerReady}
          onClick={handleSubmitCurrent}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs sm:text-sm font-semibold cursor-pointer disabled:cursor-not-allowed transition-colors"
        >
          {currentIndex === questions.length - 1
            ? 'Submit Verbal Ability'
            : 'Submit Answer'}
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
