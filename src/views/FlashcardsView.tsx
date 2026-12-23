import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FlipHorizontal2,
  RotateCcw,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import { ALL_FLASHCARDS, ALL_TRACKS, LEVEL_META } from '../data';
import type { Level } from '../data/types';
import type { CardRating, useProgressStore } from '../data/store';

interface FlashcardsViewProps {
  store: ReturnType<typeof useProgressStore>;
  initialTrackId?: string;
}

export const FlashcardsView: React.FC<FlashcardsViewProps> = ({ store, initialTrackId }) => {
  const [trackFilter, setTrackFilter] = useState<string>(initialTrackId || 'all');
  const [kindFilter, setKindFilter] = useState<'all' | 'concept' | 'comparison' | 'cv'>('all');
  const [levelFilter, setLevelFilter] = useState<Level | 'all'>('all');
  const [onlyUnlearned, setOnlyUnlearned] = useState(false);
  const [onlyPassedLessons, setOnlyPassedLessons] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    if (initialTrackId) {
      setTrackFilter(initialTrackId);
      setIndex(0);
      setFlipped(false);
    }
  }, [initialTrackId]);

  const deck = useMemo(() => {
    const filtered = ALL_FLASHCARDS.filter((card) => {
      if (trackFilter !== 'all' && card.trackId !== trackFilter) return false;
      if (kindFilter !== 'all' && card.kind !== kindFilter) return false;
      if (levelFilter !== 'all' && card.level !== levelFilter) return false;
      if (onlyUnlearned && store.state.flashcardRatings[card.id] === 'good') return false;
      if (onlyPassedLessons && card.kind === 'concept') {
        const conceptId = card.id.replace(/^fc-c-/, '');
        if (!store.state.passedLessons[conceptId]) return false;
      }
      return true;
    });

    if (shuffleSeed === 0) return filtered;

    const copy = [...filtered];
    let seed = shuffleSeed * 9301 + 49297;
    for (let i = copy.length - 1; i > 0; i--) {
      seed = (seed * 9301 + 49297) % 233280;
      const j = seed % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }, [
    trackFilter,
    kindFilter,
    levelFilter,
    onlyUnlearned,
    onlyPassedLessons,
    shuffleSeed,
    store.state.flashcardRatings,
    store.state.passedLessons,
  ]);

  const safeIndex = deck.length > 0 ? Math.min(index, deck.length - 1) : 0;
  const currentCard = deck[safeIndex];

  const stats = useMemo(() => {
    let good = 0;
    let hard = 0;
    let again = 0;
    deck.forEach((c) => {
      const r = store.state.flashcardRatings[c.id];
      if (r === 'good') good++;
      else if (r === 'hard') hard++;
      else if (r === 'again') again++;
    });
    return { good, hard, again, unseen: deck.length - good - hard - again };
  }, [deck, store.state.flashcardRatings]);

  const goNext = useCallback(() => {
    if (deck.length === 0) return;
    setFlipped(false);
    setIndex((prev) => (prev + 1) % deck.length);
  }, [deck.length]);

  const goPrev = useCallback(() => {
    if (deck.length === 0) return;
    setFlipped(false);
    setIndex((prev) => (prev - 1 + deck.length) % deck.length);
  }, [deck.length]);

  const handleRate = useCallback(
    (rating: CardRating) => {
      if (!currentCard) return;
      store.rateFlashcard(currentCard.id, rating);
      setFlipped(false);
      if (onlyUnlearned && rating === 'good') {
        setIndex((prev) => Math.max(0, Math.min(prev, deck.length - 2)));
      } else {
        setIndex((prev) => (deck.length > 0 ? (prev + 1) % deck.length : 0));
      }
    },
    [currentCard, store, onlyUnlearned, deck.length],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === 'ArrowRight') {
        goNext();
      } else if (e.key === 'ArrowLeft') {
        goPrev();
      } else if (e.key === '1') {
        handleRate('again');
      } else if (e.key === '2') {
        handleRate('hard');
      } else if (e.key === '3') {
        handleRate('good');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, handleRate]);

  const currentRating = currentCard ? store.state.flashcardRatings[currentCard.id] : undefined;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Flashcard 3D Phản Xạ Nhanh</h1>
          <p className="page-subtitle">
            Luyện nhớ tức thì 1 câu bản chất, cơ chế và bẫy phỏng vấn. Phím tắt: Space (lật) · ←/→ (chuyển) · 1/2/3 (chấm mức độ nhớ)
          </p>
        </div>
        <div className="chip-row">
          <button
            className="btn btn-sm"
            onClick={() => {
              setShuffleSeed((s) => s + 1);
              setIndex(0);
              setFlipped(false);
            }}
          >
            <Shuffle size={14} /> Trộn bộ thẻ
          </button>
          <button
            className="btn btn-sm"
            onClick={() => {
              setShuffleSeed(0);
              setIndex(0);
              setFlipped(false);
            }}
          >
            <RotateCcw size={14} /> Về đầu bộ
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card" style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="chip-row">
          <button
            className={`chip ${trackFilter === 'all' ? 'active' : ''}`}
            onClick={() => {
              setTrackFilter('all');
              setIndex(0);
              setFlipped(false);
            }}
          >
            Tất cả ({ALL_FLASHCARDS.length})
          </button>
          {ALL_TRACKS.map((t) => (
            <button
              key={t.id}
              className={`chip ${trackFilter === t.id ? 'active' : ''}`}
              onClick={() => {
                setTrackFilter(t.id);
                setIndex(0);
                setFlipped(false);
              }}
            >
              {t.order}. {t.shortTitle}
            </button>
          ))}
          <button
            className={`chip ${trackFilter === 'cv-star' ? 'active' : ''}`}
            onClick={() => {
              setTrackFilter('cv-star');
              setIndex(0);
              setFlipped(false);
            }}
          >
            CV &amp; STAR
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10, alignItems: 'center' }}>
          <div className="chip-row">
            {(
              [
                ['all', 'Mọi loại thẻ'],
                ['concept', 'Khái niệm'],
                ['comparison', 'Phân biệt hay nhầm'],
                ['cv', 'Kịch bản CV STAR'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                className={`chip ${kindFilter === k ? 'active' : ''}`}
                style={{ fontSize: 12, padding: '5px 11px' }}
                onClick={() => {
                  setKindFilter(k);
                  setIndex(0);
                  setFlipped(false);
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="chip-row">
            {(['all', 'basic', 'intermediate', 'advanced'] as const).map((lv) => (
              <button
                key={lv}
                className={`chip ${levelFilter === lv ? 'active' : ''}`}
                style={{ fontSize: 12, padding: '5px 11px' }}
                onClick={() => {
                  setLevelFilter(lv);
                  setIndex(0);
                  setFlipped(false);
                }}
              >
                {lv === 'all' ? 'Mọi cấp' : LEVEL_META[lv].label}
              </button>
            ))}
            <button
              className={`chip ${onlyUnlearned ? 'active' : ''}`}
              style={{ fontSize: 12, padding: '5px 11px' }}
              onClick={() => {
                setOnlyUnlearned((v) => !v);
                setIndex(0);
                setFlipped(false);
              }}
            >
              Chỉ ôn thẻ chưa thuộc
            </button>
            <button
              className={`chip ${onlyPassedLessons ? 'active' : ''}`}
              style={{ fontSize: 12, padding: '5px 11px' }}
              onClick={() => {
                setOnlyPassedLessons((v) => !v);
                setIndex(0);
                setFlipped(false);
              }}
            >
              Chỉ bài đã học xong ({Object.keys(store.state.passedLessons).length})
            </button>
          </div>
        </div>
      </div>

      {/* Deck Stats */}
      <div style={{ maxWidth: 780, width: '100%', margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
          <span style={{ fontSize: 13.5, fontWeight: 800 }}>
            Thẻ {deck.length > 0 ? safeIndex + 1 : 0} / {deck.length}
          </span>
          <div className="chip-row">
            <span className="pill pill-basic">Thuộc làu: {stats.good}</span>
            <span className="pill pill-intermediate">Tạm nhớ: {stats.hard}</span>
            <span className="pill pill-advanced">Ôn lại: {stats.again}</span>
            <span className="pill">Chưa lật: {stats.unseen}</span>
          </div>
        </div>
        <div
          className="progress-track"
          style={{ marginTop: 0 }}
          role="progressbar"
          aria-label="Tiến độ bộ flashcard"
          aria-valuenow={deck.length > 0 ? Math.round(((safeIndex + 1) / deck.length) * 100) : 0}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="progress-fill"
            style={{ transform: `scaleX(${deck.length > 0 ? (safeIndex + 1) / deck.length : 0})` }}
          />
        </div>
      </div>

      {/* 3D Flashcard */}
      {!currentCard ? (
        <div className="card" style={{ maxWidth: 780, width: '100%', margin: '0 auto', textAlign: 'center', padding: 44 }}>
          <CheckCircle2 size={42} color="var(--emerald)" style={{ marginBottom: 10 }} aria-hidden="true" />
          <h3 style={{ margin: 0, fontSize: 20 }}>Bạn đã hoàn thành toàn bộ bộ thẻ trong bộ lọc này!</h3>
          <p style={{ color: 'var(--text-muted)', marginTop: 6 }}>
            Tắt chế độ chỉ ôn thẻ chưa thuộc hoặc chọn chủ đề khác để tiếp tục luyện phản xạ.
          </p>
          <button type="button" className="btn btn-primary" onClick={() => setOnlyUnlearned(false)}>
            Xem lại toàn bộ thẻ
          </button>
        </div>
      ) : (
        <>
          <div className="flashcard-scene">
            <div
              role="button"
              tabIndex={0}
              aria-pressed={flipped}
              aria-label={`Thẻ flashcard: ${currentCard.question}. Nhấn Enter hoặc Space để lật đáp án.`}
              className={`flashcard-inner ${flipped ? 'flipped' : ''}`}
              onClick={() => setFlipped((f) => !f)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setFlipped((f) => !f);
                }
              }}
            >
              {/* Front Face */}
              <div className="flashcard-face">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div className="chip-row">
                    <span className="pill pill-primary">
                      {currentCard.trackTitle}
                    </span>
                    <span className="pill">{currentCard.moduleName}</span>
                    <span className={`pill ${LEVEL_META[currentCard.level].pillClass}`}>
                      {LEVEL_META[currentCard.level].label}
                    </span>
                  </div>
                  {currentRating && (
                    <span
                      className={`pill ${
                        currentRating === 'good'
                          ? 'pill-basic'
                          : currentRating === 'hard'
                          ? 'pill-intermediate'
                          : 'pill-advanced'
                      }`}
                    >
                      {currentRating === 'good'
                        ? 'Đã thuộc'
                        : currentRating === 'hard'
                        ? 'Tạm nhớ'
                        : 'Cần ôn lại'}
                    </span>
                  )}
                </div>

                <div style={{ textAlign: 'center', padding: '28px 12px' }}>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: 'var(--text-subtle)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.8px',
                      marginBottom: 12,
                    }}
                  >
                    {currentCard.kind === 'comparison'
                      ? 'CÂU HỎI PHÂN BIỆT'
                      : currentCard.kind === 'cv'
                      ? 'BẢO VỆ DỰ ÁN CV'
                      : 'NHẮC TỚI LÀ NHỚ NGAY'}
                  </div>
                  <h2 style={{ margin: 0, fontSize: 25, fontWeight: 800, lineHeight: 1.3 }}>
                    {currentCard.question}
                  </h2>
                  <p style={{ margin: '14px auto 0', maxWidth: 520, fontSize: 13.5, color: 'var(--text-muted)' }}>
                    Hãy tự nói thành tiếng trong 15–30 giây: bản chất là gì, cơ chế ra sao và điểm nào dễ bị hỏi bẫy?
                  </p>
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 12.5,
                    fontWeight: 700,
                    color: 'var(--primary)',
                  }}
                >
                  <FlipHorizontal2 size={15} /> Nhấn vào thẻ hoặc bấm Space để lật đáp án
                </div>
              </div>

              {/* Back Face */}
              <div className="flashcard-face flashcard-back">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--primary)', textTransform: 'uppercase' }}>
                      ĐÁP ÁN CỐT LÕI · {currentCard.question}
                    </span>
                  </div>

                  <div
                    style={{
                      padding: '12px 15px',
                      borderRadius: 10,
                      background: 'var(--primary-soft)',
                      border: '1px solid var(--primary-border)',
                      fontSize: 14.5,
                      fontWeight: 700,
                    }}
                  >
                    {currentCard.essence}
                  </div>

                  {currentCard.mechanism.length > 0 && (
                    <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {currentCard.mechanism.slice(0, 4).map((m, i) => (
                        <li key={i} style={{ fontSize: 13.3 }}>
                          {m}
                        </li>
                      ))}
                    </ul>
                  )}

                  {currentCard.traps.length > 0 && (
                    <div className="trap-box" style={{ marginTop: 2, padding: '10px 13px' }}>
                      <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--rose)', display: 'flex', alignItems: 'center', gap: 5 }}>
                        <AlertTriangle size={14} /> Bẫy cần tránh
                      </div>
                      <div style={{ fontSize: 13, marginTop: 3 }}>{currentCard.traps[0]}</div>
                    </div>
                  )}

                  {currentCard.interviewTip && (
                    <div className="tip-box" style={{ marginTop: 2, padding: '10px 13px' }}>
                      <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--emerald)', display: 'flex', alignItems: 'center', gap: 5 }}>
                        <Sparkles size={14} /> Gợi ý trả lời
                      </div>
                      <div style={{ fontSize: 13, marginTop: 3 }}>{currentCard.interviewTip}</div>
                    </div>
                  )}
                </div>

                <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--text-subtle)', marginTop: 12 }}>
                  Chấm mức độ nhớ bên dưới (phím 1 / 2 / 3) để chuyển thẻ tiếp theo
                </div>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div
            style={{
              maxWidth: 780,
              width: '100%',
              margin: '0 auto',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <div className="chip-row">
              <button className="btn" onClick={goPrev}>
                <ArrowLeft size={15} /> Trước
              </button>
              <button className="btn" onClick={() => setFlipped((f) => !f)}>
                <FlipHorizontal2 size={15} /> Lật thẻ (Space)
              </button>
              <button className="btn" onClick={goNext}>
                Tiếp <ArrowRight size={15} />
              </button>
            </div>

            <div className="chip-row">
              <button
                className="btn"
                style={{ color: 'var(--rose)' }}
                onClick={() => handleRate('again')}
              >
                1 · Quên — ôn lại
              </button>
              <button
                className="btn"
                onClick={() => handleRate('hard')}
              >
                2 · Tạm nhớ
              </button>
              <button className="btn btn-primary" onClick={() => handleRate('good')}>
                3 · Thuộc làu
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
