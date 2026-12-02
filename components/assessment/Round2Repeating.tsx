'use client';

import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Volume2 } from 'lucide-react';
import AudioRecorderPanel from '@/components/recording/AudioRecorderPanel';
import { useAudioPlayer } from '@/hooks/useAudioPlayer';
import { AIProvider, EvaluationResult, Question, QuestionResponse } from '@/types';

interface Round2RepeatingProps {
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

export default function Round2Repeating({
  questions,
  currentIndex,
  responses,
  aiProvider,
  onSubmitQuestion,
  onNext,
}: Round2RepeatingProps) {
  const question = questions[currentIndex];
  const existingResponse = question ? responses[question.id] : undefined;
  const { isPlaying, isLoading, error: audioError, accent, setAccent, playText, stop } =
    useAudioPlayer();
  const [hasHeardAudio, setHasHeardAudio] = useState(false);

  useEffect(() => {
    setHasHeardAudio(false);
    stop();
  }, [question?.id, stop]);

  if (!question) return null;

  const handlePlay = () => {
    playText(question.text, () => {
      setHasHeardAudio(true);
    });
  };

  const handleConfirm = async (payload: {
    blob: Blob;
    durationSec: number;
    mimeType: string;
    transcription: string;
  }) => {
    const res = await fetch('/api/evaluation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        round: 'sentence_repeating',
        expectedText: question.text,
        transcription: payload.transcription,
        provider: aiProvider,
      }),
    });
    const evaluation = (await res.json()) as EvaluationResult;
    await onSubmitQuestion(question, { ...payload, evaluation });
  };

  const isLast = currentIndex === questions.length - 1;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
            Section 2 of 4: Sentence Repeating
          </span>
          <h2 className="text-lg font-bold text-slate-900 mt-0.5">
            Question {currentIndex + 1} of {questions.length}
          </h2>
        </div>
        <span className="text-xs font-medium px-3 py-1 rounded-full bg-slate-100 text-slate-600 capitalize">
          Listening & Recall
        </span>
      </div>

      <p className="text-sm text-slate-600">
        Instruction: Listen carefully and repeat the sentence exactly as you
        hear it. The sentence text is hidden until you submit.
      </p>

      {/* Audio Player Card (No target text shown, plays once only) */}
      <div className="bg-gradient-to-br from-indigo-50 to-blue-50 border border-indigo-200 rounded-2xl p-6 flex flex-col items-center justify-center text-center space-y-3">
        <div className="w-14 h-14 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow-sm">
          <Volume2 className="w-7 h-7" />
        </div>
        <div className="flex items-center gap-1.5 text-xs">
          <span className="text-slate-500 font-medium">Accent:</span>
          {(
            [
              ['uk', 'UK English'],
              ['us', 'US English'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              disabled={isPlaying}
              onClick={() => setAccent(key)}
              className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                accent === key
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={handlePlay}
          disabled={isPlaying || isLoading || hasHeardAudio}
          className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:text-slate-600 text-white text-sm font-semibold shadow-xs transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          {isLoading
            ? 'Loading Audio...'
            : isPlaying
              ? 'Audio Playing...'
              : hasHeardAudio
                ? 'Audio Played (1/1)'
                : 'Play Audio'}
        </button>
        {audioError && <p className="text-xs text-red-600">{audioError}</p>}
      </div>

      {!existingResponse ? (
        <AudioRecorderPanel
          key={question.id}
          aiProvider={aiProvider}
          disabled={!hasHeardAudio || isPlaying}
          disabledReason={
            isPlaying
              ? 'Wait for audio playback to finish...'
              : 'Click "Play Audio" first to unlock microphone recording'
          }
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
                Audio Played
              </span>
              <p className="text-slate-800">{question.text}</p>
            </div>
            <div className="bg-white rounded-xl p-3.5 border border-slate-200">
              <span className="text-xs font-semibold text-slate-400 uppercase block mb-1">
                Your Transcription
              </span>
              <p className="text-slate-800">
                {existingResponse.transcription || (
                  <span className="italic text-slate-400">No speech detected</span>
                )}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-xl p-3.5 border border-slate-200 text-xs text-slate-700">
            <p className="font-semibold text-slate-900 mb-1">Feedback Summary</p>
            <p>{existingResponse.evaluation.feedback}</p>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={onNext}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-xs cursor-pointer"
            >
              {isLast ? 'Proceed to Round 3: JAM Questions' : 'Next Question'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
