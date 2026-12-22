import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  Eye,
  EyeOff,
  GitCompare,
  KeyRound,
  Layers,
  Lightbulb,
  Lock,
  Network,
  PlayCircle,
  Sparkles,
  Trophy,
  Unlock,
  XCircle,
} from 'lucide-react';
import { ALL_TRACKS, CATEGORY_LABELS, LEVEL_META } from '../data';
import type { useProgressStore } from '../data/store';
import { ALL_DIAGRAMS, VisualDiagram } from '../components/VisualDiagrams';
import {
  evaluateKeyRecall,
  getConceptRecallKeys,
  getTrackProgress,
  isLessonPassed,
  isLessonUnlocked,
  isTrackUnlocked,
  type RecallEvaluation,
} from '../utils/keyGrader';

interface LearnViewProps {
  store: ReturnType<typeof useProgressStore>;
  initialTrackId?: string;
  onStartTrackQuiz: (trackId: string) => void;
  onStartTrackFlashcards: (trackId: string) => void;
}

type LearnSubTab = 'sequential' | 'diagrams' | 'comparisons';
type LessonPhase = 'study' | 'recall';

export const LearnView: React.FC<LearnViewProps> = ({
  store,
  initialTrackId,
  onStartTrackQuiz,
  onStartTrackFlashcards,
}) => {
  const { state } = store;

  const firstUnlockedTrackId = useMemo(() => {
    if (initialTrackId && isTrackUnlocked(ALL_TRACKS, initialTrackId, state)) {
      return initialTrackId;
    }
    const inProgress = ALL_TRACKS.find(
      (t) => isTrackUnlocked(ALL_TRACKS, t.id, state) && !getTrackProgress(t, state).allLessonsPassed,
    );
    return inProgress?.id || ALL_TRACKS[0]?.id || '';
  }, [initialTrackId, state]);

  const [selectedTrackId, setSelectedTrackId] = useState<string>(firstUnlockedTrackId);
  const [subTab, setSubTab] = useState<LearnSubTab>('sequential');
  const [showAllDiagrams, setShowAllDiagrams] = useState(false);
  const [lockedNotice, setLockedNotice] = useState<string | null>(null);

  const currentTrack = useMemo(
    () => ALL_TRACKS.find((t) => t.id === selectedTrackId) || ALL_TRACKS[0],
    [selectedTrackId],
  );

  const trackProgress = useMemo(
    () => (currentTrack ? getTrackProgress(currentTrack, state) : null),
    [currentTrack, state],
  );

  const [lessonIdx, setLessonIdx] = useState<number>(trackProgress?.currentLessonIdx || 0);
  const [phase, setPhase] = useState<LessonPhase>('study');
  const [draftAnswer, setDraftAnswer] = useState<string>('');
  const [evaluation, setEvaluation] = useState<RecallEvaluation | null>(null);
  const [showKeyHints, setShowKeyHints] = useState<boolean>(false);
  const [justUnlockedNext, setJustUnlockedNext] = useState<boolean>(false);

  // Sync when navigated from Dashboard or Quiz with a specific trackId
  useEffect(() => {
    if (initialTrackId && ALL_TRACKS.some((t) => t.id === initialTrackId)) {
      if (isTrackUnlocked(ALL_TRACKS, initialTrackId, state)) {
        setSelectedTrackId(initialTrackId);
        const t = ALL_TRACKS.find((x) => x.id === initialTrackId);
        if (t) {
          setLessonIdx(getTrackProgress(t, state).currentLessonIdx);
        }
        setPhase('study');
        setSubTab('sequential');
        setLockedNotice(null);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTrackId]);

  // Reset draft/eval when changing lesson
  const currentLesson = currentTrack?.concepts[lessonIdx] || currentTrack?.concepts[0];

  useEffect(() => {
    if (!currentLesson) return;
    const saved = state.passedLessons[currentLesson.id];
    setDraftAnswer(saved?.answer || '');
    setEvaluation(null);
    setShowKeyHints(false);
    setJustUnlockedNext(false);
    setPhase('study');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentLesson?.id]);

  // Group concepts by module while keeping their true sequential index
  const moduleGroups = useMemo(() => {
    if (!currentTrack) return [];
    const groups: { moduleName: string; items: { idx: number; concept: (typeof currentTrack.concepts)[0] }[] }[] = [];
    currentTrack.concepts.forEach((concept, idx) => {
      const last = groups[groups.length - 1];
      if (last && last.moduleName === concept.moduleName) {
        last.items.push({ idx, concept });
      } else {
        groups.push({ moduleName: concept.moduleName, items: [{ idx, concept }] });
      }
    });
    return groups;
  }, [currentTrack]);

  const trackDiagramIds = useMemo(() => {
    if (!currentTrack) return [];
    const ids = new Set<string>();
    currentTrack.concepts.forEach((c) => {
      if (c.diagramId) ids.add(c.diagramId);
    });
    return Array.from(ids);
  }, [currentTrack]);

  const visibleDiagrams = useMemo(() => {
    if (showAllDiagrams || trackDiagramIds.length === 0) return ALL_DIAGRAMS;
    return ALL_DIAGRAMS.filter((d) => trackDiagramIds.includes(d.id));
  }, [showAllDiagrams, trackDiagramIds]);

  if (!currentTrack || !currentLesson || !trackProgress) return null;

  const currentKeys = getConceptRecallKeys(currentLesson);
  const requiredKeyCount = Math.max(1, Math.ceil(currentKeys.length * 0.65));
  const passedThisLesson = isLessonPassed(state, currentLesson.id);
  const savedRecord = state.passedLessons[currentLesson.id];
  const hasNextLesson = lessonIdx + 1 < currentTrack.concepts.length;
  const nextLesson = hasNextLesson ? currentTrack.concepts[lessonIdx + 1] : null;
  const nextLessonUnlocked = hasNextLesson
    ? isLessonUnlocked(ALL_TRACKS, currentTrack, lessonIdx + 1, state)
    : false;

  const handleSelectTrack = (trackId: string) => {
    const idx = ALL_TRACKS.findIndex((t) => t.id === trackId);
    if (!isTrackUnlocked(ALL_TRACKS, trackId, state)) {
      const prev = ALL_TRACKS[idx - 1];
      setLockedNotice(
        `Chặng ${idx + 1} đang khóa. Hãy hoàn thành các bài và Pass Test Chặng ${idx} (${prev?.shortTitle}) từ 70% trở lên để mở khóa — hoặc chuyển công tắc sang "Mở sẵn mọi Chặng" nếu bạn cần ôn gấp.`,
      );
      return;
    }
    setLockedNotice(null);
    setSelectedTrackId(trackId);
    const target = ALL_TRACKS[idx];
    setLessonIdx(getTrackProgress(target, state).currentLessonIdx);
    setPhase('study');
  };

  const handleSelectLesson = (idx: number) => {
    if (!isLessonUnlocked(ALL_TRACKS, currentTrack, idx, state)) {
      const prev = currentTrack.concepts[idx - 1];
      setLockedNotice(
        `Bài ${idx + 1} đang khóa! Hãy học và Pass bài viết lại Key của Bài ${idx} (${prev?.title}) trước để mở khóa.`,
      );
      return;
    }
    setLockedNotice(null);
    setLessonIdx(idx);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGradeRecall = () => {
    const result = evaluateKeyRecall(currentLesson, draftAnswer);
    setEvaluation(result);
    if (result.passed) {
      store.recordLessonPass(
        currentLesson.id,
        draftAnswer.trim(),
        result.matchedCount,
        result.totalKeys,
      );
      setJustUnlockedNext(true);
    }
  };

  const handleGoNextLesson = () => {
    if (!hasNextLesson) return;
    setLessonIdx(lessonIdx + 1);
    setPhase('study');
    setLockedNotice(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Header + Sequential Mode Toggle */}
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Lộ Trình Học Tuần Tự — Viết Lại Key Để Mở Khóa</h1>
          <p className="page-subtitle">
            Học sâu từng bài một → Che lý thuyết và tự viết lại các Key cốt lõi để mở khóa bài tiếp theo → Hoàn thành hết bài trong chặng để mở khóa Đề Test Chặng
          </p>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: 4,
            borderRadius: 12,
            background: 'var(--surface)',
            border: '1px solid var(--border)',
          }}
        >
          <button
            className={`btn btn-sm ${state.sequentialMode === 'strict' ? 'btn-primary' : ''}`}
            style={{ border: 'none' }}
            onClick={() => {
              store.setSequentialMode('strict');
              setLockedNotice(null);
            }}
            title="Hoàn thành & Pass Test Chặng trước (≥70%) mới mở Chặng sau"
          >
            <Lock size={13} /> Tuần tự Chặng 1 → 9
          </button>
          <button
            className={`btn btn-sm ${state.sequentialMode === 'track-free' ? 'btn-emerald' : ''}`}
            style={{ border: 'none' }}
            onClick={() => {
              store.setSequentialMode('track-free');
              setLockedNotice(null);
            }}
            title="Mở sẵn Bài 1 của mọi Chặng, vẫn bắt buộc học tuần tự từng bài bên trong"
          >
            <Unlock size={13} /> Mở sẵn mọi Chặng
          </button>
        </div>
      </div>

      {/* 9-Track Selector with Lock / Pass Badges */}
      <div className="chip-row">
        {ALL_TRACKS.map((t) => {
          const unlocked = isTrackUnlocked(ALL_TRACKS, t.id, state);
          const prog = getTrackProgress(t, state);
          const active = t.id === currentTrack.id;
          return (
            <button
              key={t.id}
              className={`chip ${active ? 'active' : ''}`}
              style={
                !unlocked
                  ? { opacity: 0.58, borderStyle: 'dashed' }
                  : active
                  ? { background: t.accentColor, borderColor: t.accentColor, color: '#fff' }
                  : { borderColor: `${t.accentColor}55` }
              }
              onClick={() => handleSelectTrack(t.id)}
            >
              {!unlocked ? (
                <Lock size={12} style={{ verticalAlign: '-1px', marginRight: 4 }} />
              ) : prog.quizPassed ? (
                <Trophy size={12} style={{ verticalAlign: '-1px', marginRight: 4 }} />
              ) : prog.allLessonsPassed ? (
                <CheckCircle2 size={12} style={{ verticalAlign: '-1px', marginRight: 4 }} />
              ) : null}
              {t.order}. {t.shortTitle}{' '}
              <span style={{ opacity: active ? 0.92 : 0.72, fontSize: 11, marginLeft: 2 }}>
                ({prog.passedCount}/{prog.total})
              </span>
            </button>
          );
        })}
      </div>

      {/* Lock Notice Toast */}
      {lockedNotice && (
        <div
          className="trap-box"
          style={{
            marginTop: 0,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, fontWeight: 600 }}>
            <Lock size={16} color="var(--rose)" />
            <span>{lockedNotice}</span>
          </div>
          <button className="btn btn-sm" onClick={() => setLockedNotice(null)}>
            Đóng
          </button>
        </div>
      )}

      {/* Track Progress Header */}
      <div
        className="card"
        style={{
          borderLeft: `5px solid ${currentTrack.accentColor}`,
          padding: '16px 20px',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 14,
        }}
      >
        <div style={{ flex: 1, minWidth: 260 }}>
          <div className="chip-row" style={{ marginBottom: 4 }}>
            <span className="pill">{CATEGORY_LABELS[currentTrack.category]}</span>
            <span className="pill">{currentTrack.sourceLabel}</span>
            {trackProgress.quizPassed ? (
              <span className="pill pill-basic">
                <Trophy size={12} /> Đã Pass Test Chặng ({state.passedTrackQuizzes[currentTrack.id]?.score}/
                {state.passedTrackQuizzes[currentTrack.id]?.total})
              </span>
            ) : trackProgress.quizUnlocked ? (
              <span className="pill pill-primary">
                <Unlock size={12} /> Đã mở khóa Test Chặng!
              </span>
            ) : (
              <span className="pill">
                <Lock size={12} /> Còn {trackProgress.total - trackProgress.passedCount} bài để mở khóa Test Chặng
              </span>
            )}
          </div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>
            Chặng {currentTrack.order}: {currentTrack.title}
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, maxWidth: 460, marginTop: 8 }}>
            <div className="progress-track" style={{ flex: 1, marginTop: 0 }}>
              <div
                className="progress-fill"
                style={{ width: `${trackProgress.pct}%`, background: currentTrack.accentColor }}
              />
            </div>
            <span style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--text-muted)' }}>
              {trackProgress.passedCount}/{trackProgress.total} bài ({trackProgress.pct}%)
            </span>
          </div>
        </div>

        <div className="chip-row">
          <button
            className="btn btn-sm"
            onClick={() => onStartTrackFlashcards(currentTrack.id)}
          >
            <Layers size={14} /> Flashcard chặng này
          </button>
          <button
            className={`btn btn-sm ${trackProgress.quizUnlocked ? 'btn-emerald' : ''}`}
            disabled={!trackProgress.quizUnlocked}
            style={!trackProgress.quizUnlocked ? { opacity: 0.6, cursor: 'not-allowed' } : undefined}
            onClick={() => onStartTrackQuiz(currentTrack.id)}
            title={
              trackProgress.quizUnlocked
                ? 'Vào làm bài Test Chặng'
                : 'Cần hoàn thành tất cả các bài học trong chặng để mở khóa Test'
            }
          >
            {trackProgress.quizUnlocked ? <ClipboardCheck size={14} /> : <Lock size={14} />}
            {trackProgress.quizUnlocked
              ? 'Vào làm Test Chặng (10 câu)'
              : `Test Chặng (Khóa · ${trackProgress.passedCount}/${trackProgress.total})`}
          </button>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="chip-row" style={{ borderBottom: '1px solid var(--border)', paddingBottom: 10 }}>
        <button
          className={`btn btn-sm ${subTab === 'sequential' ? 'btn-primary' : ''}`}
          onClick={() => setSubTab('sequential')}
        >
          <BookOpen size={15} /> Học từng bài tuần tự ({trackProgress.passedCount}/{trackProgress.total})
        </button>
        <button
          className={`btn btn-sm ${subTab === 'diagrams' ? 'btn-primary' : ''}`}
          onClick={() => setSubTab('diagrams')}
        >
          <Network size={15} /> Sơ đồ trực quan ({ALL_DIAGRAMS.length} SVG)
        </button>
        <button
          className={`btn btn-sm ${subTab === 'comparisons' ? 'btn-primary' : ''}`}
          onClick={() => setSubTab('comparisons')}
        >
          <GitCompare size={15} /> Bảng phân biệt hay nhầm ({currentTrack.comparisons.length})
        </button>
      </div>

      {/* TAB 1: SEQUENTIAL LESSON + KEY RECALL GATE */}
      {subTab === 'sequential' && (
        <div className="lesson-layout">
          {/* Left Rail: Sequential Lesson Stepper */}
          <aside className="lesson-rail">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 6, borderBottom: '1px solid var(--border)' }}>
              <span style={{ fontSize: 12.5, fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-subtle)' }}>
                Danh sách bài học
              </span>
              <span className="pill pill-primary">
                {trackProgress.passedCount}/{trackProgress.total}
              </span>
            </div>

            {moduleGroups.map((group) => {
              const modPassed = group.items.filter((it) => isLessonPassed(state, it.concept.id)).length;
              return (
                <div key={group.moduleName} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: 11.5,
                      fontWeight: 800,
                      color: 'var(--text-subtle)',
                      padding: '4px 6px 2px',
                    }}
                  >
                    <span>{group.moduleName}</span>
                    <span>
                      {modPassed}/{group.items.length}
                    </span>
                  </div>

                  {group.items.map(({ idx, concept }) => {
                    const passed = isLessonPassed(state, concept.id);
                    const unlocked = isLessonUnlocked(ALL_TRACKS, currentTrack, idx, state);
                    const isActive = idx === lessonIdx;
                    return (
                      <button
                        key={concept.id}
                        className={`lesson-node ${isActive ? 'active' : ''} ${
                          passed ? 'passed' : ''
                        } ${!unlocked ? 'locked' : ''}`}
                        onClick={() => handleSelectLesson(idx)}
                      >
                        <span className="lesson-node-num">
                          {passed ? (
                            <CheckCircle2 size={14} />
                          ) : unlocked ? (
                            idx + 1
                          ) : (
                            <Lock size={12} />
                          )}
                        </span>
                        <span
                          style={{
                            flex: 1,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                          title={`Bài ${idx + 1}: ${concept.title}`}
                        >
                          {concept.title}
                        </span>
                        {isActive && !passed && (
                          <PlayCircle size={15} style={{ flexShrink: 0, color: 'var(--primary)' }} />
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })}

            {/* Final Track Test Gate at Bottom of Rail */}
            <div style={{ paddingTop: 10, borderTop: '1px solid var(--border)' }}>
              <button
                className={`btn btn-sm ${trackProgress.quizUnlocked ? 'btn-emerald' : ''}`}
                style={{
                  width: '100%',
                  justifyContent: 'flex-start',
                  opacity: trackProgress.quizUnlocked ? 1 : 0.65,
                  cursor: trackProgress.quizUnlocked ? 'pointer' : 'not-allowed',
                }}
                disabled={!trackProgress.quizUnlocked}
                onClick={() => onStartTrackQuiz(currentTrack.id)}
              >
                {trackProgress.quizPassed ? (
                  <Trophy size={15} />
                ) : trackProgress.quizUnlocked ? (
                  <Unlock size={15} />
                ) : (
                  <Lock size={15} />
                )}
                <span>
                  {trackProgress.quizPassed
                    ? 'Test Chặng (Đã Pass ✓)'
                    : trackProgress.quizUnlocked
                    ? 'MỞ KHÓA: Test Chặng (10 câu)!'
                    : `Khóa: Test Chặng (${trackProgress.passedCount}/${trackProgress.total})`}
                </span>
              </button>
            </div>
          </aside>

          {/* Right Stage: Focused Single Lesson OR Active-Recall Key Gate */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Top Lesson Bar + 2-Step Phase Switcher */}
            <div className="card" style={{ padding: '16px 20px' }}>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  marginBottom: 10,
                }}
              >
                <div className="chip-row">
                  <span
                    className="pill"
                    style={{
                      background: currentTrack.accentColor,
                      color: '#fff',
                      borderColor: 'transparent',
                    }}
                  >
                    Bài {lessonIdx + 1} / {currentTrack.concepts.length}
                  </span>
                  <span className={`pill ${LEVEL_META[currentLesson.level].pillClass}`}>
                    {LEVEL_META[currentLesson.level].label}
                  </span>
                  <span className="pill">{currentLesson.moduleName}</span>
                  {passedThisLesson && (
                    <span className="pill pill-basic">
                      <CheckCircle2 size={12} /> Đã Pass Viết Key
                    </span>
                  )}
                </div>

                {/* Phase Switcher */}
                <div className="chip-row">
                  <button
                    className={`btn btn-sm ${phase === 'study' ? 'btn-primary' : ''}`}
                    onClick={() => setPhase('study')}
                  >
                    <BookOpen size={14} /> Bước 1: Học bài
                  </button>
                  <button
                    className={`btn btn-sm ${phase === 'recall' ? 'btn-emerald' : ''}`}
                    onClick={() => {
                      setPhase('recall');
                      setEvaluation(null);
                      setJustUnlockedNext(false);
                    }}
                  >
                    <KeyRound size={14} /> Bước 2: Viết lại Key ({requiredKeyCount}/{currentKeys.length})
                  </button>
                </div>
              </div>

              <h2 style={{ margin: 0, fontSize: 23, fontWeight: 800, lineHeight: 1.25 }}>
                {currentLesson.title}
              </h2>
            </div>

            {/* PHASE 1: STUDY CONTENT */}
            {phase === 'study' && (
              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {/* Essence */}
                <div
                  style={{
                    padding: '14px 18px',
                    borderRadius: 12,
                    background: 'var(--primary-soft)',
                    border: '1px solid var(--primary-border)',
                    borderLeft: `4px solid ${currentTrack.accentColor}`,
                  }}
                >
                  <div
                    style={{
                      fontSize: 11.5,
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      color: currentTrack.accentColor,
                      marginBottom: 4,
                    }}
                  >
                    1 câu chốt bản chất
                  </div>
                  <div style={{ fontSize: 15.5, fontWeight: 700, lineHeight: 1.5 }}>
                    {currentLesson.essence}
                  </div>
                </div>

                {/* Mechanism */}
                {currentLesson.mechanism.length > 0 && (
                  <div>
                    <div
                      style={{
                        fontSize: 12.5,
                        fontWeight: 800,
                        textTransform: 'uppercase',
                        color: 'var(--text-subtle)',
                        marginBottom: 8,
                      }}
                    >
                      Cơ chế bên trong &amp; Ý cốt lõi
                    </div>
                    <ul style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {currentLesson.mechanism.map((m, i) => (
                        <li key={i} style={{ fontSize: 14.3 }}>
                          {m}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Diagram */}
                {currentLesson.diagramId && <VisualDiagram id={currentLesson.diagramId} />}

                {/* Examples */}
                {currentLesson.examples && currentLesson.examples.length > 0 && (
                  <div>
                    <div
                      style={{
                        fontSize: 12.5,
                        fontWeight: 800,
                        textTransform: 'uppercase',
                        color: 'var(--text-subtle)',
                        marginBottom: 6,
                      }}
                    >
                      Ví dụ thực tế
                    </div>
                    <ul style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 5 }}>
                      {currentLesson.examples.map((ex, i) => (
                        <li key={i} style={{ fontSize: 14, color: 'var(--text-muted)' }}>
                          {ex}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Code */}
                {currentLesson.codeSnippet && (
                  <div>
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 700,
                        color: 'var(--text-subtle)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <Code2 size={14} /> Minh họa code ({currentLesson.codeLang || 'java'})
                    </div>
                    <pre className="code-block">
                      <code>{currentLesson.codeSnippet}</code>
                    </pre>
                  </div>
                )}

                {/* Traps */}
                {currentLesson.traps.length > 0 && (
                  <div className="trap-box" style={{ marginTop: 0 }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 7,
                        fontSize: 13.5,
                        fontWeight: 800,
                        color: 'var(--rose)',
                        marginBottom: 6,
                      }}
                    >
                      <AlertTriangle size={15} /> Điểm hay nhầm &amp; Bẫy phỏng vấn
                    </div>
                    <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {currentLesson.traps.map((tr, i) => (
                        <li key={i} style={{ fontSize: 13.8 }}>
                          {tr}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Interview Tip */}
                {currentLesson.interviewTip && (
                  <div className="tip-box" style={{ marginTop: 0 }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 7,
                        fontSize: 13.5,
                        fontWeight: 800,
                        color: 'var(--emerald)',
                        marginBottom: 4,
                      }}
                    >
                      <Sparkles size={15} /> Cách trả lời ăn điểm phỏng vấn
                    </div>
                    <div style={{ fontSize: 13.8 }}>{currentLesson.interviewTip}</div>
                  </div>
                )}

                {/* Recall Keys Preview Box */}
                <div
                  style={{
                    padding: '14px 16px',
                    borderRadius: 12,
                    background: 'var(--amber-soft)',
                    border: '1px solid var(--amber-border)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 7,
                      fontSize: 13,
                      fontWeight: 800,
                      color: 'var(--amber)',
                      marginBottom: 8,
                    }}
                  >
                    <KeyRound size={15} />
                    {currentKeys.length} Key cốt lõi cần nhớ để qua bài (cần viết trúng tối thiểu {requiredKeyCount}/{currentKeys.length} key ở Bước 2):
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                    {currentKeys.map((k, idx) => (
                      <div key={idx} style={{ fontSize: 13.5, fontWeight: 600 }}>
                        {idx + 1}. {k.label}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Previously saved recall note if already passed */}
                {savedRecord && (
                  <div
                    style={{
                      padding: '12px 15px',
                      borderRadius: 10,
                      background: 'var(--emerald-soft)',
                      border: '1px solid var(--emerald-border)',
                      fontSize: 13.5,
                    }}
                  >
                    <div style={{ fontWeight: 800, color: 'var(--emerald)', marginBottom: 4 }}>
                      ✓ Bản tóm tắt Key bạn đã vượt qua ({savedRecord.matchedCount}/{savedRecord.totalKeys} key · {savedRecord.passedAt}):
                    </div>
                    <div style={{ fontStyle: 'italic', color: 'var(--text)' }}>"{savedRecord.answer}"</div>
                  </div>
                )}

                {/* Action Footer */}
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                    paddingTop: 12,
                    borderTop: '1px solid var(--border)',
                  }}
                >
                  <button
                    className="btn btn-sm"
                    disabled={lessonIdx === 0}
                    onClick={() => handleSelectLesson(lessonIdx - 1)}
                  >
                    <ArrowLeft size={14} /> Bài trước
                  </button>

                  <div className="chip-row">
                    {passedThisLesson && hasNextLesson && nextLessonUnlocked && (
                      <button className="btn btn-emerald" onClick={handleGoNextLesson}>
                        Sang Bài {lessonIdx + 2}: {nextLesson?.title} <ArrowRight size={15} />
                      </button>
                    )}
                    <button
                      className={`btn ${passedThisLesson ? '' : 'btn-primary'}`}
                      onClick={() => {
                        setPhase('recall');
                        if (!passedThisLesson) setDraftAnswer('');
                        setEvaluation(null);
                        setJustUnlockedNext(false);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    >
                      <KeyRound size={15} />
                      {passedThisLesson
                        ? 'Luyện viết lại Key bài này'
                        : hasNextLesson
                        ? `Tôi đã học xong → Viết lại Key mở Bài ${lessonIdx + 2}`
                        : 'Tôi đã học xong → Viết lại Key mở Test Chặng'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* PHASE 2: ACTIVE RECALL KEY TEST GATE */}
            {phase === 'recall' && (
              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <KeyRound size={20} color="#4f46e5" />
                    <div>
                      <div style={{ fontSize: 16.5, fontWeight: 800 }}>
                        Kiểm tra viết lại Key — Mở khóa {hasNextLesson ? `Bài ${lessonIdx + 2}` : 'Test Chặng'}
                      </div>
                      <div style={{ fontSize: 12.8, color: 'var(--text-muted)' }}>
                        Lý thuyết đã được che lại. Hãy tự diễn đạt bản chất &amp; các từ khóa cốt lõi của <strong>{currentLesson.title}</strong>.
                      </div>
                    </div>
                  </div>
                  <button className="btn btn-sm" onClick={() => setPhase('study')}>
                    <ArrowLeft size={14} /> Quay lại xem lý thuyết
                  </button>
                </div>

                {/* Rule & Optional Hint Bar */}
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px 14px',
                    borderRadius: 10,
                    background: 'var(--surface-2)',
                    border: '1px solid var(--border)',
                    fontSize: 13,
                  }}
                >
                  <span>
                    Điều kiện Pass: nhắc trúng tối thiểu <strong>{requiredKeyCount} / {currentKeys.length} key</strong> cốt lõi (tiếng Việt có/không dấu hoặc thuật ngữ tiếng Anh đều được nhận diện).
                  </span>
                  <button
                    className="btn btn-sm"
                    onClick={() => setShowKeyHints((v) => !v)}
                  >
                    {showKeyHints ? <EyeOff size={14} /> : <Eye size={14} />}
                    {showKeyHints ? 'Ẩn gợi ý' : 'Gợi ý khung key'}
                  </button>
                </div>

                {showKeyHints && (
                  <div
                    style={{
                      padding: '12px 15px',
                      borderRadius: 10,
                      background: 'var(--amber-soft)',
                      border: '1px solid var(--amber-border)',
                      fontSize: 13,
                    }}
                  >
                    <div style={{ fontWeight: 800, color: 'var(--amber)', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Lightbulb size={15} /> Gợi ý các mảng ý cần đề cập (không sao chép nguyên văn — hãy tự diễn đạt!):
                    </div>
                    <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {currentKeys.map((k, idx) => (
                        <li key={idx}>
                          Ý {idx + 1}: {k.label.slice(0, Math.min(28, Math.ceil(k.label.length * 0.52)))}...
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Answer Input */}
                <div>
                  <textarea
                    className="recall-textarea"
                    value={draftAnswer}
                    onChange={(e) => setDraftAnswer(e.target.value)}
                    onKeyDown={(e) => {
                      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                        e.preventDefault();
                        handleGradeRecall();
                      }
                    }}
                    placeholder={`Ví dụ: ${currentLesson.title} dùng để... cơ chế hoạt động là... điểm cần lưu ý/tránh là... (Nhấn Ctrl/Cmd + Enter để chấm ngay)`}
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 12, color: 'var(--text-subtle)' }}>
                    <span>Gõ tự nhiên theo cách bạn sẽ trả lời nhà tuyển dụng</span>
                    <span>{draftAnswer.trim().length} ký tự · Ctrl/Cmd + Enter để nộp</span>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                  <button
                    className="btn btn-primary"
                    disabled={draftAnswer.trim().length === 0}
                    onClick={handleGradeRecall}
                  >
                    <CheckCircle2 size={16} /> Chấm Key &amp; Mở khóa
                  </button>
                </div>

                {/* Evaluation Result Panel */}
                {evaluation && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div
                      className={evaluation.passed ? 'tip-box' : 'trap-box'}
                      style={{ marginTop: 0 }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          fontSize: 16,
                          fontWeight: 800,
                          color: evaluation.passed ? 'var(--emerald)' : 'var(--rose)',
                        }}
                      >
                        {evaluation.passed ? (
                          <>
                            <Award size={20} /> PASS! Bạn đã viết trúng {evaluation.matchedCount}/{evaluation.totalKeys} Key cốt lõi ({evaluation.scorePct}%)
                          </>
                        ) : (
                          <>
                            <XCircle size={20} /> Chưa đạt ({evaluation.matchedCount}/{evaluation.totalKeys} key — cần tối thiểu {evaluation.requiredCount} key)
                          </>
                        )}
                      </div>

                      {evaluation.tooShort && (
                        <div style={{ fontSize: 13.5, marginTop: 6 }}>
                          Câu trả lời hơi ngắn. Hãy diễn đạt đầy đủ thành 1–2 câu rõ nghĩa kèm các từ khóa cốt lõi nhé!
                        </div>
                      )}

                      {evaluation.passed && justUnlockedNext && (
                        <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
                          {hasNextLesson ? (
                            <button className="btn btn-emerald" onClick={handleGoNextLesson}>
                              <Unlock size={16} /> Đã mở khóa! Sang Bài {lessonIdx + 2}: {nextLesson?.title}{' '}
                              <ArrowRight size={15} />
                            </button>
                          ) : (
                            <button
                              className="btn btn-emerald"
                              onClick={() => onStartTrackQuiz(currentTrack.id)}
                            >
                              <Trophy size={16} /> Đã hoàn thành 100% Chặng! Mở khóa &amp; Làm Test Chặng ngay{' '}
                              <ArrowRight size={15} />
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Per-key detailed breakdown */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--text-subtle)', textTransform: 'uppercase' }}>
                        Đối chiếu từng Key cốt lõi:
                      </div>
                      {evaluation.results.map((r, idx) => (
                        <div
                          key={idx}
                          className={`key-result-item ${r.matched ? 'matched' : 'missed'}`}
                        >
                          {r.matched ? (
                            <CheckCircle2 size={18} color="#059669" style={{ flexShrink: 0, marginTop: 1 }} />
                          ) : (
                            <XCircle size={18} color="#e11d48" style={{ flexShrink: 0, marginTop: 1 }} />
                          )}
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 700 }}>{r.key.label}</div>
                            <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>
                              {r.matched
                                ? `Đã nhận diện ý đúng qua từ khóa "${r.matchedAlias}"`
                                : 'Chưa thấy ý này trong bài viết — hãy bổ sung vào khung trên rồi bấm Chấm lại!'}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: VISUAL DIAGRAMS */}
      {subTab === 'diagrams' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>
              {showAllDiagrams || trackDiagramIds.length === 0
                ? `Đang hiển thị toàn bộ ${ALL_DIAGRAMS.length} sơ đồ kiến trúc & cơ chế trực quan`
                : `Đang hiển thị ${visibleDiagrams.length} sơ đồ gắn trực tiếp với chủ đề ${currentTrack.shortTitle}`}
            </div>
            {trackDiagramIds.length > 0 && (
              <button className="btn btn-sm" onClick={() => setShowAllDiagrams((v) => !v)}>
                {showAllDiagrams
                  ? `Chỉ xem sơ đồ của ${currentTrack.shortTitle}`
                  : `Xem toàn bộ ${ALL_DIAGRAMS.length} sơ đồ`}
              </button>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {visibleDiagrams.map((d) => (
              <div key={d.id} className="card">
                <VisualDiagram id={d.id} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: COMPARISONS */}
      {subTab === 'comparisons' && (
        <div className="grid-2">
          {currentTrack.comparisons.map((cmp) => (
            <div
              key={cmp.id}
              className="card"
              style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <GitCompare size={18} color={currentTrack.accentColor} />
                <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 800 }}>{cmp.pair}</h3>
              </div>

              <div>
                <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-subtle)', textTransform: 'uppercase' }}>
                  Khác biệt cốt lõi
                </div>
                <ul style={{ margin: '5px 0 0', paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {cmp.diff.map((d, i) => (
                    <li key={i} style={{ fontSize: 13.5 }}>
                      {d}
                    </li>
                  ))}
                </ul>
              </div>

              {cmp.when.length > 0 && (
                <div>
                  <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--emerald)', textTransform: 'uppercase' }}>
                    Khi nào chọn
                  </div>
                  <ul style={{ margin: '5px 0 0', paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {cmp.when.map((w, i) => (
                      <li key={i} style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>
                        {w}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {cmp.trap && (
                <div className="trap-box" style={{ marginTop: 'auto' }}>
                  <div style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--rose)', marginBottom: 3 }}>
                    Điểm dễ nhầm khi bị hỏi xoáy
                  </div>
                  <div style={{ fontSize: 13 }}>{cmp.trap}</div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
