'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  FileText,
  Loader2,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Square,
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
  const [replacingDupId, setReplacingDupId] = useState<string | null>(null);
  const [selectedDupIds, setSelectedDupIds] = useState<Set<string>>(new Set());
  const [selectedAssessmentIds, setSelectedAssessmentIds] = useState<Set<string>>(
    new Set()
  );
  const [bulkReplacing, setBulkReplacing] = useState(false);
  const stopBulkReplaceRef = useRef(false);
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

      setPreviewAssessment({ ...data.assessment, isPublished: false });
      setStatusMsg(
        `Preview ready (generated via ${data.providerUsed}). Review and add it (starts Hidden by default).`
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
    const target = assessments.find((a) => a.id === id);
    const updated = assessments.map((a) =>
      a.id === id ? { ...a, isPublished: !a.isPublished } : a
    );
    setAssessments(updated);
    saveAssessments(updated);
    if (target) {
      setStatusMsg(
        target.isPublished
          ? `Hid "${target.title}" from the student side.`
          : `Unhid "${target.title}" — now visible on the student side.`
      );
    }
  };

  const toggleAssessmentSelection = (id: string) => {
    setSelectedAssessmentIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllAssessments = () => {
    if (selectedAssessmentIds.size === assessments.length) {
      setSelectedAssessmentIds(new Set());
    } else {
      setSelectedAssessmentIds(new Set(assessments.map((a) => a.id)));
    }
  };

  const handleBulkSetVisibility = (makeVisible: boolean) => {
    if (selectedAssessmentIds.size === 0) return;
    let changed = 0;
    const updated = assessments.map((a) => {
      if (!selectedAssessmentIds.has(a.id)) return a;
      changed += 1;
      return { ...a, isPublished: makeVisible };
    });
    setAssessments(updated);
    saveAssessments(updated);
    setStatusMsg(
      makeVisible
        ? `Unhid ${changed} selected assessment(s) — now displayed on the student side.`
        : `Hid ${changed} selected assessment(s) — hidden from the student side.`
    );
  };

  const handleDeleteAssessment = (id: string) => {
    const previousAssessments = [...assessments];
    const updated = assessments.filter((a) => a.id !== id);
    setAssessments(updated);
    saveAssessments(updated);
    setSelectedAssessmentIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    startUndoCountdown({
      message: 'This assessment will be deleted.',
      type: 'delete',
      previousAssessments,
    });
  };

  const handleRunDuplicateCheck = () => {
    const report = findDuplicatesInLibrary(assessments, 0.78);
    setDuplicates(report);
    setSelectedDupIds(new Set());
  };

  const toggleDupSelection = (id: string) => {
    setSelectedDupIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllDups = () => {
    if (!duplicates) return;
    if (selectedDupIds.size === duplicates.length) {
      setSelectedDupIds(new Set());
    } else {
      setSelectedDupIds(new Set(duplicates.map((d) => d.id)));
    }
  };

  const handleStaySelected = () => {
    if (!duplicates || selectedDupIds.size === 0) return;
    const count = selectedDupIds.size;
    setDuplicates((prev) =>
      prev ? prev.filter((item) => !selectedDupIds.has(item.id)) : null
    );
    setSelectedDupIds(new Set());
    setStatusMsg(`Kept ${count} selected duplicate item(s) unchanged (Stay All).`);
  };

  const handleStopBulkReplace = () => {
    stopBulkReplaceRef.current = true;
  };

  const handleReplaceSelected = async () => {
    if (!duplicates || selectedDupIds.size === 0 || bulkReplacing) return;
    setBulkReplacing(true);
    stopBulkReplaceRef.current = false;
    const targets = duplicates.filter((d) => selectedDupIds.has(d.id));
    let workingAssessments = [...assessments];
    let replacedCount = 0;

    try {
      for (const dup of targets) {
        if (stopBulkReplaceRef.current) {
          break;
        }
        setReplacingDupId(dup.id);
        const existingTexts = workingAssessments.flatMap((a) => [
          ...a.rounds.sentenceReading.map((q) => q.text),
          ...a.rounds.sentenceRepeating.map((q) => q.text),
          ...a.rounds.jam.map((q) => q.text),
          ...(a.rounds.stories ?? [a.rounds.storytelling]).map((s) => s.text),
        ]);

        const res = await fetch('/api/replace-question', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            categoryKey: dup.categoryKey,
            duplicateText: dup.questionB,
            existingTexts,
            provider: settings?.aiProvider,
          }),
        });

        const data = (await res.json()) as {
          text?: string;
          mcqs?: Array<{
            question: string;
            options: [string, string, string, string];
            correctIndex: number;
            explanation: string;
          }>;
        };

        if (!res.ok || !data.text) continue;

        workingAssessments = workingAssessments.map((a) => {
          if (a.id !== dup.assessmentBId) return a;
          const r = { ...a.rounds };

          if (dup.categoryKey === 'sentence_reading') {
            r.sentenceReading = r.sentenceReading.map((q) =>
              q.id === dup.questionIdB ? { ...q, text: data.text! } : q
            );
          } else if (dup.categoryKey === 'sentence_repeating') {
            r.sentenceRepeating = r.sentenceRepeating.map((q) =>
              q.id === dup.questionIdB ? { ...q, text: data.text! } : q
            );
          } else if (dup.categoryKey === 'jam') {
            r.jam = r.jam.map((q) =>
              q.id === dup.questionIdB ? { ...q, text: data.text! } : q
            );
          } else if (dup.categoryKey === 'storytelling') {
            const newMcqs = (data.mcqs ?? []).map((m, idx) => ({
              id: `${dup.questionIdB}-mcq-${idx + 1}`,
              question: m.question,
              options: m.options,
              correctIndex: Number(m.correctIndex) || 0,
              explanation: m.explanation || '',
            }));
            const currentStories = r.stories ?? [r.storytelling];
            const nextStories = currentStories.map((st) =>
              st.id === dup.questionIdB
                ? {
                    ...st,
                    text: data.text!,
                    mcqs: newMcqs.length > 0 ? newMcqs : st.mcqs,
                  }
                : st
            );
            r.stories = nextStories;
            if (r.storytelling.id === dup.questionIdB) {
              r.storytelling = nextStories[0];
            }
          }
          return { ...a, rounds: r };
        });

        replacedCount += 1;

        // Immediately update assessments, duplicates list, and selected count after each replacement
        setAssessments(workingAssessments);
        saveAssessments(workingAssessments);
        setDuplicates((prev) =>
          prev ? prev.filter((item) => item.id !== dup.id) : null
        );
        setSelectedDupIds((prev) => {
          const next = new Set(prev);
          next.delete(dup.id);
          return next;
        });
      }

      setStatusMsg(
        stopBulkReplaceRef.current
          ? `Stopped after replacing ${replacedCount} duplicate item(s).`
          : `Replaced ${replacedCount} selected duplicate item(s) with new generated content.`
      );
    } catch {
      setStatusMsg('Network error during bulk replacement.');
    } finally {
      setReplacingDupId(null);
      setBulkReplacing(false);
      stopBulkReplaceRef.current = false;
    }
  };

  const handleStayDuplicate = (dup: DuplicateReportItem) => {
    setDuplicates((prev) =>
      prev ? prev.filter((item) => item.id !== dup.id) : null
    );
    setStatusMsg(
      `Kept existing ${dup.category} in ${dup.assessmentB} (Stay).`
    );
  };

  const handleReplaceDuplicate = async (dup: DuplicateReportItem) => {
    if (replacingDupId) return;
    setReplacingDupId(dup.id);
    try {
      const existingTexts = assessments.flatMap((a) => [
        ...a.rounds.sentenceReading.map((q) => q.text),
        ...a.rounds.sentenceRepeating.map((q) => q.text),
        ...a.rounds.jam.map((q) => q.text),
        ...(a.rounds.stories ?? [a.rounds.storytelling]).map((s) => s.text),
      ]);

      const res = await fetch('/api/replace-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          categoryKey: dup.categoryKey,
          duplicateText: dup.questionB,
          existingTexts,
          provider: settings?.aiProvider,
        }),
      });

      const data = (await res.json()) as {
        text?: string;
        mcqs?: Array<{
          question: string;
          options: [string, string, string, string];
          correctIndex: number;
          explanation: string;
        }>;
        providerUsed?: string;
      };

      if (!res.ok || !data.text) {
        setStatusMsg('Could not generate a replacement right now.');
        return;
      }

      const updatedAssessments = assessments.map((a) => {
        if (a.id !== dup.assessmentBId) return a;
        const r = { ...a.rounds };

        if (dup.categoryKey === 'sentence_reading') {
          r.sentenceReading = r.sentenceReading.map((q) =>
            q.id === dup.questionIdB ? { ...q, text: data.text! } : q
          );
        } else if (dup.categoryKey === 'sentence_repeating') {
          r.sentenceRepeating = r.sentenceRepeating.map((q) =>
            q.id === dup.questionIdB ? { ...q, text: data.text! } : q
          );
        } else if (dup.categoryKey === 'jam') {
          r.jam = r.jam.map((q) =>
            q.id === dup.questionIdB ? { ...q, text: data.text! } : q
          );
        } else if (dup.categoryKey === 'storytelling') {
          const newMcqs = (data.mcqs ?? []).map((m, idx) => ({
            id: `${dup.questionIdB}-mcq-${idx + 1}`,
            question: m.question,
            options: m.options,
            correctIndex: Number(m.correctIndex) || 0,
            explanation: m.explanation || '',
          }));

          const currentStories = r.stories ?? [r.storytelling];
          const nextStories = currentStories.map((st) =>
            st.id === dup.questionIdB
              ? {
                  ...st,
                  text: data.text!,
                  mcqs: newMcqs.length > 0 ? newMcqs : st.mcqs,
                }
              : st
          );
          r.stories = nextStories;
          if (r.storytelling.id === dup.questionIdB) {
            r.storytelling = nextStories[0];
          }
        }

        return { ...a, rounds: r };
      });

      setAssessments(updatedAssessments);
      saveAssessments(updatedAssessments);

      // Re-run duplicate check or remove resolved item
      setDuplicates((prev) =>
        prev ? prev.filter((item) => item.id !== dup.id) : null
      );
      setStatusMsg(
        `Replaced duplicate ${dup.category} in ${dup.assessmentB} (${data.providerUsed ?? 'AI'}).`
      );
    } catch {
      setStatusMsg('Network error while replacing duplicate.');
    } finally {
      setReplacingDupId(null);
    }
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
                      Assessment Preview (Hidden by Default)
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
                      Add Assessment (Hidden)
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

            {assessments.length > 0 && (() => {
              const selectedAssessments = assessments.filter((a) =>
                selectedAssessmentIds.has(a.id)
              );
              const selectedCount = selectedAssessments.length;
              const hiddenTotal = assessments.filter((a) => !a.isPublished).length;
              const visibleTotal = assessments.length - hiddenTotal;
              const anySelectedHidden = selectedAssessments.some(
                (a) => !a.isPublished
              );
              const anySelectedVisible = selectedAssessments.some(
                (a) => a.isPublished
              );

              return (
                <div className="bg-white rounded-2xl border border-slate-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-4">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={
                          assessments.length > 0 &&
                          selectedAssessmentIds.size === assessments.length
                        }
                        onChange={toggleSelectAllAssessments}
                        className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                      />
                      Select All ({assessments.length})
                    </label>
                    <span className="text-xs text-slate-500">
                      {selectedCount} selected &bull; {hiddenTotal} hidden,{' '}
                      {visibleTotal} visible
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {selectedCount === 0 ? (
                      <>
                        <button
                          type="button"
                          disabled
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 text-slate-400 text-xs font-semibold cursor-not-allowed"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Unhide All (0)
                        </button>
                        <button
                          type="button"
                          disabled
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-400 text-xs font-semibold cursor-not-allowed"
                        >
                          <EyeOff className="w-3.5 h-3.5" />
                          Hide All (0)
                        </button>
                      </>
                    ) : (
                      <>
                        {anySelectedHidden && (
                          <button
                            type="button"
                            onClick={() => handleBulkSetVisibility(true)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Unhide All ({selectedCount})
                          </button>
                        )}
                        {anySelectedVisible && (
                          <button
                            type="button"
                            onClick={() => handleBulkSetVisibility(false)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                          >
                            <EyeOff className="w-3.5 h-3.5" />
                            Hide All ({selectedCount})
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })()}

            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                    <tr>
                      <th className="px-4 py-3 w-10">
                        <input
                          type="checkbox"
                          checked={
                            assessments.length > 0 &&
                            selectedAssessmentIds.size === assessments.length
                          }
                          onChange={toggleSelectAllAssessments}
                          aria-label="Select all assessments"
                          className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                        />
                      </th>
                      <th className="px-3 py-3">#</th>
                      <th className="px-4 py-3">Assessment Title</th>
                      <th className="px-4 py-3">Published</th>
                      <th className="px-4 py-3">Expires</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {assessments.map((a) => {
                      const isSelected = selectedAssessmentIds.has(a.id);
                      return (
                        <tr
                          key={a.id}
                          className={isSelected ? 'bg-blue-50/50' : ''}
                        >
                          <td className="px-4 py-3">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleAssessmentSelection(a.id)}
                              aria-label={`Select ${a.title}`}
                              className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                            />
                          </td>
                          <td className="px-3 py-3 font-bold text-slate-500">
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
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                a.isPublished
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {a.isPublished ? 'Published' : 'Hidden'}
                            </span>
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
                                <FileText className="w-3.5 h-3.5" />
                                Open
                              </button>
                              <button
                                type="button"
                                onClick={() => handleTogglePublish(a.id)}
                                title={
                                  a.isPublished
                                    ? 'Visible to students — click to Hide'
                                    : 'Hidden from students — click to Unhide'
                                }
                                aria-label={
                                  a.isPublished
                                    ? `Hide ${a.title}`
                                    : `Unhide ${a.title}`
                                }
                                className={`inline-flex items-center justify-center p-1.5 rounded-lg border transition-colors cursor-pointer ${
                                  a.isPublished
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                    : 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100 hover:text-slate-700'
                                }`}
                              >
                                {a.isPublished ? (
                                  <Eye className="w-4 h-4" />
                                ) : (
                                  <EyeOff className="w-4 h-4" />
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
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
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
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

              {duplicates && duplicates.length > 0 && (
                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={bulkReplacing || Boolean(replacingDupId)}
                      checked={selectedDupIds.size === duplicates.length}
                      onChange={toggleSelectAllDups}
                      className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                    />
                    Select All ({duplicates.length})
                  </label>

                  <div className="flex items-center gap-2">
                    {bulkReplacing ? (
                      <>
                        <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Replacing ({selectedDupIds.size} left)...
                        </span>
                        <button
                          type="button"
                          onClick={handleStopBulkReplace}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer shadow-xs"
                        >
                          <Square className="w-3 h-3 fill-current" />
                          Stop
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled={selectedDupIds.size === 0 || Boolean(replacingDupId)}
                          onClick={handleReplaceSelected}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold cursor-pointer disabled:cursor-not-allowed"
                        >
                          Replace All ({selectedDupIds.size})
                        </button>
                        <button
                          type="button"
                          disabled={selectedDupIds.size === 0 || Boolean(replacingDupId)}
                          onClick={handleStaySelected}
                          className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-700 text-xs font-semibold cursor-pointer disabled:cursor-not-allowed"
                        >
                          Stay All ({selectedDupIds.size})
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}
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
                    {duplicates.map((d) => {
                      const isReplacing = replacingDupId === d.id;
                      const isChecked = selectedDupIds.has(d.id);
                      return (
                        <div
                          key={d.id}
                          className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                            isChecked
                              ? 'bg-blue-50/70 border-blue-300'
                              : 'bg-amber-50 border-amber-200'
                          }`}
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <input
                              type="checkbox"
                              disabled={bulkReplacing || Boolean(replacingDupId)}
                              checked={isChecked}
                              onChange={() => toggleDupSelection(d.id)}
                              className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                              aria-label={`Select duplicate ${d.assessmentB}`}
                            />
                            <div className="space-y-1 min-w-0">
                              <div>
                                <strong>
                                  {d.category} ({Math.round(d.similarity * 100)}%
                                  match):
                                </strong>{' '}
                                {d.assessmentA} vs {d.assessmentB}
                              </div>
                              <p className="text-slate-600 line-clamp-2">
                                &ldquo;{d.questionB}&rdquo;
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={Boolean(replacingDupId)}
                              onClick={() => handleReplaceDuplicate(d)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                            >
                              {isReplacing ? (
                                <>
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  Replacing...
                                </>
                              ) : (
                                'Replace'
                              )}
                            </button>
                            <button
                              type="button"
                              disabled={Boolean(replacingDupId)}
                              onClick={() => handleStayDuplicate(d)}
                              className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-700 text-xs font-semibold cursor-pointer"
                            >
                              Stay
                            </button>
                          </div>
                        </div>
                      );
                    })}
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
