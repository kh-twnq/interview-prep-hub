import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  GripVertical,
  RotateCcw,
  Shuffle,
  Trophy,
  Unlock,
  X,
  XCircle,
} from 'lucide-react';
import type { ClozeGame } from '../data/types';

interface ClozeDragGameProps {
  lessonId: string;
  lessonTitle: string;
  game: ClozeGame;
  hasNextLesson: boolean;
  nextLessonTitle?: string;
  alreadyPassed: boolean;
  onPass: (completedSentence: string, totalBlanks: number) => void;
  onGoNext: () => void;
  onStartTrackQuiz: () => void;
}

interface BankToken {
  id: string;
  text: string;
}

interface DragPayload {
  tokenId: string;
  fromSlot: number | null;
}

function deterministicShuffle<T>(arr: T[], seedStr: string): T[] {
  const copy = [...arr];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  for (let i = copy.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const ClozeDragGame: React.FC<ClozeDragGameProps> = ({
  lessonId,
  lessonTitle,
  game,
  hasNextLesson,
  nextLessonTitle,
  alreadyPassed,
  onPass,
  onGoNext,
  onStartTrackQuiz,
}) => {
  const blankCount = game.answers.length;
  const [shuffleNonce, setShuffleNonce] = useState(0);
  const [slots, setSlots] = useState<(string | null)[]>(() => Array(blankCount).fill(null));
  const [activeSlot, setActiveSlot] = useState<number>(0);
  const [dragOverSlot, setDragOverSlot] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [justPassed, setJustPassed] = useState(false);
  const [draggingPayload, setDraggingPayload] = useState<DragPayload | null>(null);

  const bankTokens: BankToken[] = useMemo(() => {
    const raw = [...game.answers, ...game.distractors].map((text, idx) => ({
      id: `${lessonId}-tok-${idx}`,
      text,
    }));
    return deterministicShuffle(raw, `${lessonId}-${shuffleNonce}`);
  }, [game.answers, game.distractors, lessonId, shuffleNonce]);

  const tokenById = useMemo(
    () => Object.fromEntries(bankTokens.map((t) => [t.id, t])),
    [bankTokens],
  );

  // Reset when changing lesson
  useEffect(() => {
    setSlots(Array(game.answers.length).fill(null));
    setActiveSlot(0);
    setDragOverSlot(null);
    setChecked(false);
    setJustPassed(false);
    setShuffleNonce(0);
  }, [lessonId, game.answers.length]);

  const usedTokenIds = useMemo(() => new Set(slots.filter(Boolean) as string[]), [slots]);

  const templateParts = useMemo(() => {
    // Split template into text chunks and blank indices using {{0}}, {{1}}...
    const segments: ({ type: 'text'; value: string } | { type: 'blank'; index: number })[] = [];
    const regex = /\{\{(\d+)\}\}/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(game.template)) !== null) {
      if (match.index > lastIndex) {
        segments.push({ type: 'text', value: game.template.slice(lastIndex, match.index) });
      }
      segments.push({ type: 'blank', index: Number(match[1]) });
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < game.template.length) {
      segments.push({ type: 'text', value: game.template.slice(lastIndex) });
    }
    return segments;
  }, [game.template]);

  const findNextEmpty = (nextSlots: (string | null)[], startFrom = 0): number => {
    for (let i = startFrom; i < nextSlots.length; i++) {
      if (!nextSlots[i]) return i;
    }
    for (let i = 0; i < startFrom; i++) {
      if (!nextSlots[i]) return i;
    }
    return Math.min(startFrom, nextSlots.length - 1);
  };

  const placeTokenInSlot = (tokenId: string, targetSlot: number, fromSlot: number | null) => {
    if (targetSlot < 0 || targetSlot >= blankCount) return;
    setChecked(false);
    setJustPassed(false);
    setSlots((prev) => {
      const next = [...prev];
      const existingAtTarget = next[targetSlot];
      if (fromSlot !== null) {
        next[fromSlot] = existingAtTarget;
        next[targetSlot] = tokenId;
      } else {
        // Remove token if somehow already placed elsewhere
        for (let i = 0; i < next.length; i++) {
          if (next[i] === tokenId) next[i] = null;
        }
        next[targetSlot] = tokenId;
      }
      setActiveSlot(findNextEmpty(next, targetSlot + 1));
      return next;
    });
  };

  const removeSlot = (slotIdx: number) => {
    setChecked(false);
    setJustPassed(false);
    setSlots((prev) => {
      const next = [...prev];
      next[slotIdx] = null;
      return next;
    });
    setActiveSlot(slotIdx);
  };

  const handleBankChipClick = (tokenId: string) => {
    if (usedTokenIds.has(tokenId)) return;
    const target = slots[activeSlot] === null ? activeSlot : findNextEmpty(slots, 0);
    placeTokenInSlot(tokenId, target, null);
  };

  const handleDragStart = (e: React.DragEvent, tokenId: string, fromSlot: number | null) => {
    const payload: DragPayload = { tokenId, fromSlot };
    setDraggingPayload(payload);
    e.dataTransfer.setData('application/json', JSON.stringify(payload));
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDropOnSlot = (e: React.DragEvent, slotIdx: number) => {
    e.preventDefault();
    setDragOverSlot(null);
    let payload = draggingPayload;
    try {
      const raw = e.dataTransfer.getData('application/json');
      if (raw) payload = JSON.parse(raw) as DragPayload;
    } catch {
      // fallback to state payload
    }
    setDraggingPayload(null);
    if (!payload) return;
    placeTokenInSlot(payload.tokenId, slotIdx, payload.fromSlot);
  };

  const handleDropOnBank = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOverSlot(null);
    let payload = draggingPayload;
    try {
      const raw = e.dataTransfer.getData('application/json');
      if (raw) payload = JSON.parse(raw) as DragPayload;
    } catch {
      // ignore
    }
    setDraggingPayload(null);
    if (payload && payload.fromSlot !== null) {
      removeSlot(payload.fromSlot);
    }
  };

  const filledCount = slots.filter(Boolean).length;
  const allFilled = filledCount === blankCount;

  const slotStatus = slots.map((tokId, idx) => {
    if (!checked || !tokId) return 'idle' as const;
    const chosen = tokenById[tokId]?.text?.trim().toLowerCase();
    const expected = game.answers[idx]?.trim().toLowerCase();
    return chosen === expected ? ('correct' as const) : ('wrong' as const);
  });

  const correctCount = slotStatus.filter((s) => s === 'correct').length;
  const isAllCorrect = checked && correctCount === blankCount;

  const handleCheck = () => {
    if (!allFilled) return;
    setChecked(true);
    const okCount = slots.filter((tokId, idx) => {
      if (!tokId) return false;
      return tokenById[tokId]?.text?.trim().toLowerCase() === game.answers[idx]?.trim().toLowerCase();
    }).length;

    if (okCount === blankCount) {
      const completed = game.template.replace(
        /\{\{(\d+)\}\}/g,
        (_, n) => game.answers[Number(n)] || '',
      );
      setJustPassed(true);
      onPass(completed, blankCount);
    }
  };

  const handleClearWrong = () => {
    setSlots((prev) => {
      const next = prev.map((tokId, idx) => {
        if (!tokId) return null;
        const ok =
          tokenById[tokId]?.text?.trim().toLowerCase() === game.answers[idx]?.trim().toLowerCase();
        return ok ? tokId : null;
      });
      setActiveSlot(findNextEmpty(next, 0));
      return next;
    });
    setChecked(false);
    setJustPassed(false);
  };

  const handleReset = (reshuffle = false) => {
    setSlots(Array(blankCount).fill(null));
    setActiveSlot(0);
    setChecked(false);
    setJustPassed(false);
    if (reshuffle) setShuffleNonce((n) => n + 1);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Header status strip */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 8,
          padding: '8px 12px',
          borderRadius: 9,
          background: 'var(--surface-2)',
          border: '1px solid var(--border)',
          fontSize: 12.8,
        }}
      >
        <span style={{ color: 'var(--text-muted)' }}>
          Kéo hoặc bấm từ vào{' '}
          <strong style={{ color: 'var(--text)' }}>{blankCount} chỗ trống</strong>
        </span>
        <div className="chip-row">
          <span className="pill tabular">
            Đã điền {filledCount}/{blankCount}
          </span>
          <button className="btn btn-sm" onClick={() => handleReset(true)} title="Trộn lại thứ tự từ">
            <Shuffle size={13} /> Trộn lại
          </button>
          <button className="btn btn-sm" onClick={() => handleReset(false)} title="Xóa toàn bộ ô trống">
            <RotateCcw size={13} /> Xóa hết
          </button>
        </div>
      </div>

      {/* Interactive Sentence Board with Drop Slots */}
      <div className="cloze-board">
        <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-subtle)', marginBottom: 8 }}>
          Hoàn thiện câu chốt cho: {lessonTitle}
        </div>
        <div className="cloze-sentence">
          {templateParts.map((part, pIdx) => {
            if (part.type === 'text') {
              return <React.Fragment key={pIdx}>{part.value}</React.Fragment>;
            }
            const sIdx = part.index;
            const placedId = slots[sIdx];
            const placedToken = placedId ? tokenById[placedId] : null;
            const status = slotStatus[sIdx];
            const isOver = dragOverSlot === sIdx;
            const isFocused = !placedToken && activeSlot === sIdx;

            return (
              <button
                key={pIdx}
                type="button"
                className={`cloze-slot ${placedToken ? 'filled' : ''} ${isFocused ? 'focused' : ''} ${
                  isOver ? 'drag-over' : ''
                } ${status === 'correct' ? 'correct' : status === 'wrong' ? 'wrong' : ''}`}
                aria-label={
                  placedToken
                    ? `Ô trống ${sIdx + 1} đang chứa ${placedToken.text}, nhấn để gỡ`
                    : `Ô trống ${sIdx + 1} đang trống, nhấn để chọn vị trí điền`
                }
                onClick={() => {
                  if (placedToken) {
                    removeSlot(sIdx);
                  } else {
                    setActiveSlot(sIdx);
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  if (dragOverSlot !== sIdx) setDragOverSlot(sIdx);
                }}
                onDragLeave={() => {
                  if (dragOverSlot === sIdx) setDragOverSlot(null);
                }}
                onDrop={(e) => handleDropOnSlot(e, sIdx)}
                title={
                  placedToken
                    ? 'Nhấn để gỡ ra hoặc kéo sang ô khác'
                    : `Ô trống #${sIdx + 1} — thả từ khóa vào đây`
                }
              >
                {placedToken ? (
                  <span
                    className="cloze-placed"
                    draggable
                    onDragStart={(e) => handleDragStart(e, placedToken.id, sIdx)}
                    onDragEnd={() => {
                      setDragOverSlot(null);
                      setDraggingPayload(null);
                    }}
                  >
                    <span>{placedToken.text}</span>
                    {status === 'correct' ? (
                      <CheckCircle2 size={14} color="var(--emerald)" aria-hidden="true" />
                    ) : status === 'wrong' ? (
                      <XCircle size={14} color="var(--rose)" aria-hidden="true" />
                    ) : (
                      <X size={13} style={{ opacity: 0.55 }} aria-hidden="true" />
                    )}
                  </span>
                ) : (
                  <span className="cloze-placeholder">chỗ trống {sIdx + 1}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Draggable Word Bank */}
      <div
        className="cloze-bank"
        onDragOver={(e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
        }}
        onDrop={handleDropOnBank}
      >
        <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-subtle)', marginBottom: 10 }}>
          Kho từ khóa ({bankTokens.length - usedTokenIds.size} mảnh còn lại · có chứa từ gây nhiễu)
        </div>
        <div className="cloze-bank-chips">
          {bankTokens.map((tok) => {
            const used = usedTokenIds.has(tok.id);
            return (
              <button
                key={tok.id}
                type="button"
                className={`cloze-chip ${used ? 'used' : ''}`}
                disabled={used}
                draggable={!used}
                onClick={() => handleBankChipClick(tok.id)}
                onDragStart={(e) => handleDragStart(e, tok.id, null)}
                onDragEnd={() => {
                  setDragOverSlot(null);
                  setDraggingPayload(null);
                }}
              >
                <GripVertical size={13} style={{ opacity: 0.45, flexShrink: 0 }} />
                <span>{tok.text}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Action Bar */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <div style={{ fontSize: 12.5, color: 'var(--text-subtle)' }}>
          {isAllCorrect
            ? `Hoàn thành ${blankCount}/${blankCount} — đã mở khóa ${hasNextLesson ? 'bài tiếp theo' : 'Test Chặng'}!`
            : alreadyPassed && !justPassed
            ? 'Bạn đã mở khóa bài này rồi — có thể chơi lại bất cứ lúc nào.'
            : allFilled
            ? 'Đã điền đủ các ô trống — bấm kiểm tra ngay!'
            : `Còn ${blankCount - filledCount} ô trống chưa điền.`}
        </div>

        <div className="chip-row">
          {checked && !isAllCorrect && (
            <button className="btn btn-sm" onClick={handleClearWrong}>
              <RotateCcw size={14} /> Gỡ các ô sai để thử lại
            </button>
          )}
          <button
            className="btn btn-primary"
            disabled={!allFilled || isAllCorrect}
            onClick={handleCheck}
          >
            <CheckCircle2 size={15} /> Kiểm tra &amp; Mở khóa
          </button>
        </div>
      </div>

      {/* Result Feedback Banner */}
      {checked && (
        <div
          role="status"
          aria-live="polite"
          className={isAllCorrect ? 'tip-box' : 'trap-box'}
          style={{ marginTop: 0 }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 15,
              fontWeight: 700,
              color: isAllCorrect ? 'var(--emerald)' : 'var(--rose)',
            }}
          >
            {isAllCorrect ? (
              <>
                <Award size={19} /> Chính xác {blankCount}/{blankCount}! Đã mở khóa{' '}
                {hasNextLesson ? `Bài tiếp theo` : 'Test Chặng'}!
              </>
            ) : (
              <>
                <XCircle size={19} /> Đúng {correctCount}/{blankCount} ô — hãy kéo lại các ô bị đánh dấu đỏ nhé!
              </>
            )}
          </div>

          {isAllCorrect && (
            <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {hasNextLesson ? (
                <button className="btn btn-primary" onClick={onGoNext}>
                  <Unlock size={15} /> Sang bài tiếp theo{nextLessonTitle ? `: ${nextLessonTitle}` : ''}{' '}
                  <ArrowRight size={15} />
                </button>
              ) : (
                <button className="btn btn-primary" onClick={onStartTrackQuiz}>
                  <Trophy size={15} /> Hoàn thành Chặng! Vào làm Test Chặng ngay <ArrowRight size={15} />
                </button>
              )}
              <button className="btn btn-sm" onClick={() => handleReset(true)}>
                <Shuffle size={14} /> Chơi lại lần nữa
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
