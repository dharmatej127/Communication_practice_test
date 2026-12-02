'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Headphones,
  XCircle,
} from 'lucide-react';
import { useAudioPlayer } from '@/hooks/useAudioPlayer';
import { scoreComprehensionMCQs } from '@/lib/scoring/deterministic';
import { EvaluationResult, Question, QuestionResponse } from '@/types';

interface Round4StorytellingProps {
  stories: Question[];
  currentIndex: number;
  responses: Record<string, QuestionResponse>;
  onSubmitStory: (
    story: Question,
    payload: {
      mcqAnswers: Record<string, number>;
      evaluation: EvaluationResult;
      score: number;
    }
  ) => Promise<void>;
  onNextStory: () => void;
  onFinishAssessment: () => void;
}

export default function Round4Storytelling({
  stories,
  currentIndex,
  responses,
  onSubmitStory,
  onNextStory,
  onFinishAssessment,
}: Round4StorytellingProps) {
  const storyQuestion = stories[currentIndex];
  const existingResponse = storyQuestion
    ? responses[storyQuestion.id]
    : undefined;

  const {
    isPlaying,
    isLoading,
    error: audioError,
    accent,
    setAccent,
    playText,
    stop,
  } = useAudioPlayer();

  const [playCount, setPlayCount] = useState(0);
  const [hasFinishedStory, setHasFinishedStory] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState<
    Record<string, number>
  >(existingResponse?.mcqAnswers ?? {});

  const lastStoryIdRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (lastStoryIdRef.current === storyQuestion?.id) return;
    lastStoryIdRef.current = storyQuestion?.id;

    stop();
    setPlayCount(existingResponse ? 1 : 0);
    setHasFinishedStory(Boolean(existingResponse));
    setSelectedAnswers(existingResponse?.mcqAnswers ?? {});
  }, [storyQuestion?.id, existingResponse, stop]);

  useEffect(() => {
    return () => stop();
  }, [stop]);

  if (!storyQuestion) return null;

  const mcqs = storyQuestion.mcqs ?? [];
  const canPlayOnce = playCount === 0 && !existingResponse;
  const isLastStory = currentIndex === stories.length - 1;

  const handlePlayStory = () => {
    if (!canPlayOnce || isPlaying || isLoading) return;
    playText(storyQuestion.text, () => {
      setPlayCount(1);
      setHasFinishedStory(true);
    });
  };

  const allAnswered =
    mcqs.length > 0 && mcqs.every((m) => selectedAnswers[m.id] !== undefined);

  const handleSubmit = async () => {
    if (!allAnswered) return;
    const scored = scoreComprehensionMCQs(mcqs, selectedAnswers);

    const evaluation: EvaluationResult = {
      score: scored.score,
      accuracy: scored.score,
      fluency: scored.score,
      grammar: 100,
      vocabulary: 100,
      relevance: scored.score,
      strengths: [
        `Answered ${scored.correctCount} of ${scored.totalCount} comprehension questions correctly.`,
      ],
      improvements:
        scored.correctCount === scored.totalCount
          ? ['Excellent listening comprehension and detail retention.']
          : ['Focus on key names, causes, and outcomes while listening.'],
      corrected_transcription: '',
      feedback: `Story ${currentIndex + 1}: You scored ${scored.correctCount}/${scored.totalCount} (${scored.score}%).`,
      status: 'evaluated',
      providerUsed: 'deterministic',
    };

    await onSubmitStory(storyQuestion, {
      mcqAnswers: selectedAnswers,
      evaluation,
      score: scored.score,
    });
  };

  const scoredReview = existingResponse
    ? scoreComprehensionMCQs(mcqs, existingResponse.mcqAnswers ?? {})
    : null;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
            Section 5 of 5: Short Stories
          </span>
          <h2 className="text-lg font-bold text-slate-900 mt-0.5">
            Story {currentIndex + 1} of {stories.length} ({mcqs.length} Questions)
          </h2>
        </div>
        <span className="text-xs font-medium px-3 py-1 rounded-full bg-slate-100 text-slate-600">
          Audio Plays: {playCount} / 1
        </span>
      </div>

      <p className="text-sm text-slate-600">
        Instruction: Listen carefully to the story (plays once only). After the
        story finishes, three questions based on the story will appear. The
        written story is hidden until you submit.
      </p>

      {/* Story Audio Player */}
      <div className="bg-gradient-to-br from-indigo-50 to-blue-50 border border-indigo-200 rounded-2xl p-6 flex flex-col items-center justify-center text-center space-y-3">
        <div className="w-14 h-14 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow-sm">
          <Headphones className="w-7 h-7" />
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
              disabled={isPlaying || !canPlayOnce}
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
          onClick={handlePlayStory}
          disabled={
            isPlaying || isLoading || !canPlayOnce || Boolean(existingResponse)
          }
          className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:text-slate-600 text-white text-sm font-semibold shadow-xs transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          {isLoading
            ? 'Loading Story Audio...'
            : isPlaying
              ? 'Story Playing...'
              : canPlayOnce
                ? 'Play Story'
                : 'Story Played (1/1)'}
        </button>
        {isPlaying && (
          <p className="text-xs font-medium text-indigo-700">
            Listen carefully — the 3 comprehension questions will appear once the
            story finishes.
          </p>
        )}
        {audioError && <p className="text-xs text-red-600">{audioError}</p>}
      </div>

      {/* MCQs */}
      {(hasFinishedStory || existingResponse) && (
        <div className="space-y-5 pt-2">
          {mcqs.map((mcq, qIdx) => {
            const selected = selectedAnswers[mcq.id];
            const reviewItem = scoredReview?.details[qIdx];

            return (
              <div
                key={mcq.id}
                className="bg-slate-50 rounded-2xl border border-slate-200 p-5 space-y-3"
              >
                <p className="font-bold text-slate-900 text-sm sm:text-base">
                  Question {qIdx + 1}: {mcq.question}
                </p>

                <div className="grid grid-cols-1 gap-2">
                  {mcq.options.map((opt, optIdx) => {
                    const letter = ['A', 'B', 'C', 'D'][optIdx];
                    const isSelected = selected === optIdx;
                    const isCorrect = optIdx === mcq.correctIndex;

                    let btnStyle =
                      'bg-white border-slate-200 hover:border-blue-400 text-slate-800';
                    if (existingResponse) {
                      if (isCorrect) {
                        btnStyle =
                          'bg-emerald-50 border-emerald-400 text-emerald-900 font-semibold';
                      } else if (isSelected && !isCorrect) {
                        btnStyle = 'bg-red-50 border-red-400 text-red-900';
                      }
                    } else if (isSelected) {
                      btnStyle =
                        'bg-blue-50 border-blue-500 text-blue-900 font-semibold';
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        disabled={Boolean(existingResponse)}
                        onClick={() =>
                          setSelectedAnswers((prev) => ({
                            ...prev,
                            [mcq.id]: optIdx,
                          }))
                        }
                        className={`w-full text-left px-4 py-3 rounded-xl border text-sm flex items-center justify-between gap-3 transition-colors cursor-pointer disabled:cursor-default ${btnStyle}`}
                      >
                        <span>
                          <strong className="mr-2">{letter}.</strong>
                          {opt}
                        </span>
                        {existingResponse && isCorrect && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        )}
                        {existingResponse && isSelected && !isCorrect && (
                          <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {existingResponse && reviewItem && (
                  <p className="text-xs text-slate-600 bg-white rounded-xl p-3 border border-slate-200">
                    <strong>Explanation:</strong> {reviewItem.explanation}
                  </p>
                )}
              </div>
            );
          })}

          {!existingResponse ? (
            <div className="flex justify-end pt-2">
              <button
                type="button"
                disabled={!allAnswered}
                onClick={handleSubmit}
                className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-semibold shadow-xs cursor-pointer"
              >
                Submit Story {currentIndex + 1} Answers
              </button>
            </div>
          ) : (
            <div className="space-y-4 bg-emerald-50/50 border border-emerald-200 rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-emerald-800 text-sm">
                  Story {currentIndex + 1} Comprehension Score
                </span>
                <span className="text-xl font-bold text-emerald-700">
                  {existingResponse.score}/100
                </span>
              </div>

              <div className="bg-white rounded-xl p-4 border border-slate-200 text-xs text-slate-700">
                <span className="font-bold text-slate-900 block mb-1">
                  Story Transcript (Unlocked After Submission)
                </span>
                <p className="leading-relaxed">{storyQuestion.text}</p>
              </div>

              <div className="flex justify-end">
                {!isLastStory ? (
                  <button
                    type="button"
                    onClick={onNextStory}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm cursor-pointer"
                  >
                    Next Story ({currentIndex + 2} of {stories.length})
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onFinishAssessment}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm cursor-pointer"
                  >
                    Complete Assessment & View Final Results
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
