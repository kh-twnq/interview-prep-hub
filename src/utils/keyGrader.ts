import type { ConceptItem, KnowledgeTrack, RecallKey } from '../data/types';
import type { ProgressState } from '../data/store';

export interface KeyEvalResult {
  key: RecallKey;
  matched: boolean;
  matchedAlias?: string;
}

export interface RecallEvaluation {
  passed: boolean;
  tooShort: boolean;
  matchedCount: number;
  requiredCount: number;
  totalKeys: number;
  scorePct: number;
  results: KeyEvalResult[];
}

export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9+@#.%<>()]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasBoundedPhrase(haystack: string, needle: string): boolean {
  if (!needle) return false;
  const startsWord = /^[a-z0-9@]/.test(needle);
  const endsWord = /[a-z0-9]$/.test(needle);
  const prefix = startsWord ? '(^|[^a-z0-9@])' : '';
  const suffix = endsWord ? '($|[^a-z0-9])' : '';
  const re = new RegExp(`${prefix}${escapeRegExp(needle)}${suffix}`);
  return re.test(haystack);
}

function aliasMatches(normInput: string, inputWords: Set<string>, rawAlias: string): boolean {
  const normAlias = normalizeText(rawAlias);
  if (!normAlias) return false;

  // 1. Word-bounded phrase match (prevents "checked" matching "unchecked" or "@valid" matching "validation")
  if (hasBoundedPhrase(normInput, normAlias)) return true;

  // 2. Punctuation-relaxed bounded match while preserving "@" annotations (e.g. "o(1)" -> "o 1", "b+tree" -> "b tree")
  const softInput = normInput.replace(/[^a-z0-9@]+/g, ' ').replace(/\s+/g, ' ').trim();
  const softAlias = normAlias.replace(/[^a-z0-9@]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (softAlias.length >= 3 && hasBoundedPhrase(softInput, softAlias)) return true;

  // 3. Order-independent multi-token match for non-directional phrases (skip "X sang Y" / "X thanh Y")
  const isDirectional = /\b(sang|thanh|to|ve|tu)\b/.test(softAlias);
  const aliasTokens = softAlias.split(' ').filter((w) => w.length >= 2);
  if (!isDirectional && aliasTokens.length >= 2) {
    const softWords = new Set(softInput.split(' '));
    const allPresent = aliasTokens.every((tok) => softWords.has(tok) || inputWords.has(tok));
    if (allPresent) return true;
  }

  return false;
}

export function getConceptRecallKeys(concept: ConceptItem): RecallKey[] {
  if (concept.recallKeys && concept.recallKeys.length > 0) {
    return concept.recallKeys;
  }
  // Safe fallback if a concept ever lacks explicit keys
  const fallback: RecallKey[] = [];
  if (concept.tags.length > 0) {
    concept.tags.slice(0, 3).forEach((t) => {
      if (t.length >= 2 && !/^m\d$/i.test(t) && !['basic', 'intermediate', 'advanced'].includes(t)) {
        fallback.push({ label: t, aliases: [t] });
      }
    });
  }
  if (fallback.length === 0) {
    fallback.push({
      label: concept.title,
      aliases: [concept.title],
    });
  }
  return fallback;
}

export function evaluateKeyRecall(concept: ConceptItem, userAnswer: string): RecallEvaluation {
  const keys = getConceptRecallKeys(concept);
  const normInput = normalizeText(userAnswer);
  const inputWords = new Set(normInput.split(' ').filter(Boolean));
  const tooShort = normInput.length < 12;

  const results: KeyEvalResult[] = keys.map((key) => {
    for (const alias of key.aliases) {
      if (aliasMatches(normInput, inputWords, alias)) {
        return { key, matched: true, matchedAlias: alias };
      }
    }
    return { key, matched: false };
  });

  const matchedCount = results.filter((r) => r.matched).length;
  const totalKeys = keys.length;
  // Require at least 65% of keys (e.g., 2/3, 3/4, 2/2)
  const requiredCount = Math.max(1, Math.ceil(totalKeys * 0.65));
  const scorePct = totalKeys > 0 ? Math.round((matchedCount / totalKeys) * 100) : 0;
  const passed = !tooShort && matchedCount >= requiredCount;

  return {
    passed,
    tooShort,
    matchedCount,
    requiredCount,
    totalKeys,
    scorePct,
    results,
  };
}

export function isLessonPassed(state: ProgressState, conceptId: string): boolean {
  return Boolean(state.passedLessons[conceptId]);
}

export function isTrackUnlocked(
  tracks: KnowledgeTrack[],
  trackId: string,
  state: ProgressState,
): boolean {
  if (state.sequentialMode === 'track-free') return true;
  const idx = tracks.findIndex((t) => t.id === trackId);
  if (idx <= 0) return true; // Track 1 always unlocked
  const prevTrack = tracks[idx - 1];
  return Boolean(state.passedTrackQuizzes[prevTrack.id]);
}

export function getTrackProgress(track: KnowledgeTrack, state: ProgressState) {
  const total = track.concepts.length;
  const passedCount = track.concepts.filter((c) => isLessonPassed(state, c.id)).length;
  const allLessonsPassed = total > 0 && passedCount === total;
  const quizPassed = Boolean(state.passedTrackQuizzes[track.id]);
  const firstUnpassedIdx = track.concepts.findIndex((c) => !isLessonPassed(state, c.id));
  const currentLessonIdx = firstUnpassedIdx === -1 ? Math.max(0, total - 1) : firstUnpassedIdx;
  const pct = total > 0 ? Math.round((passedCount / total) * 100) : 0;

  return {
    total,
    passedCount,
    allLessonsPassed,
    quizUnlocked: allLessonsPassed,
    quizPassed,
    currentLessonIdx,
    pct,
  };
}

export function isLessonUnlocked(
  tracks: KnowledgeTrack[],
  track: KnowledgeTrack,
  lessonIdx: number,
  state: ProgressState,
): boolean {
  if (!isTrackUnlocked(tracks, track.id, state)) return false;
  if (lessonIdx <= 0) return true;
  const prevConcept = track.concepts[lessonIdx - 1];
  return prevConcept ? isLessonPassed(state, prevConcept.id) : false;
}
