'use client';

import React, { useState } from 'react';
import { AlertCircle, Loader2, Mic, Square } from 'lucide-react';
import { useAudioRecorder } from '@/hooks/useAudioRecorder';
import { AIProvider, RecordingState } from '@/types';

interface AudioRecorderPanelProps {
  disabled?: boolean;
  disabledReason?: string;
  aiProvider: AIProvider;
  onConfirmSubmission: (payload: {
    blob: Blob;
    durationSec: number;
    mimeType: string;
    transcription: string;
  }) => Promise<void>;
}

export default function AudioRecorderPanel({
  disabled = false,
  disabledReason,
  aiProvider,
  onConfirmSubmission,
}: AudioRecorderPanelProps) {
  const {
    isRecording,
    elapsedSeconds,
    error: recorderError,
    startRecording,
    stopRecording,
  } = useAudioRecorder();

  const [state, setState] = useState<RecordingState>('ready');
  const [transcribeNotice, setTranscribeNotice] = useState<string | null>(null);

  const handleStart = async () => {
    if (disabled) return;
    setTranscribeNotice(null);
    const ok = await startRecording();
    if (ok) {
      setState('recording');
    }
  };

  const handleStop = async () => {
    const result = await stopRecording();
    if (!result) {
      setState('ready');
      return;
    }

    setTranscribeNotice(null);
    setState('processing');

    try {
      let text = result.browserTranscript?.trim() || '';

      if (!text) {
        const formData = new FormData();
        formData.append('audio', result.blob, 'recording.webm');
        formData.append('provider', aiProvider);

        const res = await fetch('/api/transcription', {
          method: 'POST',
          body: formData,
        });

        const data = (await res.json()) as { text?: string };
        if (res.ok && data.text?.trim()) {
          text = data.text.trim();
        }
      }

      await onConfirmSubmission({
        blob: result.blob,
        durationSec: result.durationSec,
        mimeType: result.mimeType,
        transcription: text,
      });
      setState('submitted');
    } catch {
      setTranscribeNotice(
        'Network error during evaluation. Your recording is preserved.'
      );
      setState('ready');
    }
  };

  const formatDuration = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs font-semibold">
        <span className="text-slate-500">
          Status:{' '}
          <span
            className={
              state === 'recording'
                ? 'text-red-600'
                : state === 'submitted'
                  ? 'text-emerald-600'
                  : 'text-slate-800'
            }
          >
            {state === 'ready' && 'Ready to Record'}
            {state === 'recording' && 'Recording...'}
            {state === 'processing' && 'Evaluating Answer...'}
            {state === 'submitted' && 'Submitted'}
          </span>
        </span>
        {isRecording && (
          <span className="inline-flex items-center gap-1.5 text-red-600 font-mono font-bold">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-pulse" />
            {formatDuration(elapsedSeconds)}
          </span>
        )}
      </div>

      {recorderError && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3.5 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{recorderError}</span>
        </div>
      )}

      {transcribeNotice && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl p-3 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{transcribeNotice}</span>
        </div>
      )}

      {state === 'ready' && (
        <div className="flex flex-col items-center justify-center py-6 bg-slate-50 rounded-2xl border border-dashed border-slate-300">
          <button
            type="button"
            disabled={disabled}
            onClick={handleStart}
            className={`w-16 h-16 rounded-full flex items-center justify-center shadow-md transition-all ${
              disabled
                ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                : 'bg-blue-600 hover:bg-blue-700 active:scale-95 text-white cursor-pointer'
            }`}
            aria-label="Start Recording"
          >
            <Mic className="w-7 h-7" />
          </button>
          <p className="text-sm font-semibold text-slate-700 mt-3">
            {disabled
              ? disabledReason || 'Recording locked'
              : 'Click Microphone to Start Recording'}
          </p>
        </div>
      )}

      {state === 'recording' && (
        <div className="flex flex-col items-center justify-center py-6 px-4 bg-red-50/70 rounded-2xl border border-red-200 space-y-3">
          <button
            type="button"
            onClick={handleStop}
            className="w-16 h-16 rounded-full bg-red-600 hover:bg-red-700 text-white flex items-center justify-center shadow-md animate-pulse cursor-pointer"
            aria-label="Stop Recording"
          >
            <Square className="w-6 h-6 fill-current" />
          </button>
          <p className="text-sm font-bold text-red-700">
            Recording in Progress — Click to Stop
          </p>
        </div>
      )}

      {state === 'processing' && (
        <div className="flex flex-col items-center justify-center py-8 bg-blue-50/60 rounded-2xl border border-blue-200">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
          <p className="text-sm font-semibold text-blue-800 mt-3">
            Evaluating your speech...
          </p>
        </div>
      )}
    </div>
  );
}
