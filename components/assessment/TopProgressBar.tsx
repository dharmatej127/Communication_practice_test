'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Clock } from 'lucide-react';
import { RoundType } from '@/types';

interface TopProgressBarProps {
  assessmentTitle: string;
  currentRound: RoundType;
  completedRounds: RoundType[];
  completionPercent: number;
  remainingSeconds: number;
}

const ROUNDS: Array<{ key: RoundType; label: string; short: string }> = [
  { key: 'sentence_reading', label: 'Sentence Reading', short: '1. Reading' },
  { key: 'sentence_repeating', label: 'Sentence Repeating', short: '2. Repeating' },
  { key: 'jam', label: 'JAM Questions', short: '3. JAM' },
  { key: 'verbal_ability', label: 'Verbal Ability', short: '4. Verbal' },
  { key: 'storytelling', label: 'Short Stories', short: '5. Stories' },
];

export default function TopProgressBar({
  assessmentTitle,
  currentRound,
  completedRounds,
  completionPercent,
  remainingSeconds,
}: TopProgressBarProps) {
  const mins = Math.floor(Math.max(0, remainingSeconds) / 60);
  const secs = Math.max(0, remainingSeconds) % 60;
  const formattedTime = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const isLowTime = remainingSeconds <= 300;

  return (
    <div className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-blue-600 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 transition-colors shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Dashboard
            </Link>
            <h1 className="text-sm sm:text-base font-bold text-slate-900 truncate">
              {assessmentTitle}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-xs font-semibold text-slate-600">
              Progress: <span className="text-blue-600">{completionPercent}%</span>
            </div>
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                isLowTime
                  ? 'bg-red-50 text-red-700 border-red-200'
                  : 'bg-slate-100 text-slate-800 border-slate-200'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              {formattedTime}
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-600 transition-all duration-300"
            style={{ width: `${Math.min(100, Math.max(0, completionPercent))}%` }}
          />
        </div>

        {/* 5 Section Stepper */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {ROUNDS.map((r) => {
            const isCompleted = completedRounds.includes(r.key);
            const isActive = currentRound === r.key;
            return (
              <div
                key={r.key}
                className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  isCompleted
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : isActive
                      ? 'bg-blue-50 border-blue-300 text-blue-700'
                      : 'bg-slate-50 border-slate-200 text-slate-400'
                }`}
              >
                {isCompleted && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                <span className="truncate sm:hidden">{r.short}</span>
                <span className="truncate hidden sm:inline">{r.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
