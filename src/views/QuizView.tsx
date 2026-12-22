import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Lock,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Unlock,
  XCircle,
} from 'lucide-react';
import { ALL_QUIZZES, ALL_TRACKS, LEVEL_META, TRACK_MAP } from '../data';
import type { Level, QuizQuestion } from '../data/types';
import type { useProgressStore } from '../data/store';
import { getTrackProgress, isTrackUnlocked } from '../utils/keyGrader';

interface QuizViewProps {
  store: ReturnType<typeof useProgressStore>;
  initialTrackId?: string;
  autoStartMixed?: boolean;
  onMixedConsumed?: () => void;
  onContinueLearning: (trackId: string) => void;
}

interface ActiveQuizState {
  label: string;
  trackId?: string;
  questions: QuizQuestion[];
  currentIdx: number;
  selected: number[];
  checked: boolean;
  answers: Record<string, { selected: number[]; isCorrect: boolean }>;
  secondsLeft: number;
  timerEnabled: boolean;
  finished: boolean;
}

function isSelectionCorrect(selected: number[], correct: number[]): boolean {
  if (selected.length !== correct.length) return false;
  const a = [...selected].sort((x, y) => x - y);
  const b = [...correct].sort((x, y) => x - y);
  return a.every((v, i) => v === b[i]);
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const QuizView: React.FC<QuizViewProps> = ({
  store,
  initialTrackId,
  autoStartMixed,
  onMixedConsumed,
  onContinueLearning,
}) => {
  const { state } = store;
  const [levelFilter, setLevelFilter] = useState<Level | 'all'>('all');
  const [session, setSession] = useState<ActiveQuizState | null>(null);

  const unlockedQuizTracks = useMemo(
    () =>
      ALL_TRACKS.filter(
        (t) => isTrackUnlocked(ALL_TRACKS, t.id, state) && getTrackProgress(t, state).quizUnlocked,
      ),
    [state],
  );

  const allTracksUnlocked = unlockedQuizTracks.length === ALL_TRACKS.length;

  const startQuiz = (label: string, questions: QuizQuestion[], durationSec: number, trackId?: string) => {
    if (questions.length === 0) return;
    setSession({
      label,
      trackId,
      questions,
      currentIdx: 0,
      selected: [],
      checked: false,
      answers: {},
      secondsLeft: durationSec,
      timerEnabled: true,
      finished: false,
    });
  };

  const startUnlockedMixedMock = () => {
    if (unlockedQuizTracks.length === 0) return;
    const perTrack: QuizQuestion[] = [];
    const perLimit = Math.max(4, Math.ceil(30 / unlockedQuizTracks.length));
    unlockedQuizTracks.forEach((t) => {
      const pool = ALL_QUIZZES.filter(
        (q) => q.trackId === t.id && (levelFilter === 'all' || q.level === levelFilter),
      );
      perTrack.push(...shuffleArray(pool).slice(0, perLimit));
    });
    const picked = shuffleArray(perTrack).slice(0, Math.min(30, perTrack.length));
    startQuiz(
      `Thi thử tổng hợp (${picked.length} câu · ${unlockedQuizTracks.length}/${ALL_TRACKS.length} chặng đã mở)`,
      picked,
      picked.length * 50,
    );
  };

  const startTrackQuiz = (trackId: string) => {
    const track = TRACK_MAP[trackId];
    if (!track) return;
    if (!isTrackUnlocked(ALL_TRACKS, trackId, state) || !getTrackProgress(track, state).quizUnlocked) {
      return;
    }
    const pool = ALL_QUIZZES.filter(
      (q) => q.trackId === trackId && (levelFilter === 'all' || q.level === levelFilter),
    );
    const ordered = [...pool].sort((a, b) => {
      const w = { basic: 0, intermediate: 1, advanced: 2 };
      return w[a.level] - w[b.level];
    });
    startQuiz(
      `Test Chặng ${track.order}: ${track.shortTitle} (${ordered.length} câu)`,
      ordered,
      ordered.length * 60,
      trackId,
    );
  };

  useEffect(() => {
    if (autoStartMixed) {
      if (unlockedQuizTracks.length > 0) startUnlockedMixedMock();
      onMixedConsumed?.();
    } else if (initialTrackId) {
      startTrackQuiz(initialTrackId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTrackId, autoStartMixed]);

  // Countdown Timer
  useEffect(() => {
    if (!session || session.finished || !session.timerEnabled) return;
    const timer = window.setInterval(() => {
      setSession((prev) => {
        if (!prev || prev.finished) return prev;
        if (prev.secondsLeft <= 1) {
          const score = Object.values(prev.answers).filter((a) => a.isCorrect).length;
          store.recordQuizAttempt({
            label: prev.label,
            trackId: prev.trackId,
            score,
            total: prev.questions.length,
          });
          return { ...prev, secondsLeft: 0, finished: true };
        }
        return { ...prev, secondsLeft: prev.secondsLeft - 1 };
      });
    }, 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.finished, session?.timerEnabled, Boolean(session)]);

  const toggleOption = (idx: number) => {
    if (!session || session.checked) return;
    const q = session.questions[session.currentIdx];
    const isMulti = q.multiSelect || q.correctIndices.length > 1;
    setSession((prev) => {
      if (!prev) return prev;
      if (!isMulti) return { ...prev, selected: [idx] };
      const exists = prev.selected.includes(idx);
      return {
        ...prev,
        selected: exists ? prev.selected.filter((x) => x !== idx) : [...prev.selected, idx],
      };
    });
  };

  const checkAnswer = () => {
    if (!session || session.selected.length === 0) return;
    const q = session.questions[session.currentIdx];
    const correct = isSelectionCorrect(session.selected, q.correctIndices);
    setSession((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        checked: true,
        answers: {
          ...prev.answers,
          [q.id]: { selected: prev.selected, isCorrect: correct },
        },
      };
    });
  };

  const nextQuestion = () => {
    if (!session) return;
    if (session.currentIdx + 1 >= session.questions.length) {
      const score = Object.values(session.answers).filter((a) => a.isCorrect).length;
      store.recordQuizAttempt({
        label: session.label,
        trackId: session.trackId,
        score,
        total: session.questions.length,
      });
      setSession((prev) => (prev ? { ...prev, finished: true } : prev));
    } else {
      setSession((prev) =>
        prev
          ? {
              ...prev,
              currentIdx: prev.currentIdx + 1,
              selected: [],
              checked: false,
            }
          : prev,
      );
    }
  };

  const latestScoreByTrack = useMemo(() => {
    const map: Record<string, { score: number; total: number }> = {};
    state.quizHistory.forEach((h) => {
      if (h.trackId && !map[h.trackId]) {
        map[h.trackId] = { score: h.score, total: h.total };
      }
    });
    return map;
  }, [state.quizHistory]);

  // RESULT VIEW
  if (session && session.finished) {
    const total = session.questions.length;
    const score = Object.values(session.answers).filter((a) => a.isCorrect).length;
    const pct = total > 0 ? Math.round((score / total) * 100) : 0;
    const passed = pct >= 70;
    const wrongQuestions = session.questions.filter((q) => !session.answers[q.id]?.isCorrect);

    const currentTrackIdx = session.trackId
      ? ALL_TRACKS.findIndex((t) => t.id === session.trackId)
      : -1;
    const nextTrack =
      currentTrackIdx >= 0 && currentTrackIdx + 1 < ALL_TRACKS.length
        ? ALL_TRACKS[currentTrackIdx + 1]
        : null;

    const byLevel = (['basic', 'intermediate', 'advanced'] as const).map((lv) => {
      const qs = session.questions.filter((q) => q.level === lv);
      const ok = qs.filter((q) => session.answers[q.id]?.isCorrect).length;
      return { lv, total: qs.length, ok };
    });

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 920, margin: '0 auto' }}>
        <div className="card" style={{ textAlign: 'center', padding: 30 }}>
          {passed ? <Trophy size={46} color="#059669" /> : <Award size={44} color="#e11d48" />}
          <h1 style={{ margin: '10px 0 4px', fontSize: 26, fontWeight: 800 }}>{session.label}</h1>
          <div style={{ fontSize: 44, fontWeight: 800, color: passed ? 'var(--emerald)' : 'var(--rose)' }}>
            {score} / {total} ({pct}%)
          </div>
          <p style={{ color: 'var(--text-muted)', marginTop: 6 }}>
            {passed
              ? nextTrack
                ? `Chúc mừng bạn đã PASS (≥ 70%)! Chặng tiếp theo "${nextTrack.title}" đã được MỞ KHÓA!`
                : 'Xuất sắc! Bạn đã vượt qua bài Test Chặng!'
              : 'Chưa đạt mốc Pass 70%. Hãy xem kỹ giải thích câu sai và làm lại để mở khóa chặng tiếp theo!'}
          </p>

          <div className="grid-3" style={{ maxWidth: 620, margin: '18px auto' }}>
            {byLevel.map((b) => (
              <div
                key={b.lv}
                style={{
                  padding: 12,
                  borderRadius: 10,
                  background: 'var(--surface-2)',
                  border: '1px solid var(--border)',
                }}
              >
                <span className={`pill ${LEVEL_META[b.lv].pillClass}`}>{LEVEL_META[b.lv].label}</span>
                <div style={{ fontSize: 19, fontWeight: 800, marginTop: 6 }}>
                  {b.ok}/{b.total}
                </div>
              </div>
            ))}
          </div>

          <div className="chip-row" style={{ justifyContent: 'center', marginTop: 14 }}>
            {passed && nextTrack && (
              <button
                className="btn btn-emerald"
                onClick={() => onContinueLearning(nextTrack.id)}
              >
                <Unlock size={15} /> Vào học Chặng {nextTrack.order}: {nextTrack.shortTitle}{' '}
                <ArrowRight size={15} />
              </button>
            )}
            {wrongQuestions.length > 0 && (
              <button
                className="btn btn-primary"
                onClick={() =>
                  startQuiz(
                    `Làm lại câu sai (${wrongQuestions.length} câu)`,
                    wrongQuestions,
                    wrongQuestions.length * 60,
                    session.trackId,
                  )
                }
              >
                <RotateCcw size={15} /> Làm lại {wrongQuestions.length} câu sai
              </button>
            )}
            <button className="btn" onClick={() => setSession(null)}>
              <ArrowLeft size={15} /> Về kho đề kiểm tra
            </button>
          </div>
        </div>

        {/* Detailed Review */}
        <h2 style={{ margin: '4px 0 0', fontSize: 18, fontWeight: 800 }}>Chi tiết đáp án &amp; giải thích</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {session.questions.map((q, idx) => {
            const ans = session.answers[q.id];
            const ok = Boolean(ans?.isCorrect);
            return (
              <div
                key={q.id}
                className="card"
                style={{ borderLeft: `4px solid ${ok ? 'var(--emerald)' : 'var(--rose)'}` }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <div className="chip-row">
                    <span className="pill">Câu {idx + 1}</span>
                    <span className={`pill ${LEVEL_META[q.level].pillClass}`}>{LEVEL_META[q.level].label}</span>
                  </div>
                  <span className={`pill ${ok ? 'pill-basic' : 'pill-advanced'}`}>
                    {ok ? 'Đúng' : 'Sai / Bỏ trống'}
                  </span>
                </div>
                <div style={{ fontWeight: 700, fontSize: 15 }}>{q.question}</div>
                {q.code && (
                  <pre className="code-block">
                    <code>{q.code}</code>
                  </pre>
                )}
                <div style={{ marginTop: 10, fontSize: 13.5, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ color: 'var(--emerald)', fontWeight: 700 }}>
                    Đáp án đúng: {q.correctIndices.map((i) => `${String.fromCharCode(65 + i)}. ${q.options[i]}`).join(' | ')}
                  </div>
                  {!ok && ans && ans.selected.length > 0 && (
                    <div style={{ color: 'var(--rose)' }}>
                      Bạn chọn: {ans.selected.map((i) => `${String.fromCharCode(65 + i)}. ${q.options[i]}`).join(' | ')}
                    </div>
                  )}
                  <div style={{ color: 'var(--text-muted)', marginTop: 4 }}>{q.explanation}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ACTIVE QUIZ ENGINE
  if (session) {
    const q = session.questions[session.currentIdx];
    const isMulti = q.multiSelect || q.correctIndices.length > 1;
    const answerRecord = session.answers[q.id];
    const track = TRACK_MAP[q.trackId];

    return (
      <div style={{ maxWidth: 860, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <button className="btn btn-sm" onClick={() => setSession(null)}>
            <ArrowLeft size={14} /> Thoát bài thi
          </button>
          <div style={{ fontWeight: 800, fontSize: 15 }}>{session.label}</div>
          <div className="chip-row">
            <span
              className={`pill ${session.secondsLeft < 60 ? 'pill-advanced' : 'pill-primary'}`}
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              <Clock size={13} /> {formatTime(session.secondsLeft)}
            </span>
            <span className="pill">
              Câu {session.currentIdx + 1} / {session.questions.length}
            </span>
          </div>
        </div>

        <div className="progress-track" style={{ marginTop: 0 }}>
          <div
            className="progress-fill"
            style={{ width: `${Math.round(((session.currentIdx + 1) / session.questions.length) * 100)}%` }}
          />
        </div>

        <div className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="chip-row">
            {track && (
              <span
                className="pill"
                style={{ color: track.accentColor, borderColor: `${track.accentColor}44`, background: `${track.accentColor}14` }}
              >
                {track.shortTitle}
              </span>
            )}
            <span className={`pill ${LEVEL_META[q.level].pillClass}`}>{LEVEL_META[q.level].label}</span>
            {isMulti && <span className="pill pill-primary">Chọn {q.correctIndices.length} đáp án đúng</span>}
          </div>

          <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800, lineHeight: 1.4 }}>{q.question}</h2>

          {q.code && (
            <pre className="code-block" style={{ marginTop: 0 }}>
              <code>{q.code}</code>
            </pre>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {q.options.map((opt, idx) => {
              const isSelected = session.selected.includes(idx);
              const isCorrectOpt = q.correctIndices.includes(idx);
              let cls = 'quiz-opt';
              if (session.checked) {
                if (isCorrectOpt) cls += ' correct';
                else if (isSelected && !isCorrectOpt) cls += ' wrong';
              } else if (isSelected) {
                cls += ' selected';
              }

              return (
                <button
                  key={idx}
                  className={cls}
                  disabled={session.checked}
                  onClick={() => toggleOption(idx)}
                >
                  <span className="opt-letter">{String.fromCharCode(65 + idx)}</span>
                  <span style={{ flex: 1 }}>{opt}</span>
                  {session.checked && isCorrectOpt && <CheckCircle2 size={18} color="#059669" />}
                  {session.checked && isSelected && !isCorrectOpt && <XCircle size={18} color="#e11d48" />}
                </button>
              );
            })}
          </div>

          {session.checked && (
            <div className={answerRecord?.isCorrect ? 'tip-box' : 'trap-box'}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 7,
                  fontWeight: 800,
                  fontSize: 14,
                  color: answerRecord?.isCorrect ? 'var(--emerald)' : 'var(--rose)',
                  marginBottom: 6,
                }}
              >
                {answerRecord?.isCorrect ? (
                  <>
                    <CheckCircle2 size={16} /> Chính xác!
                  </>
                ) : (
                  <>
                    <XCircle size={16} /> Chưa chính xác — Đáp án đúng:{' '}
                    {q.correctIndices.map((i) => String.fromCharCode(65 + i)).join(', ')}
                  </>
                )}
              </div>
              <div style={{ fontSize: 13.8 }}>{q.explanation}</div>
              {q.trapNote && (
                <div
                  style={{
                    marginTop: 8,
                    paddingTop: 8,
                    borderTop: '1px dashed var(--border-strong)',
                    fontSize: 13,
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 6,
                  }}
                >
                  <AlertTriangle size={15} color="#e11d48" style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>
                    <strong>Lưu ý bẫy phỏng vấn:</strong> {q.trapNote}
                  </span>
                </div>
              )}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
            {!session.checked ? (
              <button
                className="btn btn-primary"
                disabled={session.selected.length === 0}
                onClick={checkAnswer}
              >
                Kiểm tra đáp án
              </button>
            ) : (
              <button className="btn btn-emerald" onClick={nextQuestion}>
                {session.currentIdx + 1 >= session.questions.length ? 'Xem tổng kết điểm' : 'Câu tiếp theo'}{' '}
                <ArrowRight size={15} />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // LOBBY VIEW WITH SEQUENTIAL UNLOCK GATES
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Kho Đề Test Kiến Thức (Mở Khóa Sau Khi Học Xong)</h1>
          <p className="page-subtitle">
            Hoàn thành và Pass bài viết lại Key của tất cả các bài trong mỗi Chặng để mở khóa Đề Test Chặng. Pass ≥ 70% để mở khóa Chặng tiếp theo!
          </p>
        </div>

        <div className="chip-row">
          {(['all', 'basic', 'intermediate', 'advanced'] as const).map((lv) => (
            <button
              key={lv}
              className={`chip ${levelFilter === lv ? 'active' : ''}`}
              onClick={() => setLevelFilter(lv)}
            >
              {lv === 'all' ? 'Mọi cấp độ' : LEVEL_META[lv].label}
            </button>
          ))}
        </div>
      </div>

      {/* Mixed Mock Exam Gate */}
      <div
        className={`card ${unlockedQuizTracks.length === 0 ? 'locked-card' : ''}`}
        style={{
          background:
            unlockedQuizTracks.length > 0
              ? 'linear-gradient(135deg, rgba(79,70,229,0.12) 0%, rgba(124,58,237,0.08) 55%, var(--surface) 100%)'
              : undefined,
          borderColor: unlockedQuizTracks.length > 0 ? 'var(--primary-border)' : undefined,
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 16,
        }}
      >
        <div style={{ maxWidth: 680 }}>
          <span
            className={`pill ${unlockedQuizTracks.length > 0 ? 'pill-primary' : ''}`}
            style={{ marginBottom: 8 }}
          >
            {unlockedQuizTracks.length > 0 ? (
              <>
                <Sparkles size={13} /> Đã mở khóa ({unlockedQuizTracks.length}/{ALL_TRACKS.length} chặng)
              </>
            ) : (
              <>
                <Lock size={13} /> Chưa mở khóa · Hoàn thành ít nhất 1 chặng học để mở
              </>
            )}
          </span>
          <h2 style={{ margin: 0, fontSize: 21, fontWeight: 800 }}>
            {allTracksUnlocked
              ? 'Đề Thi Thử Tổng Hợp 30 Câu (Đủ 9/9 Chủ Đề)'
              : 'Đề Thi Thử Tổng Hợp (Rút Từ Các Chặng Bạn Đã Học Xong)'}
          </h2>
          <p style={{ margin: '5px 0 0', fontSize: 13.8, color: 'var(--text-muted)' }}>
            {unlockedQuizTracks.length > 0
              ? `Tổng hợp câu hỏi từ ${unlockedQuizTracks.length} chặng bạn đã học xong (${unlockedQuizTracks.map((t) => t.shortTitle).join(', ')}). Học xong hết 9 chặng sẽ mở đề Full 30 câu toàn diện.`
              : 'Học tuần tự và pass viết lại Key các bài trong Chặng đầu tiên để mở khóa bài Test Chặng và Đề Tổng Hợp.'}
          </p>
        </div>

        {unlockedQuizTracks.length > 0 ? (
          <button
            className="btn btn-primary"
            style={{ padding: '12px 22px', fontSize: 15 }}
            onClick={startUnlockedMixedMock}
          >
            <Play size={17} /> Bắt đầu thi thử tổng hợp
          </button>
        ) : (
          <button
            className="btn btn-primary"
            onClick={() => onContinueLearning(ALL_TRACKS[0].id)}
          >
            <BookOpen size={16} /> Học Chặng 1 ngay →
          </button>
        )}
      </div>

      {/* 9 Track Quiz Cards with Strict Lock/Unlock Status */}
      <div className="grid-3">
        {ALL_TRACKS.map((track) => {
          const trackOpen = isTrackUnlocked(ALL_TRACKS, track.id, state);
          const prog = getTrackProgress(track, state);
          const quizUnlocked = trackOpen && prog.quizUnlocked;
          const qs = ALL_QUIZZES.filter(
            (q) => q.trackId === track.id && (levelFilter === 'all' || q.level === levelFilter),
          );
          const latest = latestScoreByTrack[track.id];

          return (
            <div
              key={track.id}
              className={`card ${quizUnlocked ? 'card-hover' : 'locked-card'}`}
              style={{
                borderTop: `3px solid ${quizUnlocked ? track.accentColor : 'var(--border-strong)'}`,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 800,
                      color: quizUnlocked ? track.accentColor : 'var(--text-subtle)',
                    }}
                  >
                    CHẶNG {track.order}
                  </span>
                  {prog.quizPassed ? (
                    <span className="pill pill-basic">
                      <Trophy size={12} /> Đã Pass ({state.passedTrackQuizzes[track.id]?.score}/
                      {state.passedTrackQuizzes[track.id]?.total})
                    </span>
                  ) : quizUnlocked ? (
                    <span className="pill pill-primary">
                      <Unlock size={12} /> Đã mở khóa
                    </span>
                  ) : (
                    <span className="pill">
                      <Lock size={12} /> Đang khóa
                    </span>
                  )}
                </div>

                <h3 style={{ margin: '6px 0 4px', fontSize: 16.5, fontWeight: 800 }}>{track.title}</h3>

                <div style={{ marginTop: 8 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 12,
                      color: 'var(--text-muted)',
                      fontWeight: 700,
                    }}
                  >
                    <span>Tiến độ bài học mở khóa Test</span>
                    <span>
                      {prog.passedCount}/{prog.total} bài ({prog.pct}%)
                    </span>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${prog.pct}%`,
                        background: quizUnlocked ? '#059669' : track.accentColor,
                      }}
                    />
                  </div>
                </div>

                {latest && (
                  <div style={{ marginTop: 8, fontSize: 12, color: 'var(--text-subtle)' }}>
                    Lần làm gần nhất: <strong>{latest.score}/{latest.total}</strong>
                  </div>
                )}
              </div>

              {quizUnlocked ? (
                <button
                  className="btn btn-primary btn-sm"
                  style={{ width: '100%', background: track.accentColor }}
                  disabled={qs.length === 0}
                  onClick={() => startTrackQuiz(track.id)}
                >
                  <Play size={14} /> Làm Test {track.shortTitle} ({qs.length} câu)
                </button>
              ) : trackOpen ? (
                <button
                  className="btn btn-sm"
                  style={{ width: '100%' }}
                  onClick={() => onContinueLearning(track.id)}
                >
                  <BookOpen size={14} /> Học tiếp Bài {prog.currentLessonIdx + 1}/{prog.total} để mở khóa →
                </button>
              ) : (
                <button
                  className="btn btn-sm"
                  style={{ width: '100%', opacity: 0.65, cursor: 'not-allowed' }}
                  disabled
                >
                  <Lock size={14} /> Pass Test Chặng {track.order - 1} trước
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
