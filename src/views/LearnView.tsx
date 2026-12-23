import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookMarked,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Code2,
  ExternalLink,
  Eye,
  EyeOff,
  GitCompare,
  HelpCircle,
  KeyRound,
  Layers,
  Lightbulb,
  ListChecks,
  Lock,
  Network,
  PlayCircle,
  Sparkles,
  Trophy,
  Unlock,
  XCircle,
} from 'lucide-react';
import { ALL_TRACKS, LEVEL_META } from '../data';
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

  const scrollToSec = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Top Row: Track Switcher + Mode Toggle */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <div>
          <h1 className="page-title" style={{ fontSize: 22 }}>
            Học Từng Bài Theo Phong Cách Docs &amp; Blog
          </h1>
          <p className="page-subtitle" style={{ fontSize: 13 }}>
            Đọc hiểu từ bài toán thực tế → ví von dễ nhớ → cơ chế từng bước → code thật → tự viết lại Key để mở bài tiếp theo
          </p>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            padding: 4,
            borderRadius: 11,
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
          >
            <Unlock size={13} /> Mở sẵn mọi Chặng
          </button>
        </div>
      </div>

      {/* 9-Track Selector */}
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
                  ? { opacity: 0.56, borderStyle: 'dashed' }
                  : active
                  ? { background: t.accentColor, borderColor: t.accentColor, color: '#fff' }
                  : { borderColor: `${t.accentColor}55` }
              }
              onClick={() => handleSelectTrack(t.id)}
            >
              {!unlocked ? (
                <Lock size={11} style={{ verticalAlign: '-1px', marginRight: 4 }} />
              ) : prog.quizPassed ? (
                <Trophy size={11} style={{ verticalAlign: '-1px', marginRight: 4 }} />
              ) : prog.allLessonsPassed ? (
                <CheckCircle2 size={11} style={{ verticalAlign: '-1px', marginRight: 4 }} />
              ) : null}
              {t.order}. {t.shortTitle}{' '}
              <span style={{ opacity: active ? 0.9 : 0.7, fontSize: 11 }}>
                ({prog.passedCount}/{prog.total})
              </span>
            </button>
          );
        })}
      </div>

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
            {/* PHASE 1: CLEAN BLOG / DOCS ARTICLE */}
            {phase === 'study' && (
              <article className="doc-article">
                {/* Clean Breadcrumb + Mode Button */}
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
                  <div className="doc-breadcrumb" style={{ marginBottom: 0 }}>
                    <span style={{ color: currentTrack.accentColor, fontWeight: 800 }}>
                      Chặng {currentTrack.order}: {currentTrack.shortTitle}
                    </span>
                    <ChevronRight size={14} />
                    <span>{currentLesson.moduleName}</span>
                    <ChevronRight size={14} />
                    <span>
                      Bài {lessonIdx + 1} / {currentTrack.concepts.length}
                    </span>
                  </div>

                  <div className="chip-row">
                    <span className={`pill ${LEVEL_META[currentLesson.level].pillClass}`}>
                      {LEVEL_META[currentLesson.level].label}
                    </span>
                    <span className="pill">
                      <Clock size={11} /> ~2 phút đọc
                    </span>
                    {passedThisLesson && (
                      <span className="pill pill-basic">
                        <CheckCircle2 size={12} /> Đã Pass
                      </span>
                    )}
                  </div>
                </div>

                {/* Big Title + Crystal-Clear "Đây là cái gì?" Lead */}
                <h2 style={{ margin: '6px 0 0', fontSize: 28, fontWeight: 800, letterSpacing: '-0.4px', lineHeight: 1.24 }}>
                  {currentLesson.title}
                </h2>
                <p className="doc-lead">{guide ? guide.whatIsIt : currentLesson.essence}</p>

                {/* Mini Jump TOC */}
                {guide && (
                  <nav className="doc-toc" aria-label="Mục lục bài viết">
                    <button className="doc-toc-btn" onClick={() => scrollToSec('sec-problem')}>
                      1. Tại sao cần?
                    </button>
                    <button className="doc-toc-btn" onClick={() => scrollToSec('sec-analogy')}>
                      2. Hình dung nhanh
                    </button>
                    <button className="doc-toc-btn" onClick={() => scrollToSec('sec-steps')}>
                      3. Cơ chế từng bước
                    </button>
                    <button className="doc-toc-btn" onClick={() => scrollToSec('sec-code')}>
                      4. Ví dụ Code thật
                    </button>
                    <button className="doc-toc-btn" onClick={() => scrollToSec('sec-pitfalls')}>
                      5. Khi nào dùng &amp; Bẫy
                    </button>
                    {guide.references.length > 0 && (
                      <button className="doc-toc-btn" onClick={() => scrollToSec('sec-refs')}>
                        6. Tài liệu gốc
                      </button>
                    )}
                  </nav>
                )}

                {guide ? (
                  <>
                    {/* 1. Problem — Why does this exist? */}
                    <section id="sec-problem" className="doc-section">
                      <h3 className="doc-h3">
                        <HelpCircle size={18} color="#4f46e5" />
                        1. Bài toán thực tế — Tại sao cần kiến thức này?
                      </h3>
                      <p className="doc-p">{guide.problem}</p>
                    </section>

                    {/* 2. Analogy — 5-second mental model */}
                    <section id="sec-analogy" className="doc-section">
                      <div className="analogy-box">
                        <h3 className="doc-h3" style={{ color: 'var(--amber)', marginBottom: 6 }}>
                          <Lightbulb size={18} />
                          2. Hình dung đời thường (đọc 5 giây là nhớ)
                        </h3>
                        <p className="doc-p" style={{ fontWeight: 500 }}>
                          {guide.analogy}
                        </p>
                      </div>
                    </section>

                    {/* 3. Step-by-step How It Works + Inline Diagram */}
                    <section id="sec-steps" className="doc-section">
                      <h3 className="doc-h3">
                        <ListChecks size={18} color="#059669" />
                        3. Nó hoạt động từng bước như thế nào?
                      </h3>
                      <div className="doc-timeline">
                        {guide.howItWorks.map((step, sIdx) => (
                          <div key={sIdx} className="doc-step">
                            <div className="doc-step-num">{sIdx + 1}</div>
                            <div style={{ flex: 1 }}>
                              <div className="doc-step-title">{step.title}</div>
                              <div className="doc-step-detail">{step.detail}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                      {currentLesson.diagramId && (
                        <div style={{ marginTop: 18 }}>
                          <VisualDiagram id={currentLesson.diagramId} />
                        </div>
                      )}
                    </section>

                    {/* 4. Real Code Example (Before vs After + Walkthrough) */}
                    <section id="sec-code" className="doc-section">
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 10,
                          marginBottom: 12,
                        }}
                      >
                        <h3 className="doc-h3" style={{ marginBottom: 0 }}>
                          <Code2 size={18} color="#4f46e5" />
                          4. {guide.codeExample.title}
                        </h3>
                        {guide.codeExample.beforeCode && (
                          <div className="chip-row">
                            {(
                              [
                                ['both', 'Xem cả 2'],
                                ['before', 'Cách dễ lỗi'],
                                ['after', 'Cách chuẩn'],
                              ] as const
                            ).map(([tab, label]) => (
                              <button
                                key={tab}
                                className={`chip ${codeTab === tab ? 'active' : ''}`}
                                style={{ fontSize: 11.5, padding: '4px 10px' }}
                                onClick={() => setCodeTab(tab)}
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        {guide.codeExample.beforeCode && (codeTab === 'both' || codeTab === 'before') && (
                          <div className="code-panel">
                            <div className="code-panel-header bad">
                              <span>{guide.codeExample.beforeLabel || 'Cách cũ / dễ gây lỗi'}</span>
                              <span style={{ opacity: 0.75 }}>{guide.codeExample.lang}</span>
                            </div>
                            <pre>
                              <code>{guide.codeExample.beforeCode}</code>
                            </pre>
                          </div>
                        )}

                        {(codeTab === 'both' || codeTab === 'after' || !guide.codeExample.beforeCode) && (
                          <div className="code-panel">
                            <div className="code-panel-header good">
                              <span>{guide.codeExample.afterLabel || 'Cách viết chuẩn thực tế'}</span>
                              <span style={{ opacity: 0.75 }}>{guide.codeExample.lang}</span>
                            </div>
                            <pre>
                              <code>{guide.codeExample.afterCode}</code>
                            </pre>
                          </div>
                        )}
                      </div>

                      <div className="code-walkthrough">
                        <strong>Giải thích đoạn code trên:</strong> {guide.codeExample.walkthrough}
                      </div>
                    </section>

                    {/* 5. When To Use & Common Pitfalls */}
                    <section id="sec-pitfalls" className="doc-section">
                      <h3 className="doc-h3">
                        <Sparkles size={18} color="#059669" />
                        5. Khi nào dùng trong dự án thật &amp; Lỗi hay gặp
                      </h3>
                      <div className="grid-2" style={{ marginTop: 12 }}>
                        <div className="tip-box" style={{ marginTop: 0 }}>
                          <div style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--emerald)', marginBottom: 8 }}>
                            Khi nào nên dùng
                          </div>
                          <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 7 }}>
                            {guide.whenToUse.map((item, i) => (
                              <li key={i} style={{ fontSize: 14, lineHeight: 1.62 }}>
                                {item}
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="trap-box" style={{ marginTop: 0 }}>
                          <div style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--rose)', marginBottom: 8 }}>
                            Lỗi &amp; hiểu nhầm cần tránh
                          </div>
                          <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 7 }}>
                            {guide.pitfalls.map((item, i) => (
                              <li key={i} style={{ fontSize: 14, lineHeight: 1.62 }}>
                                {item}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </section>

                    {/* 6. Official Docs & Blog References */}
                    {guide.references.length > 0 && (
                      <section id="sec-refs" className="doc-section">
                        <h3 className="doc-h3">
                          <BookMarked size={18} color="#4f46e5" />
                          6. Đọc sâu thêm từ tài liệu gốc
                        </h3>
                        <div className="chip-row" style={{ marginTop: 8 }}>
                          {guide.references.map((ref, idx) => (
                            <a
                              key={idx}
                              href={ref.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="ref-card"
                            >
                              <span className="pill pill-primary">{ref.source}</span>
                              <span>{ref.title}</span>
                              <ExternalLink size={14} />
                            </a>
                          ))}
                        </div>
                      </section>
                    )}
                  </>
                ) : (
                  /* Graceful fallback if a concept ever lacks guide */
                  <section className="doc-section">
                    <ul style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {currentLesson.mechanism.map((m, i) => (
                        <li key={i} style={{ fontSize: 14.8, lineHeight: 1.7 }}>
                          {m}
                        </li>
                      ))}
                    </ul>
                    {currentLesson.diagramId && <VisualDiagram id={currentLesson.diagramId} />}
                  </section>
                )}

                {/* Ready for Step 2: Key Recall Unlock Strip */}
                <div
                  style={{
                    marginTop: 22,
                    padding: '18px 20px',
                    borderRadius: 14,
                    background: 'var(--surface-2)',
                    border: '1px solid var(--border-strong)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                  }}
                >
                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <div>
                      <div style={{ fontSize: 15, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 7 }}>
                        <KeyRound size={17} color="#4f46e5" />
                        Sẵn sàng kiểm tra để mở khóa {hasNextLesson ? `Bài ${lessonIdx + 2}` : 'Test Chặng'}?
                      </div>
                      <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
                        Bấm sang Bước 2 để che bài viết và tự viết lại tối thiểu{' '}
                        <strong>
                          {requiredKeyCount}/{currentKeys.length} ý cốt lõi
                        </strong>{' '}
                        bằng chính lời của bạn.
                      </div>
                    </div>

                    <button
                      className="btn btn-sm"
                      onClick={() => setShowKeysPreview((v) => !v)}
                    >
                      {showKeysPreview ? <EyeOff size={14} /> : <Eye size={14} />}
                      {showKeysPreview ? 'Ẩn danh sách Key' : `Xem trước ${currentKeys.length} Key cần nhớ`}
                    </button>
                  </div>

                  {showKeysPreview && (
                    <div
                      style={{
                        padding: '12px 15px',
                        borderRadius: 10,
                        background: 'var(--surface)',
                        border: '1px solid var(--border)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 5,
                      }}
                    >
                      {currentKeys.map((k, idx) => (
                        <div key={idx} style={{ fontSize: 13.5, fontWeight: 600 }}>
                          {idx + 1}. {k.label}
                        </div>
                      ))}
                    </div>
                  )}

                  {savedRecord && (
                    <div
                      style={{
                        padding: '10px 14px',
                        borderRadius: 10,
                        background: 'var(--emerald-soft)',
                        border: '1px solid var(--emerald-border)',
                        fontSize: 13.2,
                      }}
                    >
                      <strong style={{ color: 'var(--emerald)' }}>
                        ✓ Bạn đã Pass bài này ({savedRecord.matchedCount}/{savedRecord.totalKeys} key · {savedRecord.passedAt}):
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
                      gap: 10,
                      paddingTop: 10,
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
                          ? `Che bài & Viết lại Key mở Bài ${lessonIdx + 2}`
                          : 'Che bài & Viết lại Key mở Test Chặng'}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            )}

            {/* PHASE 2: ACTIVE RECALL KEY TEST GATE */}
            {phase === 'recall' && (
              <div className="doc-article" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    flexWrap: 'wrap',
                    gap: 12,
                  }}
                >
                  <div>
                    <div className="doc-breadcrumb">
                      <span>Bước 2 / 2 · Kiểm tra Active Recall</span>
                      <ChevronRight size={13} />
                      <span>
                        Bài {lessonIdx + 1} / {currentTrack.concepts.length}
                      </span>
                    </div>
                    <h2 style={{ margin: 0, fontSize: 23, fontWeight: 800 }}>
                      Tự diễn đạt lại: {currentLesson.title}
                    </h2>
                    <p style={{ margin: '6px 0 0', fontSize: 14, color: 'var(--text-muted)' }}>
                      Nội dung bài viết đã được che đi. Hãy viết lại bằng chính lời của bạn (tiếng Việt có/không dấu hoặc trộn thuật ngữ tiếng Anh đều được chấm).
                    </p>
                  </div>
                  <button className="btn btn-sm" onClick={() => setPhase('study')}>
                    <ArrowLeft size={14} /> Quay lại đọc bài
                  </button>
                </div>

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
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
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
