import React from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  FileUser,
  KeyRound,
  Layers,
  Lock,
  PlayCircle,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
  Unlock,
} from 'lucide-react';
import {
  ALL_CONCEPTS,
  ALL_FLASHCARDS,
  ALL_TRACKS,
  CATEGORY_LABELS,
  COMPANY_PACKS,
  CV_STORIES,
  TIER_META,
} from '../data';
import type { useProgressStore } from '../data/store';
import { getTrackProgress, isTrackUnlocked } from '../utils/keyGrader';

export type AppTab = 'dashboard' | 'learn' | 'flashcards' | 'quiz' | 'companies' | 'cv';

interface DashboardViewProps {
  store: ReturnType<typeof useProgressStore>;
  onNavigate: (tab: AppTab, opts?: { trackId?: string; companyId?: string; startMixed?: boolean }) => void;
}

const SEQUENTIAL_STEPS = [
  {
    step: '01',
    title: 'Học sâu từng bài một',
    desc: 'Tập trung 1 khái niệm: Bản chất → Cơ chế → Sơ đồ SVG → Code → Bẫy phỏng vấn, không bị ngợp.',
    color: '#4f46e5',
  },
  {
    step: '02',
    title: 'Che bài & Viết lại Key',
    desc: 'Tự diễn đạt lại các từ khóa cốt lõi từ trí nhớ. Pass (≥ 65% key) mới MỞ KHÓA bài tiếp theo.',
    color: '#059669',
  },
  {
    step: '03',
    title: 'Mở khóa Test Chặng',
    desc: 'Hoàn thành 100% bài học trong chặng để mở khóa Đề Test Trắc Nghiệm 10 câu (Pass ≥ 70%).',
    color: '#d97706',
  },
  {
    step: '04',
    title: 'Đấu Mock JD & Bảo vệ CV',
    desc: 'Chuyển sang 10 bộ đề công ty mục tiêu & 8 kịch bản STAR 90 giây từ Quapp Inc. và AstaVet.',
    color: '#e11d48',
  },
];

export const DashboardView: React.FC<DashboardViewProps> = ({ store, onNavigate }) => {
  const { state } = store;

  const passedLessonsCount = Object.keys(state.passedLessons).length;
  const totalConcepts = ALL_CONCEPTS.length;
  const conceptPct = totalConcepts > 0 ? Math.round((passedLessonsCount / totalConcepts) * 100) : 0;

  const passedTracksCount = Object.keys(state.passedTrackQuizzes).length;
  const unlockedQuizzesCount = ALL_TRACKS.filter(
    (t) => isTrackUnlocked(ALL_TRACKS, t.id, state) && getTrackProgress(t, state).quizUnlocked,
  ).length;

  const goodFlashcards = Object.values(state.flashcardRatings).filter((r) => r === 'good').length;
  const totalFlashcards = ALL_FLASHCARDS.length;
  const flashPct = totalFlashcards > 0 ? Math.round((goodFlashcards / totalFlashcards) * 100) : 0;

  const practicedCompanies = new Set([
    ...Object.keys(state.companyBestMcq),
    ...Object.entries(state.companyCheckedOpen)
      .filter(([, list]) => list.length > 0)
      .map(([id]) => id),
  ]).size;

  const cvReviewed = state.reviewedCvIds.length;
  const overallReadiness = Math.round(
    conceptPct * 0.45 +
      (passedTracksCount / Math.max(1, ALL_TRACKS.length)) * 100 * 0.25 +
      flashPct * 0.15 +
      (cvReviewed / Math.max(1, CV_STORIES.length)) * 100 * 0.15,
  );

  // Find the exact next lesson to continue
  const activeTrack =
    ALL_TRACKS.find(
      (t) => isTrackUnlocked(ALL_TRACKS, t.id, state) && !getTrackProgress(t, state).quizPassed,
    ) || ALL_TRACKS[0];
  const activeProg = getTrackProgress(activeTrack, state);
  const nextLesson = activeTrack.concepts[activeProg.currentLessonIdx];

  const tier1Companies = COMPANY_PACKS.filter((c) => c.priorityTier === 'tier1');

  const handleReset = () => {
    if (window.confirm('Bạn chắc chắn muốn xóa toàn bộ tiến độ học tuần tự và lịch sử làm bài?')) {
      store.resetProgress();
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Hero Banner */}
      <section
        className="card"
        style={{
          background:
            'linear-gradient(135deg, rgba(79,70,229,0.11) 0%, rgba(5,150,105,0.09) 60%, var(--surface) 100%)',
          borderColor: 'var(--primary-border)',
          padding: 26,
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 20,
          }}
        >
          <div style={{ maxWidth: 740 }}>
            <div className="chip-row" style={{ marginBottom: 10 }}>
              <span className="pill pill-primary">
                <Sparkles size={13} /> Cá nhân hóa cho Ngô Hoàng Khắc Tường
              </span>
              <span className="pill">Java 17/21 · Spring Boot 3 · PostgreSQL · React/TS</span>
              <span className="pill pill-basic">Chế độ học tuần tự Active Recall</span>
            </div>
            <h1 className="page-title" style={{ fontSize: 28 }}>
              Lộ Trình Ôn Phỏng Vấn Tuần Tự Từ Cơ Bản Đến Nâng Cao
            </h1>
            <p className="page-subtitle" style={{ fontSize: 14.5, maxWidth: 680 }}>
              Học từng bài chắc nịch, tự viết lại Key cốt lõi để mở khóa bài kế tiếp, hoàn thành chặng
              để mở khóa Đề Test Chặng. Toàn bộ tiến độ được lưu tự động trên trình duyệt.
            </p>

            {/* Continue Where You Left Off CTA */}
            <div
              style={{
                marginTop: 14,
                padding: '12px 15px',
                borderRadius: 12,
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <div>
                <div style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--primary)', textTransform: 'uppercase' }}>
                  {activeProg.allLessonsPassed ? 'ĐÃ MỞ KHÓA TEST CHẶNG' : 'BÀI HỌC TIẾP THEO CỦA BẠN'}
                </div>
                <div style={{ fontSize: 15, fontWeight: 800, marginTop: 2 }}>
                  Chặng {activeTrack.order} ({activeTrack.shortTitle}) ·{' '}
                  {activeProg.allLessonsPassed
                    ? 'Làm Test Chặng 10 câu (Pass ≥ 70% để mở chặng sau)'
                    : `Bài ${activeProg.currentLessonIdx + 1}/${activeProg.total}: ${nextLesson?.title}`}
                </div>
              </div>
              {activeProg.allLessonsPassed ? (
                <button
                  className="btn btn-emerald"
                  onClick={() => onNavigate('quiz', { trackId: activeTrack.id })}
                >
                  <Trophy size={16} /> Làm Test Chặng {activeTrack.order} →
                </button>
              ) : (
                <button
                  className="btn btn-primary"
                  onClick={() => onNavigate('learn', { trackId: activeTrack.id })}
                >
                  <PlayCircle size={16} /> Tiếp tục học ngay →
                </button>
              )}
            </div>

            <div className="chip-row" style={{ marginTop: 14 }}>
              <button className="btn btn-sm" onClick={() => onNavigate('flashcards')}>
                <Layers size={15} /> Ôn Flashcard 3D
              </button>
              <button className="btn btn-sm" onClick={() => onNavigate('companies')}>
                <Briefcase size={15} /> Luyện phỏng vấn 10 công ty
              </button>
              <button className="btn btn-sm" onClick={() => onNavigate('cv')}>
                <FileUser size={15} /> Bảo vệ CV &amp; STAR
              </button>
            </div>
          </div>

          <div
            style={{
              minWidth: 205,
              padding: '18px 22px',
              borderRadius: 16,
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              textAlign: 'center',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-subtle)', textTransform: 'uppercase' }}>
              Độ sẵn sàng phỏng vấn
            </div>
            <div
              style={{
                fontSize: 42,
                fontWeight: 800,
                lineHeight: 1.15,
                marginTop: 4,
                background: 'linear-gradient(135deg, #4f46e5, #059669)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              {overallReadiness}%
            </div>
            <div className="progress-track" style={{ marginTop: 10 }}>
              <div className="progress-fill" style={{ width: `${overallReadiness}%` }} />
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-subtle)', marginTop: 8 }}>
              {passedLessonsCount}/{totalConcepts} bài đã pass viết Key
            </div>
          </div>
        </div>
      </section>

      {/* 4 KPI Cards */}
      <section className="grid-4">
        <div className="card card-hover" style={{ cursor: 'pointer' }} onClick={() => onNavigate('learn')}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-subtle)' }}>BÀI ĐÃ PASS VIẾT KEY</span>
            <KeyRound size={18} color="#4f46e5" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, marginTop: 8 }}>
            {passedLessonsCount}{' '}
            <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-subtle)' }}>/ {totalConcepts}</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${conceptPct}%` }} />
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>
            {conceptPct}% hoàn thành lộ trình học từng bài
          </div>
        </div>

        <div className="card card-hover" style={{ cursor: 'pointer' }} onClick={() => onNavigate('quiz')}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-subtle)' }}>CHẶNG ĐÃ PASS TEST</span>
            <Trophy size={18} color="#d97706" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, marginTop: 8 }}>
            {passedTracksCount}{' '}
            <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-subtle)' }}>/ {ALL_TRACKS.length}</span>
          </div>
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{
                width: `${Math.round((passedTracksCount / ALL_TRACKS.length) * 100)}%`,
                background: '#d97706',
              }}
            />
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>
            Đã mở khóa {unlockedQuizzesCount}/{ALL_TRACKS.length} bài Test Chặng
          </div>
        </div>

        <div className="card card-hover" style={{ cursor: 'pointer' }} onClick={() => onNavigate('flashcards')}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-subtle)' }}>FLASHCARD THUỘC LÀU</span>
            <Layers size={18} color="#059669" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, marginTop: 8 }}>
            {goodFlashcards}{' '}
            <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-subtle)' }}>/ {totalFlashcards}</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${flashPct}%`, background: '#059669' }} />
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>
            Gồm khái niệm, bảng phân biệt &amp; CV STAR
          </div>
        </div>

        <div className="card card-hover" style={{ cursor: 'pointer' }} onClick={() => onNavigate('cv')}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-subtle)' }}>CÔNG TY &amp; BẢO VỆ CV</span>
            <FileUser size={18} color="#e11d48" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, marginTop: 8 }}>
            {cvReviewed}/{CV_STORIES.length}{' '}
            <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-subtle)' }}>STAR</span>
          </div>
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{
                width: `${Math.round((cvReviewed / Math.max(1, CV_STORIES.length)) * 100)}%`,
                background: '#e11d48',
              }}
            />
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>
            Đã luyện {practicedCompanies}/{COMPANY_PACKS.length} bộ đề công ty
          </div>
        </div>
      </section>

      {/* 4-Step Sequential Mastery Flow */}
      <section className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>
              Cơ chế học tuần tự &amp; mở khóa (Active Recall Mastery)
            </h2>
            <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>
              Không lướt qua cho biết — phải tự viết lại được Key cốt lõi mới mở bài sau, học xong chặng mới mở Test
            </p>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              className={`btn btn-sm ${state.sequentialMode === 'strict' ? 'btn-primary' : ''}`}
              onClick={() => store.setSequentialMode('strict')}
            >
              <Lock size={13} /> Tuần tự Chặng 1 → 9
            </button>
            <button
              className={`btn btn-sm ${state.sequentialMode === 'track-free' ? 'btn-emerald' : ''}`}
              onClick={() => store.setSequentialMode('track-free')}
            >
              <Unlock size={13} /> Mở sẵn mọi Chặng
            </button>
          </div>
        </div>
        <div className="grid-4">
          {SEQUENTIAL_STEPS.map((item) => (
            <div
              key={item.step}
              style={{
                padding: 15,
                borderRadius: 12,
                background: 'var(--surface-2)',
                border: '1px solid var(--border)',
                borderTop: `3px solid ${item.color}`,
              }}
            >
              <div style={{ fontSize: 11.5, fontWeight: 800, color: item.color }}>BƯỚC {item.step}</div>
              <div style={{ fontSize: 14.5, fontWeight: 800, marginTop: 4 }}>{item.title}</div>
              <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 6 }}>{item.desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 9-Track Sequential Roadmap */}
      <section>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>
              Lộ Trình 9 Chặng Tuần Tự (Cơ Bản → Thực Chiến → Cơ Chế Senior)
            </h2>
            <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>
              Hoàn thành các bài viết Key trong từng chặng để mở khóa Đề Test Chặng
            </p>
          </div>
        </div>
        <div className="grid-3">
          {ALL_TRACKS.map((track) => {
            const unlocked = isTrackUnlocked(ALL_TRACKS, track.id, state);
            const prog = getTrackProgress(track, state);

            return (
              <div
                key={track.id}
                className={`card ${unlocked ? 'card-hover' : 'locked-card'}`}
                style={{
                  cursor: unlocked ? 'pointer' : 'not-allowed',
                  borderTop: `3px solid ${unlocked ? track.accentColor : 'var(--border-strong)'}`,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
                onClick={() => {
                  if (unlocked) onNavigate('learn', { trackId: track.id });
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span
                      className="pill"
                      style={
                        unlocked
                          ? {
                              color: track.accentColor,
                              borderColor: `${track.accentColor}44`,
                              background: `${track.accentColor}14`,
                            }
                          : undefined
                      }
                    >
                      Chặng {track.order} · {CATEGORY_LABELS[track.category]}
                    </span>
                    {!unlocked ? (
                      <span className="pill">
                        <Lock size={12} /> Khóa
                      </span>
                    ) : prog.quizPassed ? (
                      <span className="pill pill-basic">
                        <Trophy size={12} /> Đã Pass
                      </span>
                    ) : prog.quizUnlocked ? (
                      <span className="pill pill-primary">
                        <Unlock size={12} /> Mở Test
                      </span>
                    ) : (
                      <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-subtle)' }}>
                        {prog.passedCount}/{prog.total}
                      </span>
                    )}
                  </div>
                  <h3 style={{ margin: '10px 0 4px', fontSize: 16, fontWeight: 800 }}>{track.title}</h3>
                  <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-muted)' }}>
                    {unlocked
                      ? prog.allLessonsPassed
                        ? 'Đã qua hết bài học! Vào làm Test Chặng để mở khóa chặng kế tiếp.'
                        : `Đang ở Bài ${prog.currentLessonIdx + 1}/${prog.total}: ${track.concepts[prog.currentLessonIdx]?.title}`
                      : `Pass Test Chặng ${track.order - 1} (≥ 70%) để mở khóa chặng này.`}
                  </p>
                </div>

                <div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${prog.pct}%`, background: unlocked ? track.accentColor : 'var(--border-strong)' }}
                    />
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 11.5,
                      color: 'var(--text-subtle)',
                      marginTop: 7,
                    }}
                  >
                    <span>
                      {prog.passedCount}/{prog.total} bài viết Key
                    </span>
                    <span>Test: {prog.quizUnlocked ? (prog.quizPassed ? 'Đã Pass ✓' : 'Đã mở') : 'Đang khóa 🔒'}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Tier 1 Priority Companies */}
      <section>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>
              <Target size={19} style={{ verticalAlign: '-3px', marginRight: 7, color: '#059669' }} />
              Nhóm Công Ty Ưu Tiên Đợt 1 (Tỷ lệ Pass cao nhất theo Profile)
            </h2>
            <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>
              Khớp sát stack Java/Spring Boot/PostgreSQL/React, phỏng vấn thực chiến tiếng Việt
            </p>
          </div>
          <button className="btn btn-sm" onClick={() => onNavigate('companies')}>
            Xem đủ {COMPANY_PACKS.length} công ty <ArrowRight size={14} />
          </button>
        </div>

        <div className="grid-3">
          {tier1Companies.map((comp) => {
            const best = state.companyBestMcq[comp.id];
            const focusReady = comp.focusTracks.filter((tid) => state.passedTrackQuizzes[tid]).length;

            return (
              <div
                key={comp.id}
                className="card card-hover"
                style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 10 }}
                onClick={() => onNavigate('companies', { companyId: comp.id })}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 800 }}>{comp.name}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{comp.role}</div>
                  </div>
                  <span className={`pill ${TIER_META[comp.priorityTier].pillClass}`}>
                    {comp.fitScore}% Fit
                  </span>
                </div>
                <div className="chip-row">
                  {comp.stackTags.slice(0, 4).map((tag) => (
                    <span key={tag} className="pill">
                      {tag}
                    </span>
                  ))}
                </div>
                <div
                  style={{
                    marginTop: 'auto',
                    paddingTop: 10,
                    borderTop: '1px solid var(--border)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 12,
                    color: 'var(--text-subtle)',
                  }}
                >
                  <span>Chặng nền: {focusReady}/{comp.focusTracks.length}</span>
                  <span>MCQ: {best ? `${best.score}/${best.total}` : 'Chưa làm'}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent Quiz History + Reset */}
      <section className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 10 }}>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>
            <Award size={18} style={{ verticalAlign: '-3px', marginRight: 6, color: '#4f46e5' }} />
            Lịch sử làm bài Test Chặng gần nhất
          </h2>
          <button className="btn btn-sm" onClick={handleReset} style={{ color: 'var(--rose)' }}>
            <RotateCcw size={13} /> Reset tiến độ
          </button>
        </div>

        {state.quizHistory.length === 0 ? (
          <div style={{ fontSize: 13.5, color: 'var(--text-muted)', padding: '8px 0' }}>
            Chưa có lượt làm bài Test nào. Hãy hoàn thành các bài viết Key ở Chặng 1 để mở khóa bài Test đầu tiên!
            <button
              className="btn btn-sm btn-primary"
              style={{ marginLeft: 10 }}
              onClick={() => onNavigate('learn', { trackId: activeTrack.id })}
            >
              <BookOpen size={14} /> Bắt đầu Bài 1 ngay
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {state.quizHistory.slice(0, 6).map((item) => {
              const pct = item.total > 0 ? Math.round((item.score / item.total) * 100) : 0;
              return (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px 14px',
                    borderRadius: 10,
                    background: 'var(--surface-2)',
                    border: '1px solid var(--border)',
                    gap: 12,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <CheckCircle2 size={16} color={pct >= 70 ? '#059669' : '#e11d48'} />
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 700 }}>{item.label}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-subtle)' }}>{item.date}</div>
                    </div>
                  </div>
                  <span className={`pill ${pct >= 70 ? 'pill-basic' : 'pill-advanced'}`}>
                    {item.score}/{item.total} ({pct}%) {pct >= 70 ? '· PASS' : ''}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
