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
    title: 'Học gọn từng bài một',
    desc: 'Mỗi bài chỉ 1 màn hình: Là gì, Tại sao cần, 3 ý cốt lõi, Code Trước/Sau và Bẫy phỏng vấn.',
  },
  {
    step: '02',
    title: 'Mini-game điền chỗ trống',
    desc: 'Kéo các từ khóa cốt lõi vào đúng chỗ trống (có từ gây nhiễu) để mở khóa bài tiếp theo.',
  },
  {
    step: '03',
    title: 'Mở khóa Test Chặng',
    desc: 'Hoàn thành 100% bài học trong chặng để mở khóa Đề Test Trắc Nghiệm 10 câu (Pass ≥ 70%).',
  },
  {
    step: '04',
    title: 'Đấu Mock JD & Bảo vệ CV',
    desc: 'Chuyển sang 10 bộ đề công ty mục tiêu & 8 kịch bản STAR 90 giây từ Quapp Inc. và AstaVet.',
  },
];

export const DashboardView: React.FC<DashboardViewProps> = ({ store, onNavigate }) => {
  const { state } = store;

  const passedLessonsCount = Object.keys(state.passedLessons).length;
  const totalConcepts = ALL_CONCEPTS.length;
  const conceptPct = totalConcepts > 0 ? Math.round((passedLessonsCount / totalConcepts) * 100) : 0;

  const passedTracksCount = Object.keys(state.passedTrackQuizzes).length;
  const passedTracksPct = Math.round((passedTracksCount / Math.max(1, ALL_TRACKS.length)) * 100);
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
  const cvPct = Math.round((cvReviewed / Math.max(1, CV_STORIES.length)) * 100);
  const overallReadiness = Math.round(
    conceptPct * 0.45 + passedTracksPct * 0.25 + flashPct * 0.15 + cvPct * 0.15,
  );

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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <section
        className="card"
        style={{
          padding: 24,
          background: 'var(--w3-mint)',
          borderColor: 'var(--w3-mint-border)',
          borderLeft: '4px solid var(--w3-green)',
        }}
      >
        <div className="hero-grid">
          <div style={{ minWidth: 0 }}>
            <div className="chip-row" style={{ marginBottom: 10 }}>
              <span className="pill pill-primary">
                <Sparkles size={13} aria-hidden="true" /> Ngô Hoàng Khắc Tường
              </span>
              <span className="pill">Java 17/21 · Spring Boot 3 · PostgreSQL · React/TS</span>
              <span className="pill pill-basic">Active Recall Tuần Tự</span>
            </div>
            <h1 className="page-title" style={{ fontSize: 25, lineHeight: 1.25 }}>
              Lộ Trình Ôn Phỏng Vấn Tuần Tự Từ Cơ Bản Đến Nâng Cao
            </h1>
            <p className="page-subtitle" style={{ fontSize: 14, maxWidth: 640 }}>
              Học gọn từng bài trong 30 giây, kéo thả từ khóa điền chỗ trống để mở bài kế tiếp, hoàn thành chặng
              để mở khóa Đề Test Chặng. Tiến độ tự động lưu trên trình duyệt.
            </p>

            <div
              style={{
                marginTop: 14,
                padding: '12px 15px',
                borderRadius: 10,
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-subtle)', textTransform: 'uppercase' }}>
                  {activeProg.allLessonsPassed ? 'Đã mở khóa Test Chặng' : 'Bài học tiếp theo của bạn'}
                </div>
                <div style={{ fontSize: 14.5, fontWeight: 700, marginTop: 2 }}>
                  Chặng {activeTrack.order} ({activeTrack.shortTitle}) ·{' '}
                  {activeProg.allLessonsPassed
                    ? 'Làm Test Chặng 10 câu (Pass ≥ 70% để mở chặng sau)'
                    : `Bài ${activeProg.currentLessonIdx + 1}/${activeProg.total}: ${nextLesson?.title}`}
                </div>
              </div>
              {activeProg.allLessonsPassed ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onNavigate('quiz', { trackId: activeTrack.id })}
                >
                  <Trophy size={15} aria-hidden="true" /> Làm Test Chặng {activeTrack.order} →
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onNavigate('learn', { trackId: activeTrack.id })}
                >
                  <PlayCircle size={15} aria-hidden="true" /> Tiếp tục học ngay →
                </button>
              )}
            </div>

            <div className="chip-row" style={{ marginTop: 12 }}>
              <button type="button" className="btn btn-sm" onClick={() => onNavigate('flashcards')}>
                <Layers size={14} aria-hidden="true" /> Ôn Flashcard 3D
              </button>
              <button type="button" className="btn btn-sm" onClick={() => onNavigate('companies')}>
                <Briefcase size={14} aria-hidden="true" /> Luyện phỏng vấn 10 công ty
              </button>
              <button type="button" className="btn btn-sm" onClick={() => onNavigate('cv')}>
                <FileUser size={14} aria-hidden="true" /> Bảo vệ CV &amp; STAR
              </button>
            </div>
          </div>

          <div
            style={{
              padding: '18px 20px',
              borderRadius: 12,
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-subtle)', textTransform: 'uppercase' }}>
              Độ sẵn sàng phỏng vấn
            </div>
            <div
              className="tabular"
              style={{
                fontSize: 38,
                fontWeight: 700,
                lineHeight: 1.15,
                marginTop: 6,
                color: 'var(--text)',
                letterSpacing: '-0.03em',
              }}
            >
              {overallReadiness}%
            </div>
            <div
              className="progress-track"
              style={{ marginTop: 10 }}
              role="progressbar"
              aria-label="Độ sẵn sàng phỏng vấn"
              aria-valuenow={overallReadiness}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div className="progress-fill" style={{ transform: `scaleX(${overallReadiness / 100})` }} />
            </div>
            <div className="tabular" style={{ fontSize: 11.5, color: 'var(--text-subtle)', marginTop: 8 }}>
              {passedLessonsCount}/{totalConcepts} bài đã hoàn thành
            </div>
          </div>
        </div>
      </section>

      <section className="grid-4" aria-label="Chỉ số tiến độ">
        <button type="button" className="card card-hover card-btn" onClick={() => onNavigate('learn')}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-subtle)' }}>BÀI ĐÃ MỞ KHÓA</span>
            <KeyRound size={16} color="var(--text-subtle)" aria-hidden="true" />
          </div>
          <div className="tabular" style={{ fontSize: 26, fontWeight: 700, marginTop: 8 }}>
            {passedLessonsCount}{' '}
            <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-subtle)' }}>/ {totalConcepts}</span>
          </div>
          <div
            className="progress-track"
            style={{ width: '100%' }}
            role="progressbar"
            aria-label="Tỷ lệ bài đã mở khóa"
            aria-valuenow={conceptPct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="progress-fill" style={{ transform: `scaleX(${conceptPct / 100})` }} />
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>
            {conceptPct}% hoàn thành lộ trình học từng bài
          </div>
        </button>

        <button type="button" className="card card-hover card-btn" onClick={() => onNavigate('quiz')}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-subtle)' }}>CHẶNG ĐÃ PASS TEST</span>
            <Trophy size={16} color="var(--text-subtle)" aria-hidden="true" />
          </div>
          <div className="tabular" style={{ fontSize: 26, fontWeight: 700, marginTop: 8 }}>
            {passedTracksCount}{' '}
            <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-subtle)' }}>/ {ALL_TRACKS.length}</span>
          </div>
          <div
            className="progress-track"
            style={{ width: '100%' }}
            role="progressbar"
            aria-label="Tỷ lệ chặng đã pass test"
            aria-valuenow={passedTracksPct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="progress-fill" style={{ transform: `scaleX(${passedTracksPct / 100})` }} />
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>
            Đã mở khóa {unlockedQuizzesCount}/{ALL_TRACKS.length} bài Test Chặng
          </div>
        </button>

        <button type="button" className="card card-hover card-btn" onClick={() => onNavigate('flashcards')}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-subtle)' }}>FLASHCARD THUỘC LÀU</span>
            <Layers size={16} color="var(--text-subtle)" aria-hidden="true" />
          </div>
          <div className="tabular" style={{ fontSize: 26, fontWeight: 700, marginTop: 8 }}>
            {goodFlashcards}{' '}
            <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-subtle)' }}>/ {totalFlashcards}</span>
          </div>
          <div
            className="progress-track"
            style={{ width: '100%' }}
            role="progressbar"
            aria-label="Tỷ lệ flashcard thuộc làu"
            aria-valuenow={flashPct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="progress-fill" style={{ transform: `scaleX(${flashPct / 100})` }} />
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>
            Gồm khái niệm, bảng phân biệt &amp; CV STAR
          </div>
        </button>

        <button type="button" className="card card-hover card-btn" onClick={() => onNavigate('cv')}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-subtle)' }}>CÔNG TY &amp; BẢO VỆ CV</span>
            <FileUser size={16} color="var(--text-subtle)" aria-hidden="true" />
          </div>
          <div className="tabular" style={{ fontSize: 26, fontWeight: 700, marginTop: 8 }}>
            {cvReviewed}/{CV_STORIES.length}{' '}
            <span style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--text-subtle)' }}>STAR</span>
          </div>
          <div
            className="progress-track"
            style={{ width: '100%' }}
            role="progressbar"
            aria-label="Tỷ lệ kịch bản CV STAR đã luyện"
            aria-valuenow={cvPct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="progress-fill" style={{ transform: `scaleX(${cvPct / 100})` }} />
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>
            Đã luyện {practicedCompanies}/{COMPANY_PACKS.length} bộ đề công ty
          </div>
        </button>
      </section>

      <section className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>
              Cơ chế học tuần tự &amp; mở khóa (Active Recall Mastery)
            </h2>
            <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>
              Đọc gọn 1 bài → vượt mini-game kéo từ điền chỗ trống để mở bài sau → hoàn thành chặng để mở Test
            </p>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className={`btn btn-sm ${state.sequentialMode === 'strict' ? 'btn-primary' : ''}`}
              aria-pressed={state.sequentialMode === 'strict'}
              onClick={() => store.setSequentialMode('strict')}
            >
              <Lock size={13} aria-hidden="true" /> Tuần tự Chặng 1 → 9
            </button>
            <button
              type="button"
              className={`btn btn-sm ${state.sequentialMode === 'track-free' ? 'btn-primary' : ''}`}
              aria-pressed={state.sequentialMode === 'track-free'}
              onClick={() => store.setSequentialMode('track-free')}
            >
              <Unlock size={13} aria-hidden="true" /> Mở sẵn mọi Chặng
            </button>
          </div>
        </div>
        <div className="grid-4">
          {SEQUENTIAL_STEPS.map((item) => (
            <div
              key={item.step}
              style={{
                padding: 15,
                borderRadius: 10,
                background: 'var(--surface-2)',
                border: '1px solid var(--border)',
              }}
            >
              <div className="tabular" style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-subtle)' }}>
                BƯỚC {item.step}
              </div>
              <div style={{ fontSize: 14.5, fontWeight: 700, marginTop: 4 }}>{item.title}</div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 6 }}>{item.desc}</div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
              Lộ Trình 9 Chặng Tuần Tự (Cơ Bản → Thực Chiến → Cơ Chế Senior)
            </h2>
            <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>
              Hoàn thành các bài học và mini-game trong từng chặng để mở khóa Đề Test Chặng
            </p>
          </div>
        </div>
        <div className="grid-3">
          {ALL_TRACKS.map((track) => {
            const unlocked = isTrackUnlocked(ALL_TRACKS, track.id, state);
            const prog = getTrackProgress(track, state);
            const content = (
              <>
                <div style={{ width: '100%' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span className="pill">
                      Chặng {track.order} · {CATEGORY_LABELS[track.category]}
                    </span>
                    {!unlocked ? (
                      <span className="pill">
                        <Lock size={12} aria-hidden="true" /> Khóa
                      </span>
                    ) : prog.quizPassed ? (
                      <span className="pill pill-basic">
                        <Trophy size={12} aria-hidden="true" /> Đã Pass
                      </span>
                    ) : prog.quizUnlocked ? (
                      <span className="pill pill-primary">
                        <Unlock size={12} aria-hidden="true" /> Mở Test
                      </span>
                    ) : (
                      <span className="tabular" style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-subtle)' }}>
                        {prog.passedCount}/{prog.total}
                      </span>
                    )}
                  </div>
                  <h3 style={{ margin: '10px 0 4px', fontSize: 15.5, fontWeight: 700 }}>{track.title}</h3>
                  <p style={{ margin: 0, fontSize: 12.8, color: 'var(--text-muted)' }}>
                    {unlocked
                      ? prog.allLessonsPassed
                        ? 'Đã qua hết bài học! Vào làm Test Chặng để mở khóa chặng kế tiếp.'
                        : `Đang ở Bài ${prog.currentLessonIdx + 1}/${prog.total}: ${track.concepts[prog.currentLessonIdx]?.title}`
                      : `Pass Test Chặng ${track.order - 1} (≥ 70%) để mở khóa chặng này.`}
                  </p>
                </div>

                <div style={{ width: '100%', marginTop: 'auto' }}>
                  <div
                    className="progress-track"
                    role="progressbar"
                    aria-label={`Tiến độ ${track.title}`}
                    aria-valuenow={prog.pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className="progress-fill"
                      style={{ transform: `scaleX(${prog.pct / 100})`, opacity: unlocked ? 1 : 0.35 }}
                    />
                  </div>
                  <div
                    className="tabular"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 11.5,
                      color: 'var(--text-subtle)',
                      marginTop: 7,
                    }}
                  >
                    <span>
                      {prog.passedCount}/{prog.total} bài đã xong
                    </span>
                    <span>Test: {prog.quizUnlocked ? (prog.quizPassed ? 'Đã Pass ✓' : 'Đã mở') : 'Đang khóa'}</span>
                  </div>
                </div>
              </>
            );

            return unlocked ? (
              <button
                key={track.id}
                type="button"
                className="card card-hover card-btn"
                style={{ justifyContent: 'space-between', gap: 12 }}
                onClick={() => onNavigate('learn', { trackId: track.id })}
              >
                {content}
              </button>
            ) : (
              <div
                key={track.id}
                className="card locked-card"
                style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}
              >
                {content}
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
              <Target size={17} style={{ verticalAlign: '-3px', marginRight: 7, color: 'var(--text-subtle)' }} aria-hidden="true" />
              Nhóm Công Ty Ưu Tiên Đợt 1 (Tỷ lệ Pass cao nhất theo Profile)
            </h2>
            <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>
              Khớp sát stack Java/Spring Boot/PostgreSQL/React, phỏng vấn thực chiến tiếng Việt
            </p>
          </div>
          <button type="button" className="btn btn-sm" onClick={() => onNavigate('companies')}>
            Xem đủ {COMPANY_PACKS.length} công ty <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>

        <div className="grid-3">
          {tier1Companies.map((comp) => {
            const best = state.companyBestMcq[comp.id];
            const focusReady = comp.focusTracks.filter((tid) => state.passedTrackQuizzes[tid]).length;

            return (
              <button
                key={comp.id}
                type="button"
                className="card card-hover card-btn"
                style={{ gap: 10 }}
                onClick={() => onNavigate('companies', { companyId: comp.id })}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, width: '100%' }}>
                  <div>
                    <div style={{ fontSize: 15.5, fontWeight: 700 }}>{comp.name}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{comp.role}</div>
                  </div>
                  <span className={`pill tabular ${TIER_META[comp.priorityTier].pillClass}`}>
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
                  className="tabular"
                  style={{
                    marginTop: 'auto',
                    paddingTop: 10,
                    borderTop: '1px solid var(--border)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 12,
                    color: 'var(--text-subtle)',
                    width: '100%',
                  }}
                >
                  <span>Chặng nền: {focusReady}/{comp.focusTracks.length}</span>
                  <span>MCQ: {best ? `${best.score}/${best.total}` : 'Chưa làm'}</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 10 }}>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>
            <Award size={17} style={{ verticalAlign: '-3px', marginRight: 6, color: 'var(--text-subtle)' }} aria-hidden="true" />
            Lịch sử làm bài Test Chặng gần nhất
          </h2>
          <button type="button" className="btn btn-sm" onClick={handleReset} style={{ color: 'var(--rose)' }}>
            <RotateCcw size={13} aria-hidden="true" /> Reset tiến độ
          </button>
        </div>

        {state.quizHistory.length === 0 ? (
          <div style={{ fontSize: 13.5, color: 'var(--text-muted)', padding: '8px 0' }}>
            Chưa có lượt làm bài Test nào. Hãy hoàn thành các bài trong Chặng 1 để mở khóa bài Test đầu tiên!
            <button
              type="button"
              className="btn btn-sm btn-primary"
              style={{ marginLeft: 10 }}
              onClick={() => onNavigate('learn', { trackId: activeTrack.id })}
            >
              <BookOpen size={14} aria-hidden="true" /> Bắt đầu Bài 1 ngay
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
                    <CheckCircle2 size={16} color={pct >= 70 ? 'var(--emerald)' : 'var(--rose)'} aria-hidden="true" />
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 600 }}>{item.label}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-subtle)' }}>{item.date}</div>
                    </div>
                  </div>
                  <span className={`pill tabular ${pct >= 70 ? 'pill-basic' : 'pill-advanced'}`}>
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
