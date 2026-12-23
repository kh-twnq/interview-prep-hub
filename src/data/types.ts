export type Level = 'basic' | 'intermediate' | 'advanced';

export interface RecallKey {
  label: string;
  aliases: string[];
}

export interface LessonStep {
  title: string;
  detail: string;
}

export interface LessonCodeExample {
  title: string;
  lang: string;
  beforeLabel?: string;
  beforeCode?: string;
  afterLabel?: string;
  afterCode: string;
  walkthrough?: string;
}

export interface LessonReference {
  title: string;
  url: string;
  source: string;
}

export interface LessonGuide {
  whatIsIt: string;
  problem: string;
  analogy?: string;
  howItWorks: LessonStep[];
  codeExample: LessonCodeExample;
  whenToUse?: string[];
  pitfalls: string[];
  references: LessonReference[];
}

export interface ClozeGame {
  template: string;
  answers: string[];
  distractors: string[];
}

export interface ConceptItem {
  id: string;
  trackId: string;
  moduleName: string;
  title: string;
  level: Level;
  essence: string;
  mechanism: string[];
  examples?: string[];
  codeSnippet?: string;
  codeLang?: string;
  traps: string[];
  interviewTip?: string;
  diagramId?: string;
  tags: string[];
  recallKeys?: RecallKey[];
  guide?: LessonGuide;
  clozeGame?: ClozeGame;
}

export interface ComparisonItem {
  id: string;
  trackId: string;
  pair: string;
  diff: string[];
  when: string[];
  trap: string;
}

export interface KnowledgeTrack {
  id: string;
  order: number;
  title: string;
  shortTitle: string;
  category: 'java-spring' | 'design-arch' | 'production-backend';
  accentColor: string;
  iconName: string;
  description: string;
  sourceLabel: string;
  concepts: ConceptItem[];
  comparisons: ComparisonItem[];
}

export interface QuizQuestion {
  id: string;
  trackId: string;
  level: Level;
  question: string;
  code?: string;
  options: string[];
  correctIndices: number[];
  multiSelect?: boolean;
  explanation: string;
  trapNote?: string;
}

export interface OpenEndedQuestion {
  id: string;
  title: string;
  level: Level;
  prompt: string;
  followUps: string[];
  modelAnswer: {
    essence: string;
    mechanism: string;
    tradeoff: string;
    cvAnchor: string;
  };
  checklist: string[];
}

export interface CompanyInterviewPack {
  id: string;
  name: string;
  role: string;
  location: string;
  priorityTier: 'tier1' | 'tier2' | 'stretch';
  fitScore: number;
  interviewLanguage: string;
  dsaWeight: string;
  accentColor: string;
  stackTags: string[];
  jdSummary: string;
  whyYouFit: string[];
  watchOuts: string[];
  focusTracks: string[];
  mcqs: QuizQuestion[];
  openQuestions: OpenEndedQuestion[];
}

export interface CvStoryCard {
  id: string;
  company: string;
  period: string;
  role: string;
  headline: string;
  tags: string[];
  star: {
    situation: string;
    task: string;
    action: string;
    result: string;
  };
  techDeepDive: string[];
  hardFollowUps: {
    question: string;
    answer: string;
  }[];
}
