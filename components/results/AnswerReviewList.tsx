'use client';

import React from 'react';
import { Assessment, QuestionResponse } from '@/types';

interface AnswerReviewListProps {
  responses: QuestionResponse[];
  assessment: Assessment | null;
}

export default function AnswerReviewList({
  responses,
  assessment,
}: AnswerReviewListProps) {
  const getPromptText = (questionId: string, round: string): string => {
    if (!assessment) return '';
    if (round === 'sentence_reading') {
      return (
        assessment.rounds.sentenceReading.find((q) => q.id === questionId)
          ?.text || ''
      );
    }
    if (round === 'sentence_repeating') {
      return (
        assessment.rounds.sentenceRepeating.find((q) => q.id === questionId)
          ?.text || ''
      );
    }
    if (round === 'jam') {
      return (
        assessment.rounds.jam.find((q) => q.id === questionId)?.text || ''
      );
    }
    if (round === 'storytelling') {
      const stories = assessment.rounds.stories ?? [
        assessment.rounds.storytelling,
      ];
      return stories.find((s) => s.id === questionId)?.text || '';
    }
    return '';
  };

  return (
    <div className="space-y-3">
      {responses.map((r, idx) => {
        const promptText = getPromptText(r.questionId, r.round);
        const storyObj =
          r.round === 'storytelling'
            ? (
                assessment?.rounds.stories ??
                (assessment?.rounds.storytelling
                  ? [assessment.rounds.storytelling]
                  : [])
              ).find((s) => s.id === r.questionId)
            : undefined;

        return (
          <div
            key={r.questionId}
            className="bg-slate-50 rounded-xl border border-slate-200 p-4 text-xs space-y-2"
          >
            <div className="flex items-center justify-between font-bold text-slate-800">
              <span className="uppercase text-blue-700">
                #{idx + 1} • {r.round.replace('_', ' ')}
              </span>
              <span className="text-sm font-bold text-slate-900">
                Score: {r.score}/100
              </span>
            </div>

            {promptText && (
              <div>
                <span className="font-semibold text-slate-500 uppercase block mb-0.5">
                  Main Question / Prompt
                </span>
                <p className="text-slate-900 font-medium">{promptText}</p>
              </div>
            )}

            {r.round === 'verbal_ability' ? null : r.round !== 'storytelling' ? (
              <div className="bg-white p-3 rounded-lg border border-slate-200">
                <span className="font-semibold text-slate-500 uppercase block mb-0.5">
                  Student Answer (Transcription)
                </span>
                <p className="text-slate-900">
                  {r.transcription || (
                    <span className="italic text-slate-400">
                      No speech detected
                    </span>
                  )}
                </p>
              </div>
            ) : (
              storyObj?.mcqs && (
                <div className="bg-white p-3 rounded-lg border border-slate-200 space-y-1.5">
                  <span className="font-semibold text-slate-500 uppercase block">
                    Student MCQ Answers
                  </span>
                  {storyObj.mcqs.map((m, mIdx) => {
                    const chosenIdx = r.mcqAnswers?.[m.id] ?? -1;
                    const isCorrect = chosenIdx === m.correctIndex;
                    return (
                      <div key={m.id} className="text-slate-800">
                        <span className="font-semibold">
                          Q{mIdx + 1}: {m.question}
                        </span>{' '}
                        —{' '}
                        <span
                          className={
                            isCorrect
                              ? 'text-emerald-700 font-semibold'
                              : 'text-red-600 font-semibold'
                          }
                        >
                          {chosenIdx >= 0
                            ? m.options[chosenIdx]
                            : 'Not answered'}
                        </span>
                        {!isCorrect && (
                          <span className="text-emerald-700 ml-1">
                            (Correct: {m.options[m.correctIndex]})
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )
            )}

            <div className="bg-white p-3 rounded-lg border border-slate-200 space-y-1">
              <span className="font-semibold text-slate-500 uppercase block">
                Review &amp; What to Improve
              </span>
              <p className="text-slate-700">{r.evaluation.feedback}</p>
              {r.evaluation.improvements.length > 0 && (
                <ul className="list-disc pl-4 text-amber-800 space-y-0.5 pt-1">
                  {r.evaluation.improvements.map((imp, i) => (
                    <li key={i}>{imp}</li>
                  ))}
                </ul>
              )}
              {r.evaluation.grammarCorrections &&
                r.evaluation.grammarCorrections.length > 0 && (
                  <ul className="list-disc pl-4 text-red-700 space-y-0.5 pt-1">
                    {r.evaluation.grammarCorrections.map((g, i) => (
                      <li key={i}>Grammar: {g}</li>
                    ))}
                  </ul>
                )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
