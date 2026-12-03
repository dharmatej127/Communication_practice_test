'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  History,
  Info,
  LayoutGrid,
  List,
  Play,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import Header from '@/components/dashboard/Header';
import {
  clearStudentData,
  exportStudentBackup,
  getAssessmentDisplayStatus,
  getAssessments,
  getCurrentStudent,
  getStudentAttempts,
  importStudentBackup,
} from '@/lib/storage/local';
import {
  Assessment,
  AssessmentAttempt,
  AssessmentDisplayStatus,
  Student,
} from '@/types';

type FilterTab = 'all' | 'available' | 'in_progress' | 'completed' | 'history';

const STATUS_STYLES: Record<AssessmentDisplayStatus, string> = {
  New: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Available: 'bg-blue-50 text-blue-700 border-blue-200',
  'In Progress': 'bg-amber-50 text-amber-700 border-amber-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Expired: 'bg-slate-100 text-slate-500 border-slate-200',
};

export default function DashboardClient() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [student, setStudent] = useState<Student | null>(null);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [attempts, setAttempts] = useState<AssessmentAttempt[]>([]);
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  useEffect(() => {
    const current = getCurrentStudent();
    if (!current) {
      router.replace('/');
      return;
    }
    setStudent(current);
    setAssessments(getAssessments().filter((a) => a.isPublished));
    setAttempts(getStudentAttempts(current.id));
  }, [router]);

  const enrichedAssessments = useMemo(() => {
    if (!student) return [];
    return assessments
      .map((a) => ({
        assessment: a,
        status: getAssessmentDisplayStatus(a, student.id),
      }))
      .sort((x, y) => x.assessment.number - y.assessment.number);
  }, [assessments, student]);

  const stats = useMemo(() => {
    const availableCount = enrichedAssessments.filter(
      (item) => item.status === 'New' || item.status === 'Available' || item.status === 'In Progress'
    ).length;
    const completedUnique = new Set(attempts.map((a) => a.assessmentId)).size;
    const totalAttempts = attempts.length;
    const avgScore =
      totalAttempts > 0
        ? (
            attempts.reduce((sum, a) => sum + a.overallScore, 0) / totalAttempts
          ).toFixed(1)
        : '0.0';

    return { availableCount, completedUnique, totalAttempts, avgScore };
  }, [enrichedAssessments, attempts]);

  const filteredAssessments = useMemo(() => {
    return enrichedAssessments.filter(({ status }) => {
      if (activeTab === 'available') {
        return status === 'New' || status === 'Available';
      }
      if (activeTab === 'in_progress') return status === 'In Progress';
      if (activeTab === 'completed') return status === 'Completed';
      return true;
    });
  }, [enrichedAssessments, activeTab]);

  const handleExportBackup = () => {
    if (!student) return;
    const data = exportStudentBackup(student.id);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${student.name.toLowerCase().replace(/\s+/g, '_')}_assessment_backup.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBannerMsg('Local progress backup downloaded.');
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importStudentBackup(String(reader.result || ''));
      setBannerMsg(res.message);
      if (res.success) {
        const current = getCurrentStudent();
        if (current) {
          setStudent(current);
          setAttempts(getStudentAttempts(current.id));
        }
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleClearData = async () => {
    if (!student) return;
    await clearStudentData(student.id);
    setAttempts([]);
    setShowClearConfirm(false);
    setBannerMsg('All local assessment progress and recordings cleared.');
  };

  if (!student) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500 text-sm">
        Loading student dashboard...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header student={student} />

      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 space-y-8 flex-1">
        {/* Welcome Banner */}
        <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Welcome back, {student.name}
            </h1>
            <p className="text-slate-600 mt-1 text-sm sm:text-base">
              Your daily communication practice starts here.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportBackup}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 shadow-xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export Backup
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 shadow-xs cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Import Backup
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportBackup}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => setShowClearConfirm(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-red-200 hover:bg-red-50 text-xs font-semibold text-red-600 shadow-xs cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear My Data
            </button>
          </div>
        </section>

        {bannerMsg && (
          <div className="bg-blue-50 border border-blue-200 text-blue-800 px-4 py-3 rounded-xl text-sm flex items-center justify-between">
            <span>{bannerMsg}</span>
            <button
              type="button"
              onClick={() => setBannerMsg(null)}
              className="text-xs font-semibold underline ml-4 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Local Storage Notice */}
        <div className="bg-white/80 border border-slate-200 rounded-xl px-4 py-3 flex items-start gap-2.5 text-xs text-slate-600">
          <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
          <span>
            <strong>Browser-Local Storage:</strong> All your recordings,
            transcriptions, and scores are stored locally on this browser and
            device. They do not automatically sync across devices or share with
            other students. Use <strong>Export Backup</strong> to transfer your
            progress.
          </span>
        </div>

        {/* Statistics */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Available
              </span>
              <BookOpen className="w-4 h-4 text-blue-600" />
            </div>
            <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2">
              {stats.availableCount}
            </p>
            <p className="text-xs text-slate-500 mt-1">Active mock tests</p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Completed
              </span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2">
              {stats.completedUnique}
            </p>
            <p className="text-xs text-slate-500 mt-1">Unique assessments</p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Total Attempts
              </span>
              <History className="w-4 h-4 text-indigo-600" />
            </div>
            <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2">
              {stats.totalAttempts}
            </p>
            <p className="text-xs text-slate-500 mt-1">Submitted sessions</p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Average Score
              </span>
              <Award className="w-4 h-4 text-amber-600" />
            </div>
            <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2">
              {stats.avgScore}%
            </p>
            <p className="text-xs text-slate-500 mt-1">Communication score</p>
          </div>
        </section>

        {/* Filter Tabs & View Mode Toggle */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  ['all', 'All Assessments'],
                  ['available', 'Available / New'],
                  ['in_progress', 'In Progress'],
                  ['completed', 'Completed'],
                  ['history', `Attempt History (${attempts.length})`],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key)}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                    activeTab === key
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {activeTab !== 'history' && (
              <div className="inline-flex items-center rounded-xl bg-white border border-slate-200 p-1 shadow-xs">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    viewMode === 'grid'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                  aria-label="Grid view"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  Grid
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    viewMode === 'list'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                  aria-label="List view"
                >
                  <List className="w-3.5 h-3.5" />
                  List
                </button>
              </div>
            )}
          </div>

          {activeTab === 'history' ? (
            <div className="space-y-3">
              {attempts.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500 text-sm">
                  You have not completed any assessments yet. Start your first
                  mock test to see your history here!
                </div>
              ) : (
                attempts.map((att) => (
                  <div
                    key={att.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
                  >
                    <div>
                      <h3 className="font-bold text-slate-900">
                        {att.assessmentTitle}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1">
                        Completed on{' '}
                        {new Date(att.completedAt).toLocaleString()}
                      </p>
                      <div className="flex flex-wrap gap-3 mt-2 text-xs text-slate-600">
                        <span>Reading: {att.roundScores.sentenceReading}%</span>
                        <span>
                          Repeating: {att.roundScores.sentenceRepeating}%
                        </span>
                        <span>JAM: {att.roundScores.jam}%</span>
                        <span>
                          Verbal: {att.roundScores.verbalAbility ?? 0}%
                        </span>
                        <span>Stories: {att.roundScores.storytelling}%</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <span className="text-xs text-slate-400 block">
                          Overall
                        </span>
                        <span className="text-xl font-bold text-blue-600">
                          {att.overallScore}%
                        </span>
                      </div>
                      <Link
                        href={`/results?attemptId=${encodeURIComponent(att.id)}`}
                        className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
                      >
                        View Report
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : filteredAssessments.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm font-medium text-slate-600">
              {assessments.length === 0
                ? 'No assessments are published right now.'
                : 'No assessments found in this filter.'}
            </div>
          ) : (
            <div
              className={
                viewMode === 'grid'
                  ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5'
                  : 'flex flex-col gap-3'
              }
            >
              {filteredAssessments.map(({ assessment, status }) => {
                const totalQuestions =
                  assessment.rounds.sentenceReading.length +
                  assessment.rounds.sentenceRepeating.length +
                  assessment.rounds.jam.length +
                  (assessment.rounds.verbalAbility?.length ?? 34) +
                  (assessment.rounds.stories?.length ?? 5);

                const latestAttempt = attempts.find(
                  (a) => a.assessmentId === assessment.id
                );

                if (viewMode === 'list') {
                  return (
                    <div
                      key={assessment.id}
                      className="bg-white rounded-2xl border border-slate-200 p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs hover:shadow-md transition-shadow"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                            Mock #{String(assessment.number).padStart(2, '0')}
                          </span>
                          <span
                            className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${STATUS_STYLES[status]}`}
                          >
                            {status}
                          </span>
                        </div>
                        <h3 className="font-bold text-slate-900 text-base truncate">
                          {assessment.title}
                        </h3>
                        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-600">
                          <span className="inline-flex items-center gap-1.5">
                            <FileText className="w-3.5 h-3.5 text-slate-400" />
                            Questions: <strong>{totalQuestions}</strong>
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            Duration: <strong>{assessment.durationMinutes}m</strong>
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            Published:{' '}
                            {new Date(assessment.publishedAt).toLocaleDateString()}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            Expires:{' '}
                            {new Date(assessment.expiresAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 sm:w-52">
                        {status === 'Expired' ? (
                          <button
                            type="button"
                            disabled
                            className="w-full py-2.5 px-4 rounded-xl bg-slate-100 text-slate-400 text-xs font-semibold cursor-not-allowed"
                          >
                            Assessment Expired
                          </button>
                        ) : status === 'Completed' && latestAttempt ? (
                          <>
                            <Link
                              href={`/results?attemptId=${encodeURIComponent(latestAttempt.id)}`}
                              className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold text-center transition-colors"
                            >
                              Result ({latestAttempt.overallScore}%)
                            </Link>
                            <Link
                              href={`/assessment?id=${encodeURIComponent(assessment.id)}&retake=1`}
                              className="py-2.5 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                              title="Practice Again"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              Retry
                            </Link>
                          </>
                        ) : (
                          <Link
                            href={`/assessment?id=${encodeURIComponent(assessment.id)}`}
                            className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors"
                          >
                            <Play className="w-3.5 h-3.5" />
                            {status === 'In Progress'
                              ? 'Resume Assessment'
                              : 'Start Assessment'}
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={assessment.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between shadow-xs hover:shadow-md transition-shadow"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                          Mock #{String(assessment.number).padStart(2, '0')}
                        </span>
                        <span
                          className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${STATUS_STYLES[status]}`}
                        >
                          {status}
                        </span>
                      </div>

                      <h3 className="font-bold text-slate-900 text-base leading-snug">
                        {assessment.title}
                      </h3>

                      <div className="mt-4 space-y-2 text-xs text-slate-600">
                        <div className="flex items-center gap-2">
                          <FileText className="w-3.5 h-3.5 text-slate-400" />
                          <span>
                            Questions: <strong>{totalQuestions}</strong> (4
                            Rounds)
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span>
                            Duration:{' '}
                            <strong>{assessment.durationMinutes} Minutes</strong>
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>
                            Published:{' '}
                            {new Date(
                              assessment.publishedAt
                            ).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>
                            Expires:{' '}
                            {new Date(
                              assessment.expiresAt
                            ).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-2">
                      {status === 'Expired' ? (
                        <button
                          type="button"
                          disabled
                          className="w-full py-2.5 px-4 rounded-xl bg-slate-100 text-slate-400 text-xs font-semibold cursor-not-allowed"
                        >
                          Assessment Expired
                        </button>
                      ) : status === 'Completed' && latestAttempt ? (
                        <>
                          <Link
                            href={`/results?attemptId=${encodeURIComponent(latestAttempt.id)}`}
                            className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold text-center transition-colors"
                          >
                            Result ({latestAttempt.overallScore}%)
                          </Link>
                          <Link
                            href={`/assessment?id=${encodeURIComponent(assessment.id)}&retake=1`}
                            className="py-2.5 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                            title="Practice Again"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Retry
                          </Link>
                        </>
                      ) : (
                        <Link
                          href={`/assessment?id=${encodeURIComponent(assessment.id)}`}
                          className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <Play className="w-3.5 h-3.5" />
                          {status === 'In Progress'
                            ? 'Resume Assessment'
                            : 'Start Assessment'}
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {showClearConfirm && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">
              Clear All Local Data for {student.name}?
            </h3>
            <p className="text-sm text-slate-600">
              This will permanently delete all saved assessment progress,
              completed attempt history, and audio recordings for{' '}
              <strong>{student.name}</strong> in this browser.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowClearConfirm(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleClearData}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-sm font-semibold text-white cursor-pointer"
              >
                Yes, Clear My Data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
