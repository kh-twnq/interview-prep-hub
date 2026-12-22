import { useEffect, useState } from 'react';

export type CardRating = 'again' | 'hard' | 'good';
export type SequentialMode = 'strict' | 'track-free';

export interface QuizAttempt {
  id: string;
  label: string;
  trackId?: string;
  score: number;
  total: number;
  passed?: boolean;
  date: string;
}

export interface LessonPassRecord {
  answer: string;
  matchedCount: number;
  totalKeys: number;
  passedAt: string;
}

export interface TrackQuizPassRecord {
  score: number;
  total: number;
  passedAt: string;
}

export interface ProgressState {
  theme: 'light' | 'dark';
  sequentialMode: SequentialMode;
  masteredConcepts: string[];
  passedLessons: Record<string, LessonPassRecord>;
  passedTrackQuizzes: Record<string, TrackQuizPassRecord>;
  flashcardRatings: Record<string, CardRating>;
  quizHistory: QuizAttempt[];
  companyCheckedOpen: Record<string, string[]>;
  companyBestMcq: Record<string, { score: number; total: number }>;
  reviewedCvIds: string[];
}

const STORAGE_KEY = 'devprep_tuong_v2';
const LEGACY_KEY = 'devprep_tuong_v1';

const DEFAULT_STATE: ProgressState = {
  theme: 'light',
  sequentialMode: 'strict',
  masteredConcepts: [],
  passedLessons: {},
  passedTrackQuizzes: {},
  flashcardRatings: {},
  quizHistory: [],
  companyCheckedOpen: {},
  companyBestMcq: {},
  reviewedCvIds: [],
};

function loadState(): ProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_STATE,
      ...parsed,
      passedLessons: parsed.passedLessons || {},
      passedTrackQuizzes: parsed.passedTrackQuizzes || {},
      sequentialMode: parsed.sequentialMode === 'track-free' ? 'track-free' : 'strict',
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function useProgressStore() {
  const [state, setState] = useState<ProgressState>(loadState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota error
    }
    document.documentElement.setAttribute('data-theme', state.theme);
  }, [state]);

  const toggleTheme = () =>
    setState((s) => ({ ...s, theme: s.theme === 'light' ? 'dark' : 'light' }));

  const setSequentialMode = (mode: SequentialMode) =>
    setState((s) => ({ ...s, sequentialMode: mode }));

  const recordLessonPass = (
    conceptId: string,
    answer: string,
    matchedCount: number,
    totalKeys: number,
  ) =>
    setState((s) => {
      const mastered = s.masteredConcepts.includes(conceptId)
        ? s.masteredConcepts
        : [...s.masteredConcepts, conceptId];
      return {
        ...s,
        masteredConcepts: mastered,
        passedLessons: {
          ...s.passedLessons,
          [conceptId]: {
            answer,
            matchedCount,
            totalKeys,
            passedAt: new Date().toLocaleString('vi-VN', {
              hour: '2-digit',
              minute: '2-digit',
              day: '2-digit',
              month: '2-digit',
            }),
          },
        },
      };
    });

  const toggleMasteredConcept = (conceptId: string) =>
    setState((s) => {
      const exists = s.masteredConcepts.includes(conceptId);
      return {
        ...s,
        masteredConcepts: exists
          ? s.masteredConcepts.filter((id) => id !== conceptId)
          : [...s.masteredConcepts, conceptId],
      };
    });

  const rateFlashcard = (cardId: string, rating: CardRating) =>
    setState((s) => ({
      ...s,
      flashcardRatings: { ...s.flashcardRatings, [cardId]: rating },
    }));

  const recordQuizAttempt = (attempt: Omit<QuizAttempt, 'id' | 'date'>) =>
    setState((s) => {
      const dateStr = new Date().toLocaleString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: '2-digit',
      });
      const pct = attempt.total > 0 ? attempt.score / attempt.total : 0;
      const passed = attempt.passed ?? pct >= 0.7;
      const nextTrackPasses = { ...s.passedTrackQuizzes };
      if (attempt.trackId && passed) {
        const prev = nextTrackPasses[attempt.trackId];
        if (!prev || attempt.score >= prev.score) {
          nextTrackPasses[attempt.trackId] = {
            score: attempt.score,
            total: attempt.total,
            passedAt: dateStr,
          };
        }
      }
      return {
        ...s,
        passedTrackQuizzes: nextTrackPasses,
        quizHistory: [
          {
            ...attempt,
            passed,
            id: `q-${Date.now()}`,
            date: dateStr,
          },
          ...s.quizHistory,
        ].slice(0, 30),
      };
    });

  const recordCompanyMcq = (companyId: string, score: number, total: number) =>
    setState((s) => {
      const prev = s.companyBestMcq[companyId];
      if (prev && prev.score >= score) return s;
      return {
        ...s,
        companyBestMcq: { ...s.companyBestMcq, [companyId]: { score, total } },
      };
    });

  const toggleCompanyOpenCheck = (companyId: string, checkKey: string) =>
    setState((s) => {
      const list = s.companyCheckedOpen[companyId] || [];
      const next = list.includes(checkKey)
        ? list.filter((x) => x !== checkKey)
        : [...list, checkKey];
      return {
        ...s,
        companyCheckedOpen: { ...s.companyCheckedOpen, [companyId]: next },
      };
    });

  const toggleReviewedCv = (storyId: string) =>
    setState((s) => {
      const exists = s.reviewedCvIds.includes(storyId);
      return {
        ...s,
        reviewedCvIds: exists
          ? s.reviewedCvIds.filter((id) => id !== storyId)
          : [...s.reviewedCvIds, storyId],
      };
    });

  const resetProgress = () => setState({ ...DEFAULT_STATE, theme: state.theme });

  return {
    state,
    toggleTheme,
    setSequentialMode,
    recordLessonPass,
    toggleMasteredConcept,
    rateFlashcard,
    recordQuizAttempt,
    recordCompanyMcq,
    toggleCompanyOpenCheck,
    toggleReviewedCv,
    resetProgress,
  };
}
