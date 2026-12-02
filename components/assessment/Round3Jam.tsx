'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Mic,
  Square,
  Volume2,
} from 'lucide-react';
import { useAudioPlayer } from '@/hooks/useAudioPlayer';
import { RecordedAudioResult, useAudioRecorder } from '@/hooks/useAudioRecorder';
import { AIProvider, EvaluationResult, Question, QuestionResponse } from '@/types';

interface Round3JamProps {
  questions: Question[];
  currentIndex: number;
  jamDurationSeconds: number;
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

export default function Round3Jam({
  questions,
  currentIndex,
  jamDurationSeconds,
  responses,
  aiProvider,
  onSubmitQuestion,
  onNext,
}: Round3JamProps) {
  const question = questions[currentIndex];
  const existingResponse = question ? responses[question.id] : undefined;

  const { isPlaying, isLoading, playText, stop: stopAudio } = useAudioPlayer();
  const {
    isRecording,
    liveTranscript,
    error: recorderError,
    startRecording,
    stopRecording,
    resetRecording,
  } = useAudioRecorder();

  const [remainingSec, setRemainingSec] = useState(jamDurationSeconds);
  const [phase, setPhase] = useState<
    'idle' | 'recording' | 'confirm_early' | 'processing' | 'done'
  >(existingResponse ? 'done' : 'idle');
  const [pendingBlob, setPendingBlob] = useState<RecordedAudioResult | null>(
    null
  );
  const [statusError, setStatusError] = useState<string | null>(null);

  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const autoSubmittedRef = useRef(false);
  const lastQuestionIdRef = useRef<string | undefined>(undefined);

  // Only reset when moving to a DIFFERENT question ID
  useEffect(() => {
    if (lastQuestionIdRef.current === question?.id) return;
    lastQuestionIdRef.current = question?.id;

    if (countdownRef.current) {
      clearInterval(countdownRef.current);
      countdownRef.current = null;
    }
    setRemainingSec(jamDurationSeconds);
    setPhase(existingResponse ? 'done' : 'idle');
    setPendingBlob(null);
    setStatusError(null);
    autoSubmittedRef.current = false;
    stopAudio();
    resetRecording();
  }, [question?.id, jamDurationSeconds, existingResponse, stopAudio, resetRecording]);

  useEffect(() => {
    return () => {
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, []);

  const processAndSubmit = useCallback(
    async (audioData: RecordedAudioResult) => {
      if (!question) return;
      setPhase('processing');
      setStatusError(null);

      let transcription = audioData.browserTranscript?.trim() || '';

      // Only call cloud transcription if browser transcript was empty
      if (!transcription) {
        try {
          const fd = new FormData();
          fd.append('audio', audioData.blob, 'jam.webm');
          fd.append('provider', aiProvider);
          const tRes = await fetch('/api/transcription', {
            method: 'POST',
            body: fd,
          });
          if (tRes.ok) {
            const tData = (await tRes.json()) as { text?: string };
            transcription = tData.text || '';
          }
        } catch {
          transcription = '';
        }
      }

      let evaluation: EvaluationResult;
      try {
        const eRes = await fetch('/api/evaluation', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            round: 'jam',
            topic: question.text,
            transcription,
            provider: aiProvider,
          }),
        });
        evaluation = (await eRes.json()) as EvaluationResult;
      } catch {
        evaluation = {
          score: 0,
          accuracy: 0,
          fluency: 0,
          grammar: 0,
          vocabulary: 0,
          relevance: 0,
          strengths: [],
          improvements: [
            'Evaluation failed due to network error. Recording saved locally.',
          ],
          corrected_transcription: transcription,
          feedback: 'Evaluation pending.',
          status: 'pending',
        };
      }

      await onSubmitQuestion(question, {
        blob: audioData.blob,
        durationSec: audioData.durationSec,
        mimeType: audioData.mimeType,
        transcription,
        evaluation,
      });
      setPhase('done');
    },
    [question, aiProvider, onSubmitQuestion]
  );

  // Auto-submit when countdown hits 0
  useEffect(() => {
    if (phase !== 'recording') return;
    if (remainingSec > 0) return;
    if (autoSubmittedRef.current) return;

    autoSubmittedRef.current = true;
    if (countdownRef.current) {
      clearInterval(countdownRef.current);
      countdownRef.current = null;
    }

    (async () => {
      const result = await stopRecording();
      if (result) {
        await processAndSubmit(result);
      } else {
        setPhase('idle');
      }
    })();
  }, [phase, remainingSec, stopRecording, processAndSubmit]);

  const handleStartJam = async () => {
    stopAudio();
    setStatusError(null);
    autoSubmittedRef.current = false;
    setRemainingSec(jamDurationSeconds);
    const ok = await startRecording();
    if (!ok) return;

    setPhase('recording');
    countdownRef.current = setInterval(() => {
      setRemainingSec((prev) => Math.max(0, prev - 1));
    }, 1000);
  };

  const handleEarlyStop = async () => {
    if (countdownRef.current) {
      clearInterval(countdownRef.current);
      countdownRef.current = null;
    }
    const result = await stopRecording();
    if (result) {
      await processAndSubmit(result);
    } else {
      setPhase('idle');
    }
  };

  if (!question) return null;
  const isLast = currentIndex === questions.length - 1;
  const isEvaluationDone = Boolean(existingResponse) && phase === 'done';

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
            Section 3 of 4: JAM Questions (Just A Minute)
          </span>
          <h2 className="text-lg font-bold text-slate-900 mt-0.5">
            Question {currentIndex + 1} of {questions.length}
          </h2>
        </div>
        <span className="text-xs font-semibold px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
          {jamDurationSeconds} Seconds Limit
        </span>
      </div>

      <p className="text-sm text-slate-600">
        Instruction: Listen to the topic and speak about it continuously for{' '}
        {jamDurationSeconds} seconds. Your recording submits automatically when
        the timer reaches zero.
      </p>

      {/* Topic Audio Card */}
      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              JAM Topic
            </span>
            <p className="text-lg sm:text-xl font-bold text-slate-900">
              &ldquo;{question.text}&rdquo;
            </p>
          </div>
          <button
            type="button"
            disabled={isPlaying || isLoading || isRecording || phase !== 'idle'}
            onClick={() => playText(`Your JAM topic is: ${question.text}`)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-blue-200 hover:bg-blue-50 disabled:opacity-50 text-blue-700 text-xs font-semibold shrink-0 cursor-pointer"
          >
            <Volume2 className="w-4 h-4" />
            {isPlaying ? 'Playing Topic...' : 'Play Topic Audio'}
          </button>
        </div>
      </div>

      {(recorderError || statusError) && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3.5 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{recorderError || statusError}</span>
        </div>
      )}

      {!existingResponse && phase === 'idle' && (
        <div className="flex flex-col items-center justify-center py-8 bg-slate-50 rounded-2xl border border-dashed border-slate-300 space-y-3">
          <button
            type="button"
            onClick={handleStartJam}
            className="px-6 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm flex items-center gap-2 shadow-sm cursor-pointer"
          >
            <Mic className="w-5 h-5" />
            Start {jamDurationSeconds}-Second Recording
          </button>
          <p className="text-xs text-slate-500">
            You can replay the topic audio before starting.
          </p>
        </div>
      )}

      {phase === 'recording' && (
        <div className="flex flex-col items-center justify-center py-8 px-4 bg-red-50/70 rounded-2xl border border-red-200 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-100 text-red-700 text-xs font-bold">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-pulse" />
            Recording Live
          </div>

          <div className="text-5xl font-extrabold font-mono text-slate-900">
            {remainingSec}s
          </div>

          <button
            type="button"
            onClick={handleEarlyStop}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold shadow-xs cursor-pointer"
          >
            <Square className="w-4 h-4 fill-current" />
            Stop Recording Early
          </button>
        </div>
      )}

      {phase === 'confirm_early' && pendingBlob && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 space-y-4">
          <h3 className="font-bold text-slate-900 text-sm">
            Recording Captured ({pendingBlob.durationSec}s) — Ready to Evaluate
          </h3>
          <audio controls src={pendingBlob.url} className="w-full h-9" />
          <div className="bg-white rounded-xl p-3 border border-amber-200 text-xs text-slate-700">
            <span className="font-semibold text-slate-500 block mb-1">
              Transcribed Speech:
            </span>
            {pendingBlob.browserTranscript || (
              <span className="italic text-slate-400">
                Will transcribe & evaluate on submit
              </span>
            )}
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => processAndSubmit(pendingBlob)}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold cursor-pointer"
            >
              Confirm & Evaluate
            </button>
          </div>
        </div>
      )}

      {phase === 'processing' && (
        <div className="flex flex-col items-center justify-center py-10 bg-blue-50/70 rounded-2xl border border-blue-200 space-y-3">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
          <p className="text-sm font-bold text-blue-900">
            Evaluating your JAM response...
          </p>
          <p className="text-xs text-blue-700">
            Please wait while fluency, grammar, vocabulary, and relevance are scored.
          </p>
        </div>
      )}

      {isEvaluationDone && existingResponse && (
        <div className="space-y-4 bg-emerald-50/40 border border-emerald-200 rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-emerald-700 font-bold text-sm">
              <CheckCircle2 className="w-5 h-5" />
              JAM Response Evaluated
            </div>
            <span className="text-xl font-bold text-emerald-700">
              {existingResponse.score}/100
            </span>
          </div>

          <div className="bg-white rounded-xl p-4 border border-slate-200">
            <span className="text-xs font-semibold text-slate-400 uppercase block mb-1">
              Your Response
            </span>
            <p className="text-sm text-slate-800 leading-relaxed">
              {existingResponse.transcription || (
                <span className="italic text-slate-400">No speech detected</span>
              )}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
            {[
              ['Fluency', existingResponse.evaluation.fluency],
              ['Grammar', existingResponse.evaluation.grammar],
              ['Vocabulary', existingResponse.evaluation.vocabulary],
              ['Relevance', existingResponse.evaluation.relevance],
            ].map(([label, val]) => (
              <div
                key={String(label)}
                className="bg-white rounded-xl p-2.5 border border-slate-200"
              >
                <span className="text-slate-400 block">{label}</span>
                <span className="font-bold text-slate-900 text-sm">{val}%</span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="bg-white rounded-xl p-3.5 border border-slate-200">
              <span className="font-bold text-emerald-700 block mb-1">
                Strengths
              </span>
              <ul className="list-disc pl-4 space-y-1 text-slate-700">
                {existingResponse.evaluation.strengths.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
            <div className="bg-white rounded-xl p-3.5 border border-slate-200">
              <span className="font-bold text-amber-700 block mb-1">
                Areas to Improve
              </span>
              <ul className="list-disc pl-4 space-y-1 text-slate-700">
                {existingResponse.evaluation.improvements.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="bg-white rounded-xl p-3.5 border border-slate-200 text-xs space-y-1.5">
            <span className="font-bold text-slate-900 block">
              Grammar Check ({existingResponse.evaluation.grammar}%):
            </span>
            {existingResponse.evaluation.grammarCorrections &&
            existingResponse.evaluation.grammarCorrections.length > 0 ? (
              <ul className="list-disc pl-4 space-y-1 text-amber-800">
                {existingResponse.evaluation.grammarCorrections.map((g, i) => (
                  <li key={i}>{g}</li>
                ))}
              </ul>
            ) : (
              <p className="text-emerald-700 font-medium">
                Grammar looks good and sentence structure is clear.
              </p>
            )}
          </div>

          {existingResponse.evaluation.sampleAnswer && (
            <div className="bg-white rounded-xl p-3.5 border border-slate-200 text-xs">
              <span className="font-bold text-blue-700 block mb-1">
                Improved Sample Answer
              </span>
              <p className="text-slate-700 leading-relaxed">
                {existingResponse.evaluation.sampleAnswer}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Always visible Next Question bar — enabled ONLY after evaluation completes */}
      <div className="flex justify-end pt-2 border-t border-slate-100">
        <button
          type="button"
          disabled={!isEvaluationDone}
          onClick={onNext}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-semibold cursor-pointer disabled:cursor-not-allowed transition-colors"
        >
          {isLast
            ? 'Proceed to Section 4: Verbal Ability'
            : 'Next Question'}
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
