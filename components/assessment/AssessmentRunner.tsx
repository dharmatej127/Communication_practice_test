'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import TopProgressBar from '@/components/assessment/TopProgressBar';
import Round1Reading from '@/components/assessment/Round1Reading';
import Round2Repeating from '@/components/assessment/Round2Repeating';
import Round3Jam from '@/components/assessment/Round3Jam';
import Round4VerbalAbility from '@/components/assessment/Round4VerbalAbility';
import Round5Storytelling from '@/components/assessment/Round5Storytelling';
import { createVerbalQuestionsForAssessment } from '@/lib/question-generator/seed-verbal';
import {
  clearProgress,
  getAdminSettings,
  getAssessmentById,
  getCurrentStudent,
  getProgress,
  saveAttempt,
  saveProgress,
} from '@/lib/storage/local';
import { saveAudioRecording } from '@/lib/storage/indexeddb';
import { computeRoundScores } from '@/lib/scoring/deterministic';
import {
  AIProvider,
  Assessment,
  AssessmentAttempt,
  AssessmentProgress,
  EvaluationResult,
  Question,
  QuestionResponse,
  Student,
} from '@/types';

export default function AssessmentRunner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const assessmentId = searchParams.get('id') || '';
  const isRetake = searchParams.get('retake') === '1';

  const [student, setStudent] = useState<Student | null>(null);
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [progress, setProgress] = useState<AssessmentProgress | null>(null);
  const [aiProvider, setAiProvider] = useState<AIProvider>('gemini');
  const [notFoundError, setNotFoundError] = useState(false);

  useEffect(() => {
    const stu = getCurrentStudent();
    if (!stu) {
      router.replace('/');
      return;
    }
    setStudent(stu);

    const settings = getAdminSettings();
    setAiProvider(settings.aiProvider);

    const found = getAssessmentById(assessmentId);
    if (!found) {
      setNotFoundError(true);
      return;
    }
    setAssessment(found);

    if (isRetake) {
      clearProgress(stu.id, found.id);
    }

    const existing = isRetake ? null : getProgress(stu.id, found.id);
    if (existing && existing.status !== 'completed') {
      setProgress(existing);
    } else {
      const fresh: AssessmentProgress = {
        studentId: stu.id,
        assessmentId: found.id,
        currentRound: 'sentence_reading',
        currentQuestionIndex: 0,
        completedRounds: [],
        completedQuestionIds: [],
        remainingSeconds: found.durationMinutes * 60,
        status: 'in_progress',
        startedAt: new Date().toISOString(),
        responses: {},
      };
      saveProgress(fresh);
      setProgress(fresh);
    }
  }, [assessmentId, isRetake, router]);

  // Global assessment countdown timer
  useEffect(() => {
    if (!progress || progress.status === 'completed') return;
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (!prev || prev.status === 'completed') return prev;
        const nextSec = Math.max(0, prev.remainingSeconds - 1);
        const updated = { ...prev, remainingSeconds: nextSec };
        saveProgress(updated);
        return updated;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [progress?.status]);

  const handleSubmitAudioQuestion = useCallback(
    async (
      question: Question,
      payload: {
        blob: Blob;
        durationSec: number;
        mimeType: string;
        transcription: string;
        evaluation: EvaluationResult;
      }
    ) => {
      if (!student || !assessment || !progress) return;

      const audioBlobId = `${student.id}_${assessment.id}_${question.id}`;
      try {
        await saveAudioRecording({
          id: audioBlobId,
          studentId: student.id,
          assessmentId: assessment.id,
          questionId: question.id,
          blob: payload.blob,
          mimeType: payload.mimeType,
          durationSec: payload.durationSec,
          createdAt: new Date().toISOString(),
        });
      } catch {
        // Continue even if IndexedDB quota is full
      }

      const response: QuestionResponse = {
        studentId: student.id,
        assessmentId: assessment.id,
        questionId: question.id,
        round: question.category,
        transcription: payload.transcription,
        audioBlobId,
        audioDurationSec: payload.durationSec,
        evaluation: payload.evaluation,
        score: payload.evaluation.score,
        submittedAt: new Date().toISOString(),
      };

      setProgress((prev) => {
        if (!prev) return prev;
        const completedIds = prev.completedQuestionIds.includes(question.id)
          ? prev.completedQuestionIds
          : [...prev.completedQuestionIds, question.id];
        const updated: AssessmentProgress = {
          ...prev,
          completedQuestionIds: completedIds,
          responses: {
            ...prev.responses,
            [question.id]: response,
          },
        };
        saveProgress(updated);
        return updated;
      });
    },
    [student, assessment, progress]
  );

  const handleNextInRound = useCallback(() => {
    if (!assessment || !progress) return;

    setProgress((prev) => {
      if (!prev) return prev;
      const { currentRound, currentQuestionIndex, completedRounds } = prev;

      if (currentRound === 'sentence_reading') {
        if (currentQuestionIndex + 1 < assessment.rounds.sentenceReading.length) {
          const next = { ...prev, currentQuestionIndex: currentQuestionIndex + 1 };
          saveProgress(next);
          return next;
        }
        const next: AssessmentProgress = {
          ...prev,
          currentRound: 'sentence_repeating',
          currentQuestionIndex: 0,
          completedRounds: [...new Set([...completedRounds, 'sentence_reading'])] as AssessmentProgress['completedRounds'],
        };
        saveProgress(next);
        return next;
      }

      if (currentRound === 'sentence_repeating') {
        if (currentQuestionIndex + 1 < assessment.rounds.sentenceRepeating.length) {
          const next = { ...prev, currentQuestionIndex: currentQuestionIndex + 1 };
          saveProgress(next);
          return next;
        }
        const next: AssessmentProgress = {
          ...prev,
          currentRound: 'jam',
          currentQuestionIndex: 0,
          completedRounds: [...new Set([...completedRounds, 'sentence_repeating'])] as AssessmentProgress['completedRounds'],
        };
        saveProgress(next);
        return next;
      }

      if (currentRound === 'jam') {
        if (currentQuestionIndex + 1 < assessment.rounds.jam.length) {
          const next = { ...prev, currentQuestionIndex: currentQuestionIndex + 1 };
          saveProgress(next);
          return next;
        }
        const next: AssessmentProgress = {
          ...prev,
          currentRound: 'verbal_ability',
          currentQuestionIndex: 0,
          verbalRemainingSeconds: prev.verbalRemainingSeconds ?? 20 * 60,
          verbalAnswers: prev.verbalAnswers ?? {},
          completedRounds: [...new Set([...completedRounds, 'jam'])] as AssessmentProgress['completedRounds'],
        };
        saveProgress(next);
        return next;
      }

      if (currentRound === 'verbal_ability') {
        const next: AssessmentProgress = {
          ...prev,
          currentRound: 'storytelling',
          currentQuestionIndex: 0,
          completedRounds: [...new Set([...completedRounds, 'verbal_ability'])] as AssessmentProgress['completedRounds'],
        };
        saveProgress(next);
        return next;
      }

      if (currentRound === 'storytelling') {
        const storiesList = assessment.rounds.stories ?? [
          assessment.rounds.storytelling,
        ];
        if (currentQuestionIndex + 1 < storiesList.length) {
          const next = { ...prev, currentQuestionIndex: currentQuestionIndex + 1 };
          saveProgress(next);
          return next;
        }
      }

      return prev;
    });
  }, [assessment, progress]);

  const handleSubmitStory = useCallback(
    async (
      storyQ: Question,
      payload: {
        mcqAnswers: Record<string, number>;
        evaluation: EvaluationResult;
        score: number;
      }
    ) => {
      if (!student || !assessment || !progress) return;
      const storiesList = assessment.rounds.stories ?? [
        assessment.rounds.storytelling,
      ];
      const isLastStory =
        progress.currentQuestionIndex >= storiesList.length - 1;

      const response: QuestionResponse = {
        studentId: student.id,
        assessmentId: assessment.id,
        questionId: storyQ.id,
        round: 'storytelling',
        transcription: '',
        mcqAnswers: payload.mcqAnswers,
        evaluation: payload.evaluation,
        score: payload.score,
        submittedAt: new Date().toISOString(),
      };

      setProgress((prev) => {
        if (!prev) return prev;
        const completedIds = prev.completedQuestionIds.includes(storyQ.id)
          ? prev.completedQuestionIds
          : [...prev.completedQuestionIds, storyQ.id];
        const updated: AssessmentProgress = {
          ...prev,
          completedQuestionIds: completedIds,
          completedRounds: isLastStory
            ? ([...new Set([...prev.completedRounds, 'storytelling'])] as AssessmentProgress['completedRounds'])
            : prev.completedRounds,
          responses: {
            ...prev.responses,
            [storyQ.id]: response,
          },
        };
        saveProgress(updated);
        return updated;
      });
    },
    [student, assessment, progress]
  );

  const handleSaveVerbalAnswer = useCallback(
    (questionId: string, answer: number | string) => {
      setProgress((prev) => {
        if (!prev) return prev;
        const nextAnswers = { ...(prev.verbalAnswers ?? {}), [questionId]: answer };
        const completedIds = prev.completedQuestionIds.includes(questionId)
          ? prev.completedQuestionIds
          : [...prev.completedQuestionIds, questionId];
        const updated: AssessmentProgress = {
          ...prev,
          verbalAnswers: nextAnswers,
          completedQuestionIds: completedIds,
        };
        saveProgress(updated);
        return updated;
      });
    },
    []
  );

  const handleNavigateVerbalIndex = useCallback((index: number) => {
    setProgress((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, currentQuestionIndex: index };
      saveProgress(updated);
      return updated;
    });
  }, []);

  const handleVerbalTimerTick = useCallback((rem: number) => {
    setProgress((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, verbalRemainingSeconds: rem };
      saveProgress(updated);
      return updated;
    });
  }, []);

  const handleSubmitVerbal = useCallback(
    async (payload: {
      answers: Record<string, number | string>;
      evaluation: EvaluationResult;
      score: number;
    }) => {
      if (!student || !assessment) return;
      const verbalId = `${assessment.id}-verbal-summary`;
      const response: QuestionResponse = {
        studentId: student.id,
        assessmentId: assessment.id,
        questionId: verbalId,
        round: 'verbal_ability',
        transcription: '',
        evaluation: payload.evaluation,
        score: payload.score,
        submittedAt: new Date().toISOString(),
      };

      setProgress((prev) => {
        if (!prev) return prev;
        const updated: AssessmentProgress = {
          ...prev,
          verbalAnswers: payload.answers,
          completedRounds: [
            ...new Set([...prev.completedRounds, 'verbal_ability']),
          ] as AssessmentProgress['completedRounds'],
          responses: {
            ...prev.responses,
            [verbalId]: response,
          },
        };
        saveProgress(updated);
        return updated;
      });
    },
    [student, assessment]
  );

  const handleFinishAssessment = useCallback(() => {
    if (!student || !assessment || !progress) return;
    const scores = computeRoundScores(progress);
    const attemptId = `att_${student.id}_${assessment.id}_${Date.now()}`;

    const attempt: AssessmentAttempt = {
      id: attemptId,
      studentId: student.id,
      assessmentId: assessment.id,
      assessmentTitle: assessment.title,
      completedAt: new Date().toISOString(),
      roundScores: {
        sentenceReading: scores.sentenceReading,
        sentenceRepeating: scores.sentenceRepeating,
        jam: scores.jam,
        verbalAbility: scores.verbalAbility,
        storytelling: scores.storytelling,
      },
      overallScore: scores.overallScore,
      responses: progress.responses,
    };

    saveAttempt(attempt);
    saveProgress({
      ...progress,
      status: 'completed',
      completedAt: attempt.completedAt,
    });

    router.push(`/results?attemptId=${encodeURIComponent(attemptId)}`);
  }, [student, assessment, progress, router]);

  if (notFoundError) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center space-y-4">
        <h1 className="text-xl font-bold text-slate-900">
          Assessment Not Found
        </h1>
        <p className="text-sm text-slate-600">
          The requested mock assessment could not be loaded.
        </p>
        <button
          type="button"
          onClick={() => router.push('/dashboard')}
          className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold cursor-pointer"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  if (!student || !assessment || !progress) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500 text-sm">
        Preparing your assessment...
      </div>
    );
  }

  const verbalQuestions =
    assessment.rounds.verbalAbility &&
    assessment.rounds.verbalAbility.length === 34
      ? assessment.rounds.verbalAbility
      : createVerbalQuestionsForAssessment(assessment.id, assessment.number);

  const storiesList = assessment.rounds.stories ?? [
    assessment.rounds.storytelling,
  ];
  const totalActivities =
    assessment.rounds.sentenceReading.length +
    assessment.rounds.sentenceRepeating.length +
    assessment.rounds.jam.length +
    verbalQuestions.length +
    storiesList.length;
  const completionPercent = Math.round(
    (progress.completedQuestionIds.length / totalActivities) * 100
  );

  return (
    <div className="min-h-screen flex flex-col">
      <TopProgressBar
        assessmentTitle={assessment.title}
        currentRound={progress.currentRound}
        completedRounds={progress.completedRounds}
        completionPercent={completionPercent}
        remainingSeconds={progress.remainingSeconds}
      />

      <main className="max-w-3xl w-full mx-auto px-4 sm:px-6 py-8 flex-1">
        {progress.currentRound === 'sentence_reading' && (
          <Round1Reading
            questions={assessment.rounds.sentenceReading}
            currentIndex={progress.currentQuestionIndex}
            responses={progress.responses}
            aiProvider={aiProvider}
            onSubmitQuestion={handleSubmitAudioQuestion}
            onNext={handleNextInRound}
          />
        )}

        {progress.currentRound === 'sentence_repeating' && (
          <Round2Repeating
            questions={assessment.rounds.sentenceRepeating}
            currentIndex={progress.currentQuestionIndex}
            responses={progress.responses}
            aiProvider={aiProvider}
            onSubmitQuestion={handleSubmitAudioQuestion}
            onNext={handleNextInRound}
          />
        )}

        {progress.currentRound === 'jam' && (
          <Round3Jam
            questions={assessment.rounds.jam}
            currentIndex={progress.currentQuestionIndex}
            jamDurationSeconds={assessment.config.jamDurationSeconds}
            responses={progress.responses}
            aiProvider={aiProvider}
            onSubmitQuestion={handleSubmitAudioQuestion}
            onNext={handleNextInRound}
          />
        )}

        {progress.currentRound === 'verbal_ability' && (
          <Round4VerbalAbility
            questions={verbalQuestions}
            currentIndex={progress.currentQuestionIndex}
            savedAnswers={progress.verbalAnswers ?? {}}
            initialRemainingSeconds={progress.verbalRemainingSeconds ?? 20 * 60}
            existingResponse={progress.responses[`${assessment.id}-verbal-summary`]}
            onSaveAnswer={handleSaveVerbalAnswer}
            onNavigateIndex={handleNavigateVerbalIndex}
            onTimerTick={handleVerbalTimerTick}
            onSubmitVerbal={handleSubmitVerbal}
            onProceedToSection5={handleNextInRound}
          />
        )}

        {progress.currentRound === 'storytelling' && (
          <Round5Storytelling
            stories={storiesList}
            currentIndex={progress.currentQuestionIndex}
            responses={progress.responses}
            onSubmitStory={handleSubmitStory}
            onNextStory={handleNextInRound}
            onFinishAssessment={handleFinishAssessment}
          />
        )}
      </main>
    </div>
  );
}
