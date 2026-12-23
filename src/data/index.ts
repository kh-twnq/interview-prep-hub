import sheetTracksRaw from './sheetTracks.json';
import extraTracksRaw from './extraTracks.json';
import quizzesCoreRaw from './quizzesCore.json';
import companyPacksRaw from './companyPacks.json';
import cvVaultRaw from './cvVault.json';
import recallKeysRaw from './recallKeys.json';
import lessonGuidesRaw from './lessonGuides.json';
import clozeGamesRaw from './clozeGames.json';
import type {
  ClozeGame,
  CompanyInterviewPack,
  ComparisonItem,
  ConceptItem,
  CvStoryCard,
  KnowledgeTrack,
  LessonGuide,
  Level,
  QuizQuestion,
  RecallKey,
} from './types';

export interface FlashcardItem {
  id: string;
  trackId: string;
  trackTitle: string;
  accentColor: string;
  moduleName: string;
  level: Level;
  question: string;
  essence: string;
  mechanism: string[];
  traps: string[];
  interviewTip?: string;
  codeSnippet?: string;
  kind: 'concept' | 'comparison' | 'cv';
}

const sheetTracks = sheetTracksRaw as KnowledgeTrack[];
const extraTracks = extraTracksRaw as KnowledgeTrack[];
const recallKeyMap = recallKeysRaw as Record<string, RecallKey[]>;
const lessonGuideMap = lessonGuidesRaw as Record<string, LessonGuide>;
const clozeGameMap = clozeGamesRaw as Record<string, ClozeGame>;

export const ALL_TRACKS: KnowledgeTrack[] = [...sheetTracks, ...extraTracks]
  .map((track) => ({
    ...track,
    concepts: track.concepts.map((c) => ({
      ...c,
      recallKeys: recallKeyMap[c.id] || c.recallKeys,
      guide: lessonGuideMap[c.id] || c.guide,
      clozeGame: clozeGameMap[c.id] || c.clozeGame,
    })),
  }))
  .sort((a, b) => a.order - b.order);

export const TRACK_MAP: Record<string, KnowledgeTrack> = Object.fromEntries(
  ALL_TRACKS.map((t) => [t.id, t]),
);

export const ALL_CONCEPTS: ConceptItem[] = ALL_TRACKS.flatMap((t) => t.concepts);
export const ALL_COMPARISONS: ComparisonItem[] = ALL_TRACKS.flatMap((t) => t.comparisons);
export const ALL_QUIZZES: QuizQuestion[] = quizzesCoreRaw as QuizQuestion[];
export const COMPANY_PACKS: CompanyInterviewPack[] = companyPacksRaw as CompanyInterviewPack[];
export const CV_STORIES: CvStoryCard[] = cvVaultRaw as CvStoryCard[];

export const ALL_FLASHCARDS: FlashcardItem[] = [
  ...ALL_TRACKS.flatMap((track) =>
    track.concepts.map(
      (c): FlashcardItem => ({
        id: `fc-c-${c.id}`,
        trackId: track.id,
        trackTitle: track.shortTitle,
        accentColor: track.accentColor,
        moduleName: c.moduleName,
        level: c.level,
        question: c.title,
        essence: c.guide?.whatIsIt || c.essence,
        mechanism: c.guide
          ? c.guide.howItWorks.map((s) => `${s.title}: ${s.detail}`)
          : c.mechanism,
        traps: c.guide?.pitfalls || c.traps,
        interviewTip: c.guide?.problem || c.interviewTip,
        codeSnippet: c.guide?.codeExample.afterCode || c.codeSnippet,
        kind: 'concept',
      }),
    ),
  ),
  ...ALL_TRACKS.flatMap((track) =>
    track.comparisons.map(
      (cmp): FlashcardItem => ({
        id: `fc-cmp-${cmp.id}`,
        trackId: track.id,
        trackTitle: track.shortTitle,
        accentColor: track.accentColor,
        moduleName: 'Phân biệt nhanh',
        level: 'intermediate',
        question: `Phân biệt: ${cmp.pair}`,
        essence: cmp.diff[0] || cmp.pair,
        mechanism: [...cmp.diff.slice(1), ...cmp.when],
        traps: cmp.trap ? [cmp.trap] : [],
        kind: 'comparison',
      }),
    ),
  ),
  ...CV_STORIES.map(
    (s): FlashcardItem => ({
      id: `fc-cv-${s.id}`,
      trackId: 'cv-star',
      trackTitle: 'CV & STAR',
      accentColor: '#059669',
      moduleName: s.company,
      level: 'advanced',
      question: `Bảo vệ CV (90s STAR): ${s.headline}`,
      essence: `${s.star.situation} → ${s.star.result}`,
      mechanism: [
        `Nhiệm vụ: ${s.star.task}`,
        `Hành động: ${s.star.action}`,
        ...s.techDeepDive.slice(0, 2),
      ],
      traps: s.hardFollowUps[0]
        ? [`Câu hỏi xoáy hay gặp: ${s.hardFollowUps[0].question}`]
        : [],
      interviewTip: s.hardFollowUps[0]?.answer,
      kind: 'cv',
    }),
  ),
];

export const LEVEL_META: Record<Level, { label: string; pillClass: string }> = {
  basic: { label: 'Cơ bản', pillClass: 'pill-basic' },
  intermediate: { label: 'Thực chiến', pillClass: 'pill-intermediate' },
  advanced: { label: 'Cơ chế & Senior', pillClass: 'pill-advanced' },
};

export const CATEGORY_LABELS: Record<KnowledgeTrack['category'], string> = {
  'java-spring': 'Java & Spring',
  'design-arch': 'Thiết kế & Kiến trúc',
  'production-backend': 'Production & Full-Stack',
};

export const TIER_META: Record<
  CompanyInterviewPack['priorityTier'],
  { label: string; shortLabel: string; color: string; pillClass: string }
> = {
  tier1: {
    label: 'Đợt 1 · Ưu tiên cao',
    shortLabel: 'Đợt 1',
    color: '#059669',
    pillClass: 'pill-basic',
  },
  tier2: {
    label: 'Đợt 2 · Thực chiến',
    shortLabel: 'Đợt 2',
    color: '#d97706',
    pillClass: 'pill-intermediate',
  },
  stretch: {
    label: 'Mở rộng · Stretch',
    shortLabel: 'Stretch',
    color: '#7c3aed',
    pillClass: 'pill-primary',
  },
};
