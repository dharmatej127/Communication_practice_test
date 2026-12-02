'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BookOpen,
  Headphones,
  Mic,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import {
  getAllStudents,
  getCurrentStudent,
  loginOrSwitchStudent,
} from '@/lib/storage/local';
import { Student } from '@/types';

export default function LoginScreen() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [recentStudents, setRecentStudents] = useState<Student[]>([]);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    const existing = getCurrentStudent();
    if (existing) {
      router.replace('/dashboard');
      return;
    }
    setRecentStudents(getAllStudents());
    setCheckingSession(false);
  }, [router]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }
    loginOrSwitchStudent(trimmed);
    router.push('/dashboard');
  };

  const handleQuickSelect = (studentName: string) => {
    loginOrSwitchStudent(studentName);
    router.push('/dashboard');
  };

  if (checkingSession) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-slate-500 text-sm font-medium">
          Loading your practice session...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col justify-between px-4 py-8 sm:px-6 lg:px-8">
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
            <Mic className="w-5 h-5" />
          </div>
          <div>
            <span className="font-bold text-slate-900 text-base block leading-tight">
              CTS Prep Studio
            </span>
            <span className="text-xs text-slate-500">
              AI Communication Practice
            </span>
          </div>
        </div>
        <Link
          href="/admin"
          className="text-xs font-medium text-slate-500 hover:text-blue-600 transition-colors px-3 py-1.5 rounded-lg hover:bg-white/70"
        >
          Admin Portal
        </Link>
      </header>

      <main className="max-w-5xl w-full mx-auto my-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            Cognizant-Style Mock Communication Platform
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-tight">
            Communication Skills Assessment
          </h1>

          <p className="text-base sm:text-lg text-slate-600 max-w-xl leading-relaxed">
            Improve your English communication skills through daily AI-powered
            mock assessments. Practice reading, listening, spontaneous speaking,
            and comprehension with instant feedback.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="bg-white/80 backdrop-blur-sm border border-slate-200/80 rounded-xl p-4 flex items-start gap-3 shadow-xs">
              <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  4 Structured Rounds
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Reading, Repeating, 60s JAM & Story Comprehension
                </p>
              </div>
            </div>

            <div className="bg-white/80 backdrop-blur-sm border border-slate-200/80 rounded-xl p-4 flex items-start gap-3 shadow-xs">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <Headphones className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Real Audio & Speech AI
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Live microphone capture, transcription & scoring
                </p>
              </div>
            </div>

            <div className="bg-white/80 backdrop-blur-sm border border-slate-200/80 rounded-xl p-4 flex items-start gap-3 shadow-xs">
              <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <Award className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  30 Non-Repeating Mocks
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Fresh questions every assessment with no repeats
                </p>
              </div>
            </div>

            <div className="bg-white/80 backdrop-blur-sm border border-slate-200/80 rounded-xl p-4 flex items-start gap-3 shadow-xs">
              <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Instant Name-Only Access
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  No email, no password, no OTP — saved locally
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="bg-white rounded-2xl shadow-lg shadow-slate-200/60 border border-slate-200/90 p-6 sm:p-8">
            <h2 className="text-xl font-bold text-slate-900">
              Start Your Practice
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Enter your name to open your personal assessment dashboard.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="student-name"
                  className="block text-sm font-semibold text-slate-700 mb-1.5"
                >
                  Student Name
                </label>
                <input
                  id="student-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="e.g., Dharmatej"
                  autoFocus
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-shadow text-base"
                />
                {error && (
                  <p className="text-xs text-red-600 mt-1.5 font-medium">
                    {error}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="w-full py-3.5 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold text-base shadow-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                Start Practicing
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {recentStudents.length > 0 && (
              <div className="mt-6 pt-5 border-t border-slate-100">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
                  Recent Students on This Browser
                </p>
                <div className="flex flex-wrap gap-2">
                  {recentStudents.map((stu) => (
                    <button
                      key={stu.id}
                      type="button"
                      onClick={() => handleQuickSelect(stu.name)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 text-xs font-medium transition-colors cursor-pointer"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      {stu.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <p className="mt-6 text-xs text-slate-400 leading-relaxed">
              Your recordings, transcriptions, and scores are saved locally on
              this browser and device. No account registration is required.
            </p>
          </div>
        </div>
      </main>

      <footer className="max-w-5xl w-full mx-auto text-center text-xs text-slate-400 pt-4">
        Communication Skills Assessment Platform • Browser-Local Persistence
      </footer>
    </div>
  );
}
