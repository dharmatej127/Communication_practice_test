'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Eye,
  Loader2,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  addQuestionsToBank,
  getAdminSettings,
  getAllStudents,
  getAssessments,
  getQuestionBank,
  getStudentAttempts,
  saveAdminSettings,
  saveAssessments,
} from '@/lib/storage/local';
import {
  DuplicateReportItem,
  findDuplicatesInLibrary,
  normalizeText,
} from '@/lib/question-deduplication/dedup';
import {
  AdminSettings,
  AIProvider,
  Assessment,
  AssessmentAttempt,
  QuestionBankEntry,
  Student,
} from '@/types';
import AnswerReviewList from '@/components/results/AnswerReviewList';

export default function AdminClient() {
  const [authenticated, setAuthenticated] = useState(false);
  const [adminName, setAdminName] = useState('Administrator');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [inspectAssessment, setInspectAssessment] = useState<Assessment | null>(
    null
  );
  const [inspectAttempt, setInspectAttempt] = useState<{
    studentName: string;
    attempt: AssessmentAttempt;
  } | null>(null);

  const [settings, setSettings] = useState<AdminSettings | null>(null);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [questionBank, setQuestionBank] = useState<QuestionBankEntry[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [allAttempts, setAllAttempts] = useState<
    Array<{ studentName: string; attempt: AssessmentAttempt }>
  >([]);

  const [generating, setGenerating] = useState(false);
  const [previewAssessment, setPreviewAssessment] = useState<Assessment | null>(
    null
  );
  const [duplicates, setDuplicates] = useState<DuplicateReportItem[] | null>(
    null
  );
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [undoToast, setUndoToast] = useState<{
    message: string;
    secondsLeft: number;
    type: 'publish' | 'delete';
    previousAssessments: Assessment[];
    previewSnapshot?: Assessment;
  } | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [activeTab, setActiveTab] = useState<
    'assessments' | 'settings' | 'bank' | 'history'
  >('assessments');

  const loadData = () => {
    setSettings(getAdminSettings());
    setAssessments(getAssessments());
    setQuestionBank(getQuestionBank());
    const stus = getAllStudents();
    setStudents(stus);
    const merged: Array<{ studentName: string; attempt: AssessmentAttempt }> =
      [];
    for (const s of stus) {
      for (const att of getStudentAttempts(s.id)) {
        merged.push({ studentName: s.name, attempt: att });
      }
    }
    setAllAttempts(merged);
  };

  useEffect(() => {
    if (authenticated) {
      loadData();
    }
  }, [authenticated]);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) clearInterval(undoTimerRef.current);
    };
  }, []);

  const startUndoCountdown = (payload: {
    message: string;
    type: 'publish' | 'delete';
    previousAssessments: Assessment[];
    previewSnapshot?: Assessment;
  }) => {
    if (undoTimerRef.current) {
      clearInterval(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    setUndoToast({ ...payload, secondsLeft: 5 });

    undoTimerRef.current = setInterval(() => {
      setUndoToast((prev) => {
        if (!prev) {
          if (undoTimerRef.current) clearInterval(undoTimerRef.current);
          return null;
        }
        if (prev.secondsLeft <= 1) {
          if (undoTimerRef.current) clearInterval(undoTimerRef.current);
          return null;
        }
        return { ...prev, secondsLeft: prev.secondsLeft - 1 };
      });
    }, 1000);
  };

  const handleUndoAction = () => {
    if (!undoToast) return;
    if (undoTimerRef.current) {
      clearInterval(undoTimerRef.current);
      undoTimerRef.current = null;
    }

    setAssessments(undoToast.previousAssessments);
    saveAssessments(undoToast.previousAssessments);

    if (undoToast.type === 'publish' && undoToast.previewSnapshot) {
      setPreviewAssessment(undoToast.previewSnapshot);
      setStatusMsg('Publish undone. Assessment returned to preview.');
    } else if (undoToast.type === 'delete') {
      setStatusMsg('Deletion undone. Assessment restored.');
    }

    setUndoToast(null);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      if (res.ok) {
        if (!adminName.trim()) setAdminName('Administrator');
        setPassword('');
        setAuthenticated(true);
      } else {
        setAuthError('Incorrect admin password.');
      }
    } catch {
      setAuthError('Unable to verify password.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAdminLogout = () => {
    setAuthenticated(false);
    setPassword('');
    setInspectAssessment(null);
    setPreviewAssessment(null);
  };

  const handleSaveSettings = (next: AdminSettings) => {
    setSettings(next);
    saveAdminSettings(next);
    setStatusMsg('Admin settings saved.');
  };

  const handleGenerateAI = async () => {
    if (!settings) return;
    setGenerating(true);
    setStatusMsg(null);

    try {
      const nextNum =
        assessments.reduce((max, a) => Math.max(max, a.number), 0) + 1;
      const existingTexts = questionBank.map((q) => q.text);

      const res = await fetch('/api/generate-assessment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assessmentNumber: nextNum,
          existingTexts: settings.allowQuestionReuse ? [] : existingTexts,
          config: {
            sentenceReadingCount: settings.sentenceReadingCount,
            sentenceRepeatingCount: settings.sentenceRepeatingCount,
            jamCount: settings.jamCount,
            jamDurationSeconds: settings.jamDurationSeconds,
            storyMaxReplays: settings.storyMaxReplays,
          },
          difficulty: settings.difficulty,
          expiryDays: settings.defaultExpiryDays,
          durationMinutes: settings.defaultDurationMinutes,
          provider: settings.aiProvider,
        }),
      });

      const data = (await res.json()) as {
        assessment?: Assessment;
        providerUsed?: string;
        error?: string;
      };
      if (!res.ok || !data.assessment) {
        setStatusMsg(`Generation failed: ${data.error || 'AI unavailable'}`);
        return;
      }

      setPreviewAssessment(data.assessment);
      setStatusMsg(
        `Preview ready (generated via ${data.providerUsed}). Review and click Publish.`
      );
    } catch {
      setStatusMsg('Network error while generating assessment.');
    } finally {
      setGenerating(false);
    }
  };

  const handlePublishPreview = () => {
    if (!previewAssessment) return;
    const previousAssessments = [...assessments];
    const snapshot = previewAssessment;
    const updated = [...assessments, previewAssessment];
    saveAssessments(updated);

    const newEntries: QuestionBankEntry[] = [
      ...previewAssessment.rounds.sentenceReading,
      ...previewAssessment.rounds.sentenceRepeating,
      ...previewAssessment.rounds.jam,
      previewAssessment.rounds.storytelling,
    ].map((q) => ({
      id: q.id,
      category: q.category,
      text: q.text,
      normalizedText: normalizeText(q.text),
      difficulty: q.difficulty,
      createdAt: q.createdAt,
      assessmentId: previewAssessment.id,
      usageStatus: 'used',
    }));

    addQuestionsToBank(newEntries);
    setPreviewAssessment(null);
    loadData();
    startUndoCountdown({
      message: 'The assessment is added.',
      type: 'publish',
      previousAssessments,
      previewSnapshot: snapshot,
    });
  };

  const handleRenameAssessment = (id: string, newTitle: string) => {
    const updated = assessments.map((a) =>
      a.id === id ? { ...a, title: newTitle } : a
    );
    setAssessments(updated);
    saveAssessments(updated);
  };

  const handleTogglePublish = (id: string) => {
    const updated = assessments.map((a) =>
      a.id === id ? { ...a, isPublished: !a.isPublished } : a
    );
    setAssessments(updated);
    saveAssessments(updated);
  };

  const handleDeleteAssessment = (id: string) => {
    const previousAssessments = [...assessments];
    const updated = assessments.filter((a) => a.id !== id);
    setAssessments(updated);
    saveAssessments(updated);
    startUndoCountdown({
      message: 'This assessment will be deleted.',
      type: 'delete',
      previousAssessments,
    });
  };

  const handleRunDuplicateCheck = () => {
    const report = findDuplicatesInLibrary(assessments, 0.78);
    setDuplicates(report);
  };

  const handleExportReport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      assessmentsCount: assessments.length,
      studentsCount: students.length,
      attempts: allAttempts,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'admin_communication_report.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!authenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-lg max-w-md w-full p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">
                Admin Dashboard
              </h1>
              <p className="text-xs text-slate-500">
                Protected by server-side admin password
              </p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Admin Name
              </label>
              <input
                type="text"
                value={adminName}
                onChange={(e) => setAdminName(e.target.value)}
                placeholder="Enter admin name"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Admin Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {authError && (
                <p className="text-xs text-red-600 mt-1.5">{authError}</p>
              )}
            </div>
            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold cursor-pointer"
            >
              {authLoading ? 'Verifying...' : 'Unlock Admin Panel'}
            </button>
          </form>

          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-blue-600"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Student Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/dashboard"
              className="text-xs font-semibold text-slate-600 hover:text-blue-600 inline-flex items-center gap-1 shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              Student View
            </Link>
            <span className="font-bold text-slate-900 truncate">
              Admin Control Center
            </span>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 text-xs font-semibold text-slate-700">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Admin: {adminName.trim() || 'Administrator'}
            </div>
            <button
              type="button"
              onClick={handleExportReport}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export Reports
            </button>
            <button
              type="button"
              onClick={handleAdminLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-red-50 hover:text-red-600 hover:border-red-200 text-xs font-semibold text-slate-700 cursor-pointer transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6 flex-1">
        {statusMsg && (
          <div className="bg-blue-50 border border-blue-200 text-blue-800 px-4 py-3 rounded-xl text-sm flex items-center justify-between">
            <span>{statusMsg}</span>
            <button
              type="button"
              onClick={() => setStatusMsg(null)}
              className="text-xs font-semibold underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          {(
            [
              ['assessments', `Assessments (${assessments.length})`],
              ['settings', 'AI & Publishing Settings'],
              ['bank', `Question Bank (${questionBank.length})`],
              ['history', `Student History (${allAttempts.length})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer ${
                activeTab === key
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Assessments Tab */}
        {activeTab === 'assessments' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-bold text-slate-900">
                  Generate New Daily Mock Assessment
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Uses {settings?.aiProvider === 'openai' ? 'OpenAI' : 'Google Gemini'} with
                  automatic non-repetition checks against {questionBank.length}{' '}
                  existing questions.
                </p>
              </div>
              <button
                type="button"
                disabled={generating}
                onClick={handleGenerateAI}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                {generating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Generate & Preview Assessment
                  </>
                )}
              </button>
            </div>

            {previewAssessment && (
              <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold uppercase text-indigo-700">
                      Assessment Preview (Unpublished)
                    </span>
                    <input
                      type="text"
                      value={previewAssessment.title}
                      onChange={(e) =>
                        setPreviewAssessment({
                          ...previewAssessment,
                          title: e.target.value,
                        })
                      }
                      className="block mt-1 px-3 py-1.5 rounded-lg border border-indigo-300 bg-white font-bold text-slate-900 text-base w-full sm:w-96"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewAssessment(null)}
                      className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold cursor-pointer"
                    >
                      Discard
                    </button>
                    <button
                      type="button"
                      onClick={handlePublishPreview}
                      className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      Publish Assessment
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="bg-white rounded-xl p-3 border border-indigo-100">
                    <strong>
                      Round 1 Reading ({previewAssessment.rounds.sentenceReading.length}):
                    </strong>
                    <p className="text-slate-600 mt-1">
                      {previewAssessment.rounds.sentenceReading[0]?.text}
                    </p>
                  </div>
                  <div className="bg-white rounded-xl p-3 border border-indigo-100">
                    <strong>
                      Round 2 Repeating ({previewAssessment.rounds.sentenceRepeating.length}):
                    </strong>
                    <p className="text-slate-600 mt-1">
                      {previewAssessment.rounds.sentenceRepeating[0]?.text}
                    </p>
                  </div>
                  <div className="bg-white rounded-xl p-3 border border-indigo-100">
                    <strong>
                      Round 3 JAM ({previewAssessment.rounds.jam.length}):
                    </strong>
                    <p className="text-slate-600 mt-1">
                      {previewAssessment.rounds.jam[0]?.text}
                    </p>
                  </div>
                  <div className="bg-white rounded-xl p-3 border border-indigo-100">
                    <strong>Round 4 Story:</strong>
                    <p className="text-slate-600 mt-1 line-clamp-3">
                      {previewAssessment.rounds.storytelling.text}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">Assessment Title</th>
                    <th className="px-4 py-3">Published</th>
                    <th className="px-4 py-3">Expires</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {assessments.map((a) => (
                    <tr key={a.id}>
                      <td className="px-4 py-3 font-bold text-slate-500">
                        {a.number}
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="text"
                          value={a.title}
                          onChange={(e) =>
                            handleRenameAssessment(a.id, e.target.value)
                          }
                          className="w-full max-w-xs px-2.5 py-1 rounded-lg border border-transparent hover:border-slate-300 focus:border-blue-500 focus:outline-none font-medium text-slate-900"
                        />
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {new Date(a.publishedAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {new Date(a.expiresAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleTogglePublish(a.id)}
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold cursor-pointer ${
                            a.isPublished
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {a.isPublished ? 'Published' : 'Hidden'}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center justify-end gap-3">
                          <button
                            type="button"
                            onClick={() => handleDeleteAssessment(a.id)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-700 hover:underline cursor-pointer"
                            title="Delete Assessment"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setInspectAssessment(a)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Open
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Settings Tab */}
        {activeTab === 'settings' && settings && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
            <h2 className="text-lg font-bold text-slate-900">
              AI Provider & Assessment Configuration
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Active AI Provider (Gemini or OpenAI Only)
                </label>
                <select
                  value={settings.aiProvider}
                  onChange={(e) =>
                    handleSaveSettings({
                      ...settings,
                      aiProvider: e.target.value as AIProvider,
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white"
                >
                  <option value="gemini">Google Gemini (Default)</option>
                  <option value="openai">OpenAI (ChatGPT & Whisper)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Daily Publishing Cadence
                </label>
                <select
                  value={settings.publishPerDay}
                  onChange={(e) =>
                    handleSaveSettings({
                      ...settings,
                      publishPerDay: Number(e.target.value) as 1 | 2,
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white"
                >
                  <option value={1}>1 New Assessment Per Day</option>
                  <option value={2}>2 New Assessments Per Day</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Default Duration (Minutes)
                </label>
                <input
                  type="number"
                  min={15}
                  max={120}
                  value={settings.defaultDurationMinutes}
                  onChange={(e) =>
                    handleSaveSettings({
                      ...settings,
                      defaultDurationMinutes: Number(e.target.value) || 60,
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  JAM Timer (Seconds)
                </label>
                <input
                  type="number"
                  min={30}
                  max={120}
                  value={settings.jamDurationSeconds}
                  onChange={(e) =>
                    handleSaveSettings({
                      ...settings,
                      jamDurationSeconds: Number(e.target.value) || 60,
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Sentence Reading Count
                </label>
                <input
                  type="number"
                  min={5}
                  max={30}
                  value={settings.sentenceReadingCount}
                  onChange={(e) =>
                    handleSaveSettings({
                      ...settings,
                      sentenceReadingCount: Number(e.target.value) || 15,
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Sentence Repeating Count
                </label>
                <input
                  type="number"
                  min={5}
                  max={20}
                  value={settings.sentenceRepeatingCount}
                  onChange={(e) =>
                    handleSaveSettings({
                      ...settings,
                      sentenceRepeatingCount: Number(e.target.value) || 10,
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
                />
              </div>
            </div>
          </div>
        )}

        {/* Question Bank & Duplication Report */}
        {activeTab === 'bank' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between">
              <div>
                <h2 className="font-bold text-slate-900">
                  Question Duplication Report
                </h2>
                <p className="text-xs text-slate-500">
                  Checks all {assessments.length} assessments for exact or
                  near-duplicate prompts.
                </p>
              </div>
              <button
                type="button"
                onClick={handleRunDuplicateCheck}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Run Duplication Check
              </button>
            </div>

            {duplicates !== null && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                {duplicates.length === 0 ? (
                  <div className="flex items-center gap-2 text-emerald-700 text-sm font-semibold">
                    <CheckCircle2 className="w-5 h-5" />
                    Zero duplicate or near-duplicate questions found across all{' '}
                    {assessments.length} assessments!
                  </div>
                ) : (
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center gap-2 text-amber-700 font-bold">
                      <ShieldAlert className="w-4 h-4" />
                      Found {duplicates.length} potential near-duplicates:
                    </div>
                    {duplicates.map((d, i) => (
                      <div
                        key={i}
                        className="p-3 bg-amber-50 rounded-xl border border-amber-200"
                      >
                        <strong>
                          {d.category} ({d.similarity * 100}% match):
                        </strong>{' '}
                        {d.assessmentA} vs {d.assessmentB}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Student History */}
        {activeTab === 'history' && (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            {allAttempts.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No completed student attempts recorded on this browser yet.
              </div>
            ) : (
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Assessment</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3 text-right">Score</th>
                    <th className="px-4 py-3 text-right">Review</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {allAttempts.map(({ studentName, attempt }) => (
                    <tr key={attempt.id}>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {studentName}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {attempt.assessmentTitle}
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {new Date(attempt.completedAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-blue-600">
                        {attempt.overallScore}%
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setInspectAttempt({ studentName, attempt })
                          }
                          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Review Answers
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </main>

      {inspectAttempt && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[88vh] flex flex-col shadow-xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                  Admin Student Result &amp; Answer Review
                </span>
                <h3 className="text-lg font-bold text-slate-900">
                  {inspectAttempt.studentName} —{' '}
                  {inspectAttempt.attempt.assessmentTitle} (
                  {inspectAttempt.attempt.overallScore}%)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectAttempt(null)}
                className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
                aria-label="Close Student Review"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-200">
                  <span className="text-slate-500 block">Reading</span>
                  <span className="text-base font-bold text-slate-900">
                    {inspectAttempt.attempt.roundScores.sentenceReading}/100
                  </span>
                </div>
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-200">
                  <span className="text-slate-500 block">Repeating</span>
                  <span className="text-base font-bold text-slate-900">
                    {inspectAttempt.attempt.roundScores.sentenceRepeating}/100
                  </span>
                </div>
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-200">
                  <span className="text-slate-500 block">JAM</span>
                  <span className="text-base font-bold text-slate-900">
                    {inspectAttempt.attempt.roundScores.jam}/100
                  </span>
                </div>
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-200">
                  <span className="text-slate-500 block">Verbal</span>
                  <span className="text-base font-bold text-slate-900">
                    {inspectAttempt.attempt.roundScores.verbalAbility ?? 0}/100
                  </span>
                </div>
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-200">
                  <span className="text-slate-500 block">Stories</span>
                  <span className="text-base font-bold text-slate-900">
                    {inspectAttempt.attempt.roundScores.storytelling}/100
                  </span>
                </div>
              </div>

              <AnswerReviewList
                responses={Object.values(inspectAttempt.attempt.responses)}
                assessment={
                  assessments.find(
                    (a) => a.id === inspectAttempt.attempt.assessmentId
                  ) ?? null
                }
              />
            </div>
          </div>
        </div>
      )}

      {inspectAssessment && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[85vh] flex flex-col shadow-xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                  Admin Read-Only Preview (Does not affect student progress)
                </span>
                <h3 className="text-lg font-bold text-slate-900">
                  {inspectAssessment.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectAssessment(null)}
                className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
                aria-label="Close Preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              <div>
                <h4 className="font-bold text-slate-900 text-sm mb-2">
                  Round 1: Sentence Reading ({inspectAssessment.rounds.sentenceReading.length})
                </h4>
                <ol className="list-decimal pl-5 space-y-1 text-slate-700">
                  {inspectAssessment.rounds.sentenceReading.map((q) => (
                    <li key={q.id}>{q.text}</li>
                  ))}
                </ol>
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm mb-2">
                  Round 2: Sentence Repeating ({inspectAssessment.rounds.sentenceRepeating.length})
                </h4>
                <ol className="list-decimal pl-5 space-y-1 text-slate-700">
                  {inspectAssessment.rounds.sentenceRepeating.map((q) => (
                    <li key={q.id}>{q.text}</li>
                  ))}
                </ol>
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm mb-2">
                  Round 3: JAM Topics ({inspectAssessment.rounds.jam.length})
                </h4>
                <ol className="list-decimal pl-5 space-y-1 text-slate-700">
                  {inspectAssessment.rounds.jam.map((q) => (
                    <li key={q.id}>{q.text}</li>
                  ))}
                </ol>
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm mb-2">
                  Round 4: Storytelling & MCQs (
                  {(
                    inspectAssessment.rounds.stories ?? [
                      inspectAssessment.rounds.storytelling,
                    ]
                  ).length}{' '}
                  Stories)
                </h4>
                <div className="space-y-4">
                  {(
                    inspectAssessment.rounds.stories ?? [
                      inspectAssessment.rounds.storytelling,
                    ]
                  ).map((st, sIdx) => (
                    <div
                      key={st.id}
                      className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2.5"
                    >
                      <span className="font-bold text-indigo-700 block">
                        Story {sIdx + 1}
                      </span>
                      <p className="text-slate-700 leading-relaxed">{st.text}</p>
                      <div className="space-y-1.5">
                        {st.mcqs?.map((m, i) => (
                          <div
                            key={m.id}
                            className="p-2.5 rounded-lg border border-slate-200 bg-white"
                          >
                            <p className="font-semibold text-slate-900">
                              Q{i + 1}: {m.question}
                            </p>
                            <p className="text-emerald-700 mt-0.5">
                              Answer: {m.options[m.correctIndex]}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {undoToast && (
        <div
          className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white rounded-2xl shadow-xl border border-slate-700 px-5 py-4 flex items-center gap-4 max-w-md"
          role="status"
          aria-live="polite"
        >
          <div className="space-y-0.5">
            <p className="text-sm font-semibold">{undoToast.message}</p>
            <p className="text-xs text-slate-300">
              Confirming in {undoToast.secondsLeft}s...
            </p>
          </div>
          <button
            type="button"
            onClick={handleUndoAction}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shrink-0 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Undo ({undoToast.secondsLeft}s)
          </button>
        </div>
      )}
    </div>
  );
}
