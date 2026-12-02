'use client';

import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Volume2 } from 'lucide-react';
import AudioRecorderPanel from '@/components/recording/AudioRecorderPanel';
import { AIProvider, EvaluationResult, Question, QuestionResponse } from '@/types';

interface Round1ReadingProps {
  questions: Question[];
  currentIndex: number;
  responses: Record<string, QuestionResponse>;
  aiProvider: AIProvider;
  onSubmitQuestion: (
    question: Question,
    payload: {
      blob: Blob;
      durationSec: number;
      mimeType: string;
      transcription: string;
      evaluation: EvaluationResult;
    }
  ) => Promise<void>;
  onNext: () => void;
}

export default function Round1Reading({
  questions,
  currentIndex,
  responses,
  aiProvider,
  onSubmitQuestion,
  onNext,
}: Round1ReadingProps) {
  const question = questions[currentIndex];
  const existingResponse = question ? responses[question.id] : undefined;
  const [submitting, setSubmitting] = useState(false);

  if (!question) return null;

  const handleConfirm = async (payload: {
    blob: Blob;
    durationSec: number;
    mimeType: string;
    transcription: string;
  }) => {
    setSubmitting(true);
    try {
      const res = await fetch('/api/evaluation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          round: 'sentence_reading',
          expectedText: question.text,
          transcription: payload.transcription,
          provider: aiProvider,
        }),
      });
      const evaluation = (await res.json()) as EvaluationResult;
      await onSubmitQuestion(question, { ...payload, evaluation });
    } finally {
      setSubmitting(false);
    }
  };

  const isLast = currentIndex === questions.length - 1;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
            Section 1 of 4: Sentence Reading
          </span>
          <h2 className="text-lg font-bold text-slate-900 mt-0.5">
            Question {currentIndex + 1} of {questions.length}
          </h2>
        </div>
        <span className="text-xs font-medium px-3 py-1 rounded-full bg-slate-100 text-slate-600 capitalize">
          {question.difficulty}
        </span>
      </div>

      <p className="text-sm text-slate-600">
        Instruction: Read the sentence aloud clearly and naturally.
      </p>

      {/* Prominent Sentence Card */}
      <div className="bg-gradient-to-br from-blue-50 to-indigo-50/70 border border-blue-200 rounded-2xl p-6 sm:p-8 text-center">
        <p className="text-xl sm:text-2xl font-semibold text-slate-900 leading-relaxed">
          &ldquo;{question.text}&rdquo;
        </p>
      </div>

      {!existingResponse ? (
        <AudioRecorderPanel
          key={question.id}
          aiProvider={aiProvider}
          disabled={submitting}
          onConfirmSubmission={handleConfirm}
        />
      ) : (
        <div className="space-y-4 bg-emerald-50/50 border border-emerald-200 rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-emerald-700 font-bold text-sm">
              <CheckCircle2 className="w-5 h-5" />
              Submitted & Evaluated
            </div>
            <span className="text-lg font-bold text-emerald-700">
              {existingResponse.evaluation.wordDiff?.matchPercentage ??
                existingResponse.score}
              % Match
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="bg-white rounded-xl p-3.5 border border-slate-200">
              <span className="text-xs font-semibold text-slate-400 uppercase block mb-1">
                Displayed Sentence
              </span>
              <p className="text-slate-800">{question.text}</p>
            </div>
            <div className="bg-white rounded-xl p-3.5 border border-slate-200">
              <span className="text-xs font-semibold text-slate-400 uppercase block mb-1">
                Your Spoken Transcription
              </span>
              <p className="text-slate-800">
                {existingResponse.transcription || (
                  <span className="italic text-slate-400">No speech detected</span>
                )}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="bg-white rounded-xl p-3 border border-slate-200">
              <span className="font-semibold text-slate-700 block mb-1">
                Words Missed:
              </span>
              <span className="text-red-600">
                {existingResponse.evaluation.wordDiff?.missed.length
                  ? existingResponse.evaluation.wordDiff.missed.join(', ')
                  : 'None'}
              </span>
            </div>
            <div className="bg-white rounded-xl p-3 border border-slate-200">
              <span className="font-semibold text-slate-700 block mb-1">
                Extra Words:
              </span>
              <span className="text-amber-600">
                {existingResponse.evaluation.wordDiff?.extra.length
                  ? existingResponse.evaluation.wordDiff.extra.join(', ')
                  : 'None'}
              </span>
            </div>
          </div>

          <div className="bg-white rounded-xl p-3.5 border border-slate-200 text-xs text-slate-700 space-y-1">
            <p className="font-semibold text-slate-900 flex items-center gap-1.5">
              <Volume2 className="w-3.5 h-3.5 text-blue-600" />
              Clarity & Fluency Feedback
            </p>
            <p>{existingResponse.evaluation.feedback}</p>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={onNext}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-xs cursor-pointer"
            >
              {isLast ? 'Proceed to Round 2: Sentence Repeating' : 'Next Question'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
