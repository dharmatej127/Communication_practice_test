'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Download,
  FileText,
  RotateCcw,
} from 'lucide-react';
import jsPDF from 'jspdf';
import Header from '@/components/dashboard/Header';
import AnswerReviewList from '@/components/results/AnswerReviewList';
import {
  getAssessmentById,
  getCurrentStudent,
  getStudentAttempts,
} from '@/lib/storage/local';
import { Assessment, AssessmentAttempt, Student } from '@/types';

export default function ResultsClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const attemptId = searchParams.get('attemptId') || '';

  const [student, setStudent] = useState<Student | null>(null);
  const [attempt, setAttempt] = useState<AssessmentAttempt | null>(null);
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [showReview, setShowReview] = useState(false);

  useEffect(() => {
    const stu = getCurrentStudent();
    if (!stu) {
      router.replace('/');
      return;
    }
    setStudent(stu);

    const attempts = getStudentAttempts(stu.id);
    const found =
      attempts.find((a) => a.id === attemptId) || attempts[0] || null;
    setAttempt(found);

    if (found) {
      setAssessment(getAssessmentById(found.assessmentId));
    }
  }, [attemptId, router]);

  const handleDownloadPDF = () => {
    if (!student || !attempt) return;
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text('Communication Skills Assessment Report', 14, 22);

    doc.setFontSize(11);
    doc.text(`Student Name: ${student.name}`, 14, 34);
    doc.text(`Assessment: ${attempt.assessmentTitle}`, 14, 41);
    doc.text(
      `Completion Date: ${new Date(attempt.completedAt).toLocaleString()}`,
      14,
      48
    );
    doc.text(`Overall Score: ${attempt.overallScore}%`, 14, 55);

    doc.setFontSize(13);
    doc.text('Round-wise Scores', 14, 68);
    doc.setFontSize(11);
    doc.text(
      `1. Sentence Reading: ${attempt.roundScores.sentenceReading}/100`,
      18,
      77
    );
    doc.text(
      `2. Sentence Repeating: ${attempt.roundScores.sentenceRepeating}/100`,
      18,
      84
    );
    doc.text(`3. JAM Questions: ${attempt.roundScores.jam}/100`, 18, 91);
    doc.text(
      `4. Verbal Ability: ${attempt.roundScores.verbalAbility ?? 0}/100`,
      18,
      98
    );
    doc.text(
      `5. Short Stories: ${attempt.roundScores.storytelling}/100`,
      18,
      105
    );

    let y = 118;
    doc.setFontSize(13);
    doc.text('Key Feedback Highlights', 14, y);
    y += 8;
    doc.setFontSize(10);

    const responses = Object.values(attempt.responses);
    for (const r of responses.slice(0, 12)) {
      if (y > 270) {
        doc.addPage();
        y = 20;
      }
      const line = `[${r.round}] Score: ${r.score}% - ${r.evaluation.feedback}`;
      const split = doc.splitTextToSize(line, 180);
      doc.text(split, 14, y);
      y += split.length * 5 + 3;
    }

    doc.save(
      `${student.name.toLowerCase().replace(/\s+/g, '_')}_${attempt.assessmentId}_result.pdf`
    );
  };

  if (!student) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500 text-sm">
        Loading results...
      </div>
    );
  }

  if (!attempt) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header student={student} />
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4">
          <h1 className="text-xl font-bold text-slate-900">
            No Completed Attempt Found
          </h1>
          <Link
            href="/dashboard"
            className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold"
          >
            Return to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const responses = Object.values(attempt.responses);

  return (
    <div className="min-h-screen flex flex-col">
      <Header student={student} />

      <main className="max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6 flex-1">
        <div className="flex items-center justify-between">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-blue-600"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Link>
        </div>

        {/* Hero Result Card */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Assessment Completed!
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
                {attempt.assessmentTitle}
              </h1>
              <p className="text-sm text-slate-600">
                Student: <strong>{student.name}</strong> • Completed on{' '}
                {new Date(attempt.completedAt).toLocaleString()}
              </p>
            </div>

            <div className="bg-gradient-to-br from-blue-600 to-indigo-600 text-white rounded-2xl px-6 py-5 text-center shrink-0 shadow-sm">
              <Award className="w-6 h-6 mx-auto mb-1 opacity-90" />
              <span className="text-xs uppercase tracking-wider font-semibold opacity-80 block">
                Overall Score
              </span>
              <span className="text-3xl sm:text-4xl font-extrabold">
                {attempt.overallScore}%
              </span>
            </div>
          </div>

          {/* Round-wise Table */}
          <div className="mt-8 overflow-hidden rounded-xl border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                <tr>
                  <th className="px-4 py-3 font-semibold">Section</th>
                  <th className="px-4 py-3 font-semibold text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                <tr>
                  <td className="px-4 py-3 font-medium text-slate-800">
                    Sentence Reading
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-slate-900">
                    {attempt.roundScores.sentenceReading}/100
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-slate-800">
                    Sentence Repeating
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-slate-900">
                    {attempt.roundScores.sentenceRepeating}/100
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-slate-800">
                    JAM Questions
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-slate-900">
                    {attempt.roundScores.jam}/100
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-slate-800">
                    Verbal Ability
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-slate-900">
                    {attempt.roundScores.verbalAbility ?? 0}/100
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-slate-800">
                    Short Stories
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-slate-900">
                    {attempt.roundScores.storytelling}/100
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Clean Action Buttons (Combined Review & Transcriptions) */}
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleDownloadPDF}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Download Result as PDF
            </button>
            <button
              type="button"
              onClick={() => setShowReview((v) => !v)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              {showReview ? 'Hide Answer Review' : 'Review My Answers'}
            </button>
            <Link
              href={`/assessment?id=${encodeURIComponent(attempt.assessmentId)}&retake=1`}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold"
            >
              <RotateCcw className="w-4 h-4" />
              Practice Again
            </Link>
          </div>
        </section>

        {/* Combined Review: Question + Student Answer/Transcription + Review & Improvements */}
        {showReview && (
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">
              Answer &amp; Transcription Review ({responses.length} items)
            </h2>
            <AnswerReviewList responses={responses} assessment={assessment} />
          </section>
        )}
      </main>
    </div>
  );
}
