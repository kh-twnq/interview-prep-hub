import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Code2,
  ExternalLink,
  Eye,
  EyeOff,
  GitCompare,
  KeyRound,
  Layers,
  ListChecks,
  Lock,
  Network,
  PlayCircle,
  Trophy,
  Unlock,
  XCircle,
} from 'lucide-react';
import { ALL_TRACKS, LEVEL_META } from '../data';
import type { useProgressStore } from '../data/store';
import { ALL_DIAGRAMS, VisualDiagram } from '../components/VisualDiagrams';
import { ClozeDragGame } from '../components/ClozeDragGame';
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
type CodeTab = 'both' | 'before' | 'after';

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
      (t) =>
        isTrackUnlocked(ALL_TRACKS, t.id, state) &&
        !getTrackProgress(t, state).allLessonsPassed,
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
  const [recallMode, setRecallMode] = useState<'cloze' | 'write'>('cloze');
  const [codeTab, setCodeTab] = useState<CodeTab>('both');
  const [showKeysPreview, setShowKeysPreview] = useState<boolean>(false);
  const [draftAnswer, setDraftAnswer] = useState<string>('');
  const [evaluation, setEvaluation] = useState<RecallEvaluation | null>(null);
  const [showKeyHints, setShowKeyHints] = useState<boolean>(false);
  const [justUnlockedNext, setJustUnlockedNext] = useState<boolean>(false);

  useEffect(() => {
    if (initialTrackId && ALL_TRACKS.some((t) => t.id === initialTrackId)) {
      if (isTrackUnlocked(ALL_TRACKS, initialTrackId, state)) {
        setSelectedTrackId(initialTrackId);
        const t = ALL_TRACKS.find((x) => x.id === initialTrackId);
        if (t) setLessonIdx(getTrackProgress(t, state).currentLessonIdx);
        setPhase('study');
        setSubTab('sequential');
        setLockedNotice(null);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTrackId]);

  const currentLesson = currentTrack?.concepts[lessonIdx] || currentTrack?.concepts[0];

  useEffect(() => {
    if (!currentLesson) return;
    const saved = state.passedLessons[currentLesson.id];
    setDraftAnswer(saved?.answer || '');
    setEvaluation(null);
    setShowKeyHints(false);
    setShowKeysPreview(false);
    setJustUnlockedNext(false);
    setCodeTab('both');
    setPhase('study');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentLesson?.id]);

  const moduleGroups = useMemo(() => {
    if (!currentTrack) return [];
    const groups: {
      moduleName: string;
      items: { idx: number; concept: (typeof currentTrack.concepts)[0] }[];
    }[] = [];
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

  const guide = currentLesson.guide;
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
        `Chặng ${idx + 1} đang khóa. Hãy hoàn thành các bài và Pass Test Chặng ${idx} (${prev?.shortTitle}) từ 70% trở lên để mở khóa — hoặc bật "Mở sẵn mọi Chặng" nếu cần ôn gấp.`,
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <div>
          <h1 className="page-title" style={{ fontSize: 20 }}>
            Học Từng Bài Trọng Tâm
          </h1>
          <p className="page-subtitle" style={{ fontSize: 12.5, marginTop: 2 }}>
            Đọc gọn trong 30 giây → Chơi mini-game kéo từ điền chỗ trống để mở bài tiếp theo
          </p>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            padding: 3,
            borderRadius: 9,
            background: 'var(--surface)',
            border: '1px solid var(--border)',
          }}
        >
          <button
            type="button"
            className={`btn btn-sm ${state.sequentialMode === 'strict' ? 'btn-primary' : ''}`}
            style={{ border: 'none' }}
            aria-pressed={state.sequentialMode === 'strict'}
            onClick={() => {
              store.setSequentialMode('strict');
              setLockedNotice(null);
            }}
          >
            <Lock size={13} aria-hidden="true" /> Tuần tự 1 → 9
          </button>
          <button
            type="button"
            className={`btn btn-sm ${state.sequentialMode === 'track-free' ? 'btn-primary' : ''}`}
            style={{ border: 'none' }}
            aria-pressed={state.sequentialMode === 'track-free'}
            onClick={() => {
              store.setSequentialMode('track-free');
              setLockedNotice(null);
            }}
          >
            <Unlock size={13} aria-hidden="true" /> Mở mọi Chặng
          </button>
        </div>
      </div>

      {/* Single-Row Compact 9-Track Selector so Cloze Board + Word Bank stay above the fold */}
      <div className="track-strip" role="region" aria-label="Chọn chặng học">
        {ALL_TRACKS.map((t) => {
          const unlocked = isTrackUnlocked(ALL_TRACKS, t.id, state);
          const prog = getTrackProgress(t, state);
          const active = t.id === currentTrack.id;
          return (
            <button
              key={t.id}
              type="button"
              className={`chip ${active ? 'active' : ''} ${!unlocked ? 'chip-locked' : ''}`}
              aria-current={active ? 'true' : undefined}
              aria-label={`Chặng ${t.order}: ${t.shortTitle} (${prog.passedCount}/${prog.total})${!unlocked ? ' — Đang khóa' : ''}`}
              onClick={() => handleSelectTrack(t.id)}
            >
              {!unlocked ? (
                <Lock size={11} style={{ verticalAlign: '-1px', marginRight: 4 }} aria-hidden="true" />
              ) : prog.quizPassed ? (
                <Trophy size={11} style={{ verticalAlign: '-1px', marginRight: 4 }} aria-hidden="true" />
              ) : prog.allLessonsPassed ? (
                <CheckCircle2 size={11} style={{ verticalAlign: '-1px', marginRight: 4 }} aria-hidden="true" />
              ) : null}
              {t.order}. {t.shortTitle}{' '}
              <span className="tabular" style={{ opacity: active ? 0.9 : 0.78, fontSize: 11 }}>
                ({prog.passedCount}/{prog.total})
              </span>
            </button>
          );
        })}
      </div>

      {lockedNotice && (
        <div
          role="status"
          aria-live="polite"
          className="trap-box"
          style={{
            marginTop: 0,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, fontWeight: 500 }}>
            <Lock size={16} color="var(--rose)" aria-hidden="true" />
            <span>{lockedNotice}</span>
          </div>
          <button type="button" className="btn btn-sm" onClick={() => setLockedNotice(null)}>
            Đóng
          </button>
        </div>
      )}

      {/* Compact Sub-Tabs + Quick Actions */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
          borderBottom: '1px solid var(--border)',
          paddingBottom: 10,
        }}
      >
        <div className="chip-row">
          <button
            className={`btn btn-sm ${subTab === 'sequential' ? 'btn-primary' : ''}`}
            onClick={() => setSubTab('sequential')}
          >
            <BookOpen size={14} /> Bài học tuần tự ({trackProgress.passedCount}/{trackProgress.total})
          </button>
          <button
            className={`btn btn-sm ${subTab === 'diagrams' ? 'btn-primary' : ''}`}
            onClick={() => setSubTab('diagrams')}
          >
            <Network size={14} /> Sơ đồ minh họa ({ALL_DIAGRAMS.length} SVG)
          </button>
          <button
            className={`btn btn-sm ${subTab === 'comparisons' ? 'btn-primary' : ''}`}
            onClick={() => setSubTab('comparisons')}
          >
            <GitCompare size={14} /> Bảng phân biệt hay nhầm ({currentTrack.comparisons.length})
          </button>
        </div>

        <div className="chip-row">
          <button className="btn btn-sm" onClick={() => onStartTrackFlashcards(currentTrack.id)}>
            <Layers size={14} /> Flashcard
          </button>
          <button
            className={`btn btn-sm ${trackProgress.quizUnlocked ? 'btn-emerald' : ''}`}
            disabled={!trackProgress.quizUnlocked}
            style={!trackProgress.quizUnlocked ? { opacity: 0.6, cursor: 'not-allowed' } : undefined}
            onClick={() => onStartTrackQuiz(currentTrack.id)}
          >
            {trackProgress.quizUnlocked ? <ClipboardCheck size={14} /> : <Lock size={14} />}
            {trackProgress.quizUnlocked
              ? 'Vào Test Chặng'
              : `Test Chặng (${trackProgress.passedCount}/${trackProgress.total})`}
          </button>
        </div>
      </div>

      {/* TAB 1: CLEAN EDITORIAL DOCS READER + ACTIVE RECALL GATE */}
      {subTab === 'sequential' && (
        <div className="lesson-layout">
          {/* Left Rail: Course Outline */}
          <aside className="lesson-rail">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingBottom: 8,
                borderBottom: '1px solid var(--border)',
              }}
            >
              <span style={{ fontSize: 12, fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-subtle)' }}>
                Mục lục Chặng {currentTrack.order}
              </span>
              <span className="pill pill-primary">
                {trackProgress.passedCount}/{trackProgress.total}
              </span>
            </div>

            {moduleGroups.map((group) => {
              const modPassed = group.items.filter((it) => isLessonPassed(state, it.concept.id)).length;
              return (
                <div key={group.moduleName} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: 11.5,
                      fontWeight: 800,
                      color: 'var(--text-subtle)',
                      padding: '6px 6px 2px',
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
                        type="button"
                        className={`lesson-node ${isActive ? 'active' : ''} ${
                          passed ? 'passed' : ''
                        } ${!unlocked ? 'locked' : ''}`}
                        aria-current={isActive ? 'step' : undefined}
                        aria-label={`Bài ${idx + 1}: ${concept.title}${passed ? ' — Đã hoàn thành' : !unlocked ? ' — Đang khóa' : ''}`}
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
                          <PlayCircle size={14} style={{ flexShrink: 0, color: 'var(--primary)' }} />
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })}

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
                  <Trophy size={14} />
                ) : trackProgress.quizUnlocked ? (
                  <Unlock size={14} />
                ) : (
                  <Lock size={14} />
                )}
                <span>
                  {trackProgress.quizPassed
                    ? 'Test Chặng (Đã Pass ✓)'
                    : trackProgress.quizUnlocked
                    ? 'MỞ KHÓA: Test Chặng!'
                    : `Khóa: Test Chặng (${trackProgress.passedCount}/${trackProgress.total})`}
                </span>
              </button>
            </div>
          </aside>

          {/* Right Stage: Blog/Docs Article OR Key Recall Test */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
            {/* PHASE 1: COMPACT 30-SECOND LESSON */}
            {phase === 'study' && (
              <article className="doc-article" style={{ padding: '24px 28px' }}>
                {/* Clean Breadcrumb */}
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                    marginBottom: 8,
                  }}
                >
                  <div className="doc-breadcrumb" style={{ marginBottom: 0 }}>
                    <span style={{ color: 'var(--text)', fontWeight: 600 }}>
                      Chặng {currentTrack.order}: {currentTrack.shortTitle}
                    </span>
                    <ChevronRight size={13} />
                    <span>{currentLesson.moduleName}</span>
                    <ChevronRight size={13} />
                    <span>
                      Bài {lessonIdx + 1}/{currentTrack.concepts.length}
                    </span>
                  </div>

                  <div className="chip-row">
                    <span className={`pill ${LEVEL_META[currentLesson.level].pillClass}`}>
                      {LEVEL_META[currentLesson.level].label}
                    </span>
                    {passedThisLesson && (
                      <span className="pill pill-basic">
                        <CheckCircle2 size={12} /> Đã Pass
                      </span>
                    )}
                  </div>
                </div>

                {/* Title */}
                <h2 style={{ margin: '4px 0 12px', fontSize: 24, fontWeight: 700, letterSpacing: '-0.025em', lineHeight: 1.25 }}>
                  {currentLesson.title}
                </h2>

                {guide ? (
                  <>
                    {/* 2-Line Instant Summary: What + Why */}
                    <div
                      style={{
                        padding: '13px 16px',
                        borderRadius: 9,
                        background: 'var(--surface-2)',
                        border: '1px solid var(--border)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                      }}
                    >
                      <div style={{ fontSize: 14.5, lineHeight: 1.6 }}>
                        <strong>Là gì:</strong> {guide.whatIsIt}
                      </div>
                      <div style={{ fontSize: 14, lineHeight: 1.6, color: 'var(--text-muted)' }}>
                        <strong style={{ color: 'var(--text)' }}>Tại sao cần:</strong> {guide.problem}
                      </div>
                    </div>

                    {/* 3 Core Points */}
                    <section className="doc-section">
                      <h3 className="doc-h3">
                        <ListChecks size={15} color="var(--text-subtle)" />
                        Ý cốt lõi cần nắm
                      </h3>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {guide.howItWorks.map((step, sIdx) => (
                          <div key={sIdx} style={{ display: 'flex', gap: 10, alignItems: 'baseline', fontSize: 14.3, lineHeight: 1.6 }}>
                            <span style={{ fontWeight: 700, color: 'var(--text-subtle)', fontSize: 12.5, minWidth: 16 }}>
                              {sIdx + 1}.
                            </span>
                            <span>
                              <strong>{step.title}:</strong> {step.detail}
                            </span>
                          </div>
                        ))}
                      </div>
                      {currentLesson.diagramId && (
                        <div style={{ marginTop: 14 }}>
                          <VisualDiagram id={currentLesson.diagramId} />
                        </div>
                      )}
                    </section>

                    {/* Compact Code Example (Side-by-side when Before/After exists) */}
                    <section className="doc-section">
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 8,
                          marginBottom: 10,
                        }}
                      >
                        <h3 className="doc-h3" style={{ marginBottom: 0 }}>
                          <Code2 size={15} color="var(--text-subtle)" />
                          {guide.codeExample.title}
                        </h3>
                        {guide.codeExample.beforeCode && (
                          <div className="chip-row">
                            {(
                              [
                                ['both', 'Song song'],
                                ['before', 'Sai / Cũ'],
                                ['after', 'Chuẩn'],
                              ] as const
                            ).map(([tab, label]) => (
                              <button
                                key={tab}
                                className={`chip ${codeTab === tab ? 'active' : ''}`}
                                style={{ fontSize: 11.5, padding: '3px 9px' }}
                                onClick={() => setCodeTab(tab)}
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className={guide.codeExample.beforeCode && codeTab === 'both' ? 'code-grid-2' : ''}>
                        {guide.codeExample.beforeCode && (codeTab === 'both' || codeTab === 'before') && (
                          <div className="code-panel">
                            <div className="code-panel-header bad">
                              <span>{guide.codeExample.beforeLabel || 'Sai / Cũ'}</span>
                              <span style={{ opacity: 0.7 }}>{guide.codeExample.lang}</span>
                            </div>
                            <pre>
                              <code>{guide.codeExample.beforeCode}</code>
                            </pre>
                          </div>
                        )}

                        {(codeTab === 'both' || codeTab === 'after' || !guide.codeExample.beforeCode) && (
                          <div className="code-panel">
                            <div className="code-panel-header good">
                              <span>{guide.codeExample.afterLabel || 'Chuẩn'}</span>
                              <span style={{ opacity: 0.7 }}>{guide.codeExample.lang}</span>
                            </div>
                            <pre>
                              <code>{guide.codeExample.afterCode}</code>
                            </pre>
                          </div>
                        )}
                      </div>
                    </section>

                    {/* Pitfalls — Razor Sharp */}
                    {guide.pitfalls.length > 0 && (
                      <section className="doc-section" style={{ paddingBottom: 14 }}>
                        <div className="trap-box" style={{ marginTop: 0, padding: '11px 15px' }}>
                          <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--rose)', marginBottom: 6 }}>
                            Bẫy hay gặp khi phỏng vấn
                          </div>
                          <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4 }}>
                            {guide.pitfalls.map((item, i) => (
                              <li key={i} style={{ fontSize: 13.8, lineHeight: 1.58 }}>
                                {item}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </section>
                    )}

                    {/* Compact Docs Links Row */}
                    {guide.references.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, paddingTop: 4 }}>
                        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-subtle)' }}>Đọc thêm:</span>
                        {guide.references.map((ref, idx) => (
                          <a
                            key={idx}
                            href={ref.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ref-card"
                            style={{ padding: '4px 10px', fontSize: 12 }}
                          >
                            <span>{ref.source} · {ref.title}</span>
                            <ExternalLink size={12} />
                          </a>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <section className="doc-section">
                    <p className="doc-p">{currentLesson.essence}</p>
                    {currentLesson.diagramId && <VisualDiagram id={currentLesson.diagramId} />}
                  </section>
                )}

                {/* Compact Step 2 Action Bar */}
                <div
                  style={{
                    marginTop: 18,
                    padding: '14px 16px',
                    borderRadius: 10,
                    background: 'var(--surface-2)',
                    border: '1px solid var(--border)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                >
                  {showKeysPreview && (
                    <div
                      style={{
                        padding: '10px 13px',
                        borderRadius: 8,
                        background: 'var(--surface)',
                        border: '1px solid var(--border)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 4,
                      }}
                    >
                      {currentKeys.map((k, idx) => (
                        <div key={idx} style={{ fontSize: 13, fontWeight: 500 }}>
                          {idx + 1}. {k.label}
                        </div>
                      ))}
                    </div>
                  )}

                  {savedRecord && (
                    <div
                      style={{
                        padding: '8px 12px',
                        borderRadius: 8,
                        background: 'var(--emerald-soft)',
                        border: '1px solid var(--emerald-border)',
                        fontSize: 12.8,
                      }}
                    >
                      <strong style={{ color: 'var(--emerald)' }}>
                        ✓ Đã Pass ({savedRecord.matchedCount}/{savedRecord.totalKeys} key):
                      </strong>{' '}
                      <span style={{ fontStyle: 'italic' }}>"{savedRecord.answer}"</span>
                    </div>
                  )}

                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <div className="chip-row">
                      <button
                        className="btn btn-sm"
                        disabled={lessonIdx === 0}
                        onClick={() => handleSelectLesson(lessonIdx - 1)}
                      >
                        <ArrowLeft size={14} /> Bài trước
                      </button>
                      <button
                        className="btn btn-sm"
                        onClick={() => setShowKeysPreview((v) => !v)}
                      >
                        {showKeysPreview ? <EyeOff size={13} /> : <Eye size={13} />}
                        {showKeysPreview ? 'Ẩn Key' : `${currentKeys.length} Key cần nhớ`}
                      </button>
                    </div>

                    <div className="chip-row">
                      {passedThisLesson && hasNextLesson && nextLessonUnlocked && (
                        <button className="btn btn-sm btn-emerald" onClick={handleGoNextLesson}>
                          Sang Bài {lessonIdx + 2} <ArrowRight size={14} />
                        </button>
                      )}
                      <button
                        className={`btn btn-sm ${passedThisLesson ? '' : 'btn-primary'}`}
                        onClick={() => {
                          setPhase('recall');
                          setRecallMode(currentLesson.clozeGame ? 'cloze' : 'write');
                          if (!passedThisLesson) setDraftAnswer('');
                          setEvaluation(null);
                          setJustUnlockedNext(false);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                      >
                        <KeyRound size={14} />
                        {passedThisLesson
                          ? 'Chơi lại điền chỗ trống'
                          : hasNextLesson
                          ? `Điền chỗ trống mở Bài ${lessonIdx + 2}`
                          : 'Điền chỗ trống mở Test Chặng'}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            )}

            {/* PHASE 2: MINI-GAME DRAG-AND-DROP FILL-IN-THE-BLANK (WITH OPTIONAL FREE-WRITE) */}
            {phase === 'recall' && (
              <div className="doc-article" style={{ padding: '18px 22px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 10,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div className="doc-breadcrumb" style={{ marginBottom: 4 }}>
                      <span>Bước 2 / 2 · Mini-game mở khóa</span>
                      <ChevronRight size={13} />
                      <span>
                        Bài {lessonIdx + 1} / {currentTrack.concepts.length}
                      </span>
                    </div>
                    <h2 style={{ margin: 0, fontSize: 19, fontWeight: 700 }}>
                      {recallMode === 'cloze' && currentLesson.clozeGame
                        ? `Điền chỗ trống: ${currentLesson.title}`
                        : `Tự diễn đạt lại: ${currentLesson.title}`}
                    </h2>
                  </div>
                  <div className="chip-row">
                    {currentLesson.clozeGame && (
                      <div
                        style={{
                          display: 'flex',
                          gap: 3,
                          padding: 3,
                          borderRadius: 8,
                          border: '1px solid var(--border)',
                          background: 'var(--surface-2)',
                        }}
                      >
                        <button
                          className={`btn btn-sm ${recallMode === 'cloze' ? 'btn-primary' : ''}`}
                          style={{ border: 'none', padding: '4px 9px' }}
                          onClick={() => setRecallMode('cloze')}
                        >
                          Kéo thả từ
                        </button>
                        <button
                          className={`btn btn-sm ${recallMode === 'write' ? 'btn-primary' : ''}`}
                          style={{ border: 'none', padding: '4px 9px' }}
                          onClick={() => setRecallMode('write')}
                        >
                          Tự gõ
                        </button>
                      </div>
                    )}
                    <button className="btn btn-sm" onClick={() => setPhase('study')}>
                      <ArrowLeft size={14} /> Xem lại bài
                    </button>
                  </div>
                </div>

                {recallMode === 'cloze' && currentLesson.clozeGame ? (
                  <ClozeDragGame
                    lessonId={currentLesson.id}
                    lessonTitle={currentLesson.title}
                    game={currentLesson.clozeGame}
                    hasNextLesson={hasNextLesson}
                    nextLessonTitle={nextLesson?.title}
                    alreadyPassed={passedThisLesson}
                    onPass={(completedSentence, totalBlanks) => {
                      store.recordLessonPass(
                        currentLesson.id,
                        completedSentence,
                        totalBlanks,
                        totalBlanks,
                      );
                    }}
                    onGoNext={handleGoNextLesson}
                    onStartTrackQuiz={() => onStartTrackQuiz(currentTrack.id)}
                  />
                ) : (
                  <>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                    padding: '11px 15px',
                    borderRadius: 10,
                    background: 'var(--surface-2)',
                    border: '1px solid var(--border)',
                    fontSize: 13.2,
                  }}
                >
                  <span>
                    Điều kiện mở khóa {hasNextLesson ? `Bài ${lessonIdx + 2}` : 'Test Chặng'}: viết trúng tối thiểu{' '}
                    <strong>
                      {requiredKeyCount} / {currentKeys.length} key cốt lõi
                    </strong>
                    .
                  </span>
                  <button className="btn btn-sm" onClick={() => setShowKeyHints((v) => !v)}>
                    {showKeyHints ? <EyeOff size={14} /> : <Eye size={14} />}
                    {showKeyHints ? 'Ẩn gợi ý' : 'Gợi ý nhẹ'}
                  </button>
                </div>

                {showKeyHints && (
                  <div className="analogy-box" style={{ padding: '12px 16px' }}>
                    <div style={{ fontWeight: 800, color: 'var(--amber)', marginBottom: 6, fontSize: 13 }}>
                      Gợi ý các mảng ý cần nhắc tới:
                    </div>
                    <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {currentKeys.map((k, idx) => (
                        <li key={idx} style={{ fontSize: 13.5 }}>
                          Ý {idx + 1}: {k.label.slice(0, Math.min(30, Math.ceil(k.label.length * 0.55)))}...
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div>
                  <label htmlFor="recall-free-answer" style={{ display: 'block', fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>
                    Tự diễn đạt bằng lời của bạn:
                  </label>
                  <textarea
                    id="recall-free-answer"
                    name="recall-free-answer"
                    className="recall-textarea"
                    value={draftAnswer}
                    onChange={(e) => setDraftAnswer(e.target.value)}
                    onKeyDown={(e) => {
                      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                        e.preventDefault();
                        handleGradeRecall();
                      }
                    }}
                    placeholder={`Trả lời như khi đang nói với interviewer:\n- ${currentLesson.title} là gì / giải quyết bài toán nào?\n- Cơ chế bên trong hoạt động ra sao?\n- Điểm lưu ý hoặc bẫy nào cần tránh?\n(Nhấn Ctrl/Cmd + Enter để chấm ngay)`}
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 12, color: 'var(--text-subtle)' }}>
                    <span>Không cần viết văn hoa — chỉ cần đúng ý cốt lõi &amp; thuật ngữ chính</span>
                    <span>{draftAnswer.trim().length} ký tự · Ctrl/Cmd + Enter để nộp</span>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    className="btn btn-primary"
                    disabled={draftAnswer.trim().length === 0}
                    onClick={handleGradeRecall}
                  >
                    <CheckCircle2 size={16} /> Chấm bài &amp; Mở khóa
                  </button>
                </div>

                {evaluation && (
                  <div role="status" aria-live="polite" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div className={evaluation.passed ? 'tip-box' : 'trap-box'} style={{ marginTop: 0 }}>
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
                            <Award size={20} /> PASS! Bạn nhớ trúng {evaluation.matchedCount}/{evaluation.totalKeys} Key cốt lõi ({evaluation.scorePct}%)
                          </>
                        ) : (
                          <>
                            <XCircle size={20} /> Chưa đạt ({evaluation.matchedCount}/{evaluation.totalKeys} key — cần tối thiểu {evaluation.requiredCount} key)
                          </>
                        )}
                      </div>

                      {evaluation.tooShort && (
                        <div style={{ fontSize: 13.5, marginTop: 6 }}>
                          Câu trả lời hơi ngắn. Hãy diễn đạt đầy đủ thành 1–2 câu rõ nghĩa nhé!
                        </div>
                      )}

                      {evaluation.passed && justUnlockedNext && (
                        <div style={{ marginTop: 12 }}>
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
                              <Trophy size={16} /> Hoàn thành 100% Chặng! Vào làm Test Chặng ngay{' '}
                              <ArrowRight size={15} />
                            </button>
                          )}
                        </div>
                      )}
                    </div>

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
                                ? `Đã khớp ý đúng qua từ khóa "${r.matchedAlias}"`
                                : 'Còn thiếu ý này — bổ sung thêm vào ô trên rồi bấm Chấm lại!'}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                  </>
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
                <GitCompare size={17} color="var(--text-subtle)" />
                <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 800 }}>{cmp.pair}</h3>
              </div>

              <div>
                <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-subtle)', textTransform: 'uppercase' }}>
                  Khác biệt cốt lõi
                </div>
                <ul style={{ margin: '5px 0 0', paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 5 }}>
                  {cmp.diff.map((d, i) => (
                    <li key={i} style={{ fontSize: 14, lineHeight: 1.6 }}>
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
                  <ul style={{ margin: '5px 0 0', paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 5 }}>
                    {cmp.when.map((w, i) => (
                      <li key={i} style={{ fontSize: 14, lineHeight: 1.6, color: 'var(--text-muted)' }}>
                        {w}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {cmp.trap && (
                <div className="trap-box" style={{ marginTop: 'auto' }}>
                  <div style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--rose)', marginBottom: 3 }}>
                    <AlertTriangle size={13} style={{ verticalAlign: '-2px', marginRight: 5 }} />
                    Điểm dễ nhầm khi bị hỏi xoáy
                  </div>
                  <div style={{ fontSize: 13.5 }}>{cmp.trap}</div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
