// ==========================================
// 1. CORE TYPES & MANIFEST
// ==========================================

export type CEFRLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";

export type SkillType =
  | "foundation"
  | "listening"
  | "speaking"
  | "reading"
  | "writing"
  | "boss_quiz";

export interface BilingualText {
  en: string;
  mm: string;
}

export interface Manifest {
  version: string;
  levels: LevelManifest[];
}

export interface LevelManifest {
  level: CEFRLevel;
  titleEn: string;
  titleMm: string;
  descriptionEn?: string;
  descriptionMm?: string;
  units: UnitManifest[];
}

export interface UnitManifest {
  unitId: string; // e.g., "a1-u1"
  unitNumber: number;
  unitTitleEn: string;
  unitTitleMm: string;
  coverImage: string;
  lessons: LessonMeta[];
}

export interface LessonMeta {
  lessonId: string; // e.g., "a1-u1-l1"
  skill: SkillType;
  titleEn: string;
  titleMm: string;
  durationMin: number;
  xpReward: number;
  jsonPath: string; // e.g., "/data/lessons/a1-u1-l1-foundation.json"
  nextLessonId: string | null;
  passScorePercent?: number; // Required for boss_quiz (e.g., 80)
}

// ==========================================
// 2. LESSON FILE ROOT
// ==========================================

export interface LessonData {
  lessonId: string;
  unitId: string;
  level: CEFRLevel;
  skill: SkillType;
  titleEn: string;
  titleMm: string;
  xpReward: number;
  passScorePercent?: number;
  nextLessonId: string | null;
  slides: LessonSlide[];
}

// ==========================================
// 3. SHARED SLIDE TYPES (INTRO & RECAP)
// ==========================================

export interface BaseSlide {
  id: string;
  titleEn?: string;
  titleMm?: string;
  imageUrl?: string;
}

export interface IntroSlide extends BaseSlide {
  type: "intro";
  scenarioEn: string;
  scenarioMm: string;
  goalEn: string;
  goalMm: string;
  previewWords?: Array<{
    word: string;
    mm: string;
    phonetic?: string;
  }>;
}

export interface RecapSlide extends BaseSlide {
  type: "recap";
  cheatSheet: Array<{
    en: string;
    mm: string;
  }>;
  closingNoteEn?: string;
  closingNoteMm?: string;
}

// ==========================================
// 4. SKILL-SPECIFIC TEACHING SLIDES
// ==========================================

// --- L1: Foundation ---
export interface VocabCardItem {
  id: string;
  word: string;
  partOfSpeech: string;
  phonetic?: string;
  mm: string;
  exampleEn: string;
  exampleMm: string;
  imageUrl?: string;
  audioUrl?: string;
}

export interface FoundationVocabSlide extends BaseSlide {
  type: "foundation_vocab";
  cards: VocabCardItem[];
}

export interface FoundationGrammarSlide extends BaseSlide {
  type: "foundation_grammar";
  ruleTitleEn: string;
  ruleTitleMm: string;
  explanationEn: string;
  explanationMm: string;
  formula?: string; // e.g., "Subject + am/is/are + Noun"
  examples: Array<{
    en: string;
    mm: string;
    highlight?: string;
  }>;
}

// --- L2: Listening ---
export interface TranscriptLine {
  speaker: string;
  gender?: "male" | "female";
  en: string;
  mm: string;
  startSec?: number;
}

export interface ListeningAudioSlide extends BaseSlide {
  type: "listening_audio";
  mode: "first_listen" | "guided_listen";
  audioUrl?: string; // Optional .mp3 fallback; uses Web Speech API if omitted
  speechRate?: number; // e.g., 0.85 for A1, 1.0 for B1+
  transcript: TranscriptLine[];
  contextHintEn?: string;
  contextHintMm?: string;
}

export interface MmPronunciationTipSlide extends BaseSlide {
  type: "mm_pronunciation_tip";
  focusSound: string; // e.g., "Final -s / -ed"
  tipEn: string;
  tipMm: string;
  examples: Array<{
    text: string;
    mmPhonetic: string;
    noteMm?: string;
  }>;
}

// --- L3: Speaking ---
export interface SpeakingModelSlide extends BaseSlide {
  type: "speaking_model";
  targetPhrase: string;
  syllables: Array<{
    text: string;
    stressed: boolean;
  }>;
  mmPhonetic: string;
  meaningMm: string;
  usageTipMm?: string;
  audioUrl?: string;
}

export interface SpeakingShadowingSlide extends BaseSlide {
  type: "speaking_shadowing";
  promptEn: string;
  promptMm: string;
  targetText: string;
  mmPhonetic?: string;
  speechRate?: number;
  audioUrl?: string;
}

export interface SpeakingRoleplaySlide extends BaseSlide {
  type: "speaking_roleplay";
  partnerName: string;
  partnerGender?: "male" | "female";
  userGender?: "male" | "female";
  partnerLineEn: string;
  partnerLineMm: string;
  userPromptEn: string; // What the user should say
  userPromptMm: string;
  expectedKeywords?: string[]; // Used if SpeechRecognition is available
}

// --- L4: Reading ---
export interface GlossaryTerm {
  word: string;
  partOfSpeech: string;
  mm: string;
  phonetic?: string;
}

export interface ReadingPassageSlide extends BaseSlide {
  type: "reading_passage";
  format: "chat" | "menu" | "email" | "article" | "sign";
  senderOrAuthor?: string;
  paragraphs: Array<{
    en: string;
    mm: string;
  }>;
  glossary: GlossaryTerm[]; // Words highlighted & tappable inside the passage
}

// --- L5: Writing ---
export interface WritingPatternSlide extends BaseSlide {
  type: "writing_pattern";
  patternTitleEn: string;
  patternTitleMm: string;
  burmeseOrderBlocks: Array<{
    label: string; // e.g., "Subject"
    textMm: string;
    role: "subject" | "verb" | "object" | "time" | "other";
  }>;
  englishOrderBlocks: Array<{
    label: string;
    textEn: string;
    role: "subject" | "verb" | "object" | "time" | "other";
  }>;
  noteMm: string;
}

// ==========================================
// 5. INTERACTIVE EXERCISE SLIDES (6 TYPES)
// ==========================================

export interface BaseExerciseSlide extends BaseSlide {
  promptEn: string;
  promptMm: string;
  feedbackEn: string;
  feedbackMm: string;
  audioText?: string; // Optional Web Speech prompt (for listening exercises)
  audioUrl?: string;
  srsSeed?: {
    term: string;
    meaningMm: string;
    exampleEn?: string;
  };
}

// 1. Multiple Choice
export interface McqOption {
  id: string;
  textEn: string;
  textMm?: string;
  imageUrl?: string;
  audioText?: string;
}

export interface McqExerciseSlide extends BaseExerciseSlide {
  type: "mcq";
  options: McqOption[];
  correctOptionId: string;
}

// 2. Fill in the Blank (Wordbank or Typed)
export interface FillBlankExerciseSlide extends BaseExerciseSlide {
  type: "fill_blank";
  mode: "wordbank" | "type";
  sentenceParts: string[]; // Split around blanks, e.g., ["I ", " from Yangon."]
  correctAnswers: string[]; // Accepted answers per blank (case-insensitive)
  wordBank?: string[]; // Required when mode === "wordbank"
  hintMm?: string;
}

// 3. Word Order Tile Builder
export interface WordOrderExerciseSlide extends BaseExerciseSlide {
  type: "word_order";
  meaningMm: string; // Target meaning to build
  scrambledWords: string[];
  correctOrder: string[];
}

// 4. Match Pairs
export interface MatchPairItem {
  id: string;
  leftText: string; // English word/phrase
  rightText: string; // Myanmar meaning or matched English pair
  audioText?: string;
}

export interface MatchPairsExerciseSlide extends BaseExerciseSlide {
  type: "match_pairs";
  pairs: MatchPairItem[];
}

// 5. True / False
export interface TrueFalseExerciseSlide extends BaseExerciseSlide {
  type: "true_false";
  statementEn: string;
  statementMm?: string;
  excerptEn?: string; // Optional short quote from passage/audio
  correctAnswer: boolean;
}

// 6. Short Answer / Guided Free Write
export interface ShortAnswerExerciseSlide extends BaseExerciseSlide {
  type: "short_answer";
  minWords?: number;
  placeholderEn?: string;
  requiredKeywords?: string[]; // Highlighted live as user types
  selfCheckItems: BilingualText[];
  modelAnswerEn: string;
  modelAnswerMm: string;
}

// ==========================================
// 6. MASTER UNIONS & LOCALSTORAGE STATE
// ==========================================

export type ExerciseSlide =
  | McqExerciseSlide
  | FillBlankExerciseSlide
  | WordOrderExerciseSlide
  | MatchPairsExerciseSlide
  | TrueFalseExerciseSlide
  | ShortAnswerExerciseSlide;

export type TeachingSlide =
  | IntroSlide
  | RecapSlide
  | FoundationVocabSlide
  | FoundationGrammarSlide
  | ListeningAudioSlide
  | MmPronunciationTipSlide
  | SpeakingModelSlide
  | SpeakingShadowingSlide
  | SpeakingRoleplaySlide
  | ReadingPassageSlide
  | WritingPatternSlide;

export type LessonSlide = TeachingSlide | ExerciseSlide;

export interface SrsItem {
  id: string;
  term: string;
  meaningMm: string;
  exampleEn?: string;
  lessonId: string;
  intervalDays: 1 | 3 | 7 | 14;
  nextReviewDate: string; // ISO date string (YYYY-MM-DD)
  mastered: boolean;
}

export interface SavedNote {
  id: string;
  lessonId: string;
  en: string;
  mm: string;
  savedAt: string;
}

export interface UserProgress {
  nickname: string;
  currentLevel: CEFRLevel;
  completedLessons: string[];
  lessonScores: Record<string, number>; // lessonId -> best accuracy %
  xp: number;
  streakCount: number;
  lastActiveDate: string | null; // YYYY-MM-DD
  mmAssistEnabled: boolean;
  savedNotes: SavedNote[];
  srsQueue: SrsItem[];
  recommendedLevel: CEFRLevel | null;
  vocabStartLevel: CEFRLevel;
  vocabDayCount: number;
  completedVocabIds: string[];
  currentVocabDay: number;
  completedVocabDays: number[];
  lastVocabDate: string | null;
  dailyTasks: {
    date: string | null;
    vocabDone: boolean;
    lessonDone: boolean;
    reviewDone: boolean;
  };
  placementResult: {
    level: CEFRLevel;
    skillScores: Record<string, number>;
    speakingSkipped?: boolean;
    takenAt: string;
  } | null;
  unlockedLevels: CEFRLevel[];
  placedOutLevels: CEFRLevel[];
}

export type StreakStatus = "active" | "at_risk" | "ended";
