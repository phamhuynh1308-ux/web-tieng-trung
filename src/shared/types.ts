import type { GameMetaState } from "./gameMeta";

export type ToneNumber = 1 | 2 | 3 | 4 | 5;

export interface SyllableInfo {
  hanzi: string;
  pinyin: string;
  tone: ToneNumber;
  ipa: string;
  vnTip: string;
  commonMistake?: string;
  sandhiNote?: string;
}

export interface PronunciationSentence {
  id: string;
  hsk: 1 | 2 | 3;
  topic: string;
  hanzi: string;
  pinyin: string;
  vietnamese: string;
  difficulty: "Dễ" | "Trung bình" | "Khó";
  focusTip: string;
  syllables: SyllableInfo[];
}

export interface SyllableScore {
  hanzi: string;
  pinyin: string;
  tone: ToneNumber;
  score: number;
  status: "perfect" | "close" | "needs_work";
  pitchMatch: number;
  feedback: string;
  vnTip: string;
  ipa: string;
}

export interface PronunciationResult {
  overallScore: number;
  toneScore: number;
  articulationScore: number;
  fluencyScore: number;
  intonationScore: number;
  transcript: string;
  syllables: SyllableScore[];
  pitchPoints: number[];
  targetPitchPoints: number[];
  coachAdvice: string;
  evaluatedBy: "live-mic" | "sample-demo" | "worker-api";
  /** true: không có nhận dạng lời nói, chỉ chấm đường thanh điệu (cao độ). */
  pitchOnly?: boolean;
}

export interface VocabCard {
  id: string;
  hsk: 1 | 2 | 3 | 4;
  topic: string;
  hanzi: string;
  pinyin: string;
  tones: ToneNumber[];
  hanViet: string;
  vietnamese: string;
  radical: string;
  radicalMeaning: string;
  strokeCount: number;
  mnemonic: string;
  exampleHanzi: string;
  examplePinyin: string;
  exampleVi: string;
}

export interface TonePairDrill {
  id: string;
  wordA: {
    hanzi: string;
    pinyin: string;
    tones: ToneNumber[];
    meaning: string;
  };
  wordB: {
    hanzi: string;
    pinyin: string;
    tones: ToneNumber[];
    meaning: string;
  };
  contrastTip: string;
}

export interface LessonQuizItem {
  id: string;
  type: "meaning" | "pinyin" | "tone" | "sentence";
  prompt: string;
  hanzi?: string;
  pinyin?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LessonUnit {
  id: string;
  hsk: 1 | 2 | 3;
  order: number;
  title: string;
  subtitle: string;
  icon: string;
  xpReward: number;
  vocabIds: string[];
  grammarNote: {
    title: string;
    pattern: string;
    explanation: string;
    examples: { hanzi: string; pinyin: string; vi: string }[];
  };
  quiz: LessonQuizItem[];
}

export interface RoleplayScenario {
  id: string;
  title: string;
  subtitle: string;
  hsk: 1 | 2 | 3;
  icon: string;
  personaName: string;
  personaRole: string;
  openingLine: {
    hanzi: string;
    pinyin: string;
    vi: string;
  };
  suggestedReplies: {
    hanzi: string;
    pinyin: string;
    vi: string;
  }[];
  keyVocab: string[];
}

export interface RoleplayMessage {
  id: string;
  role: "ai" | "user";
  hanzi: string;
  pinyin?: string;
  vi?: string;
  coaching?: {
    score: number;
    naturalnessTip: string;
    correctedHanzi?: string;
    correctedPinyin?: string;
  };
  timestamp: number;
}

export type SRSRating = "again" | "hard" | "good" | "easy";

export interface SRSCardState {
  cardId: string;
  interval: number;
  easeFactor: number;
  repetitions: number;
  nextReview: number;
  lastRating?: SRSRating;
  /** FSRS: độ bền ghi nhớ (ngày), độ khó 1–10, lần ôn cuối (ms), số lần quên. */
  stability?: number;
  difficulty?: number;
  lastReview?: number;
  lapses?: number;
}

export interface WeakSpotItem {
  id: string;
  kind: "grammar" | "tone" | "exam" | "vocab" | "dictation";
  title: string;
  hanzi?: string;
  pinyin?: string;
  correctAnswer: string;
  note: string;
  tab: AppTab;
  wrongCount: number;
  updatedAt: string;
}

export interface ChengyuItem {
  id: string;
  hsk: 2 | 3;
  hanzi: string;
  pinyin: string;
  hanViet: string;
  literal: string;
  meaningVi: string;
  originStory: string;
  exampleHanzi: string;
  examplePinyin: string;
  exampleVi: string;
}

export interface SpeechSkillMetrics {
  tone: number; // 0-100
  pronunciation: number; // 0-100
  fluency: number; // 0-100
  intonation: number; // 0-100
  pace: number; // 0-100
  weakestSkillId?: string;
  completedSoundDrillIds?: string[];
  dailyTasksDoneDate?: string;
  dailyTasksDoneIds?: string[];
}

export interface SoundDrillItem {
  id: string;
  hanzi: string;
  pinyin: string;
  vietnamese: string;
  targetSounds: string[];
  ipa: string;
  mouthTip: string;
  contrastPair?: string;
}

export interface SoundSkillSet {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  icon: string;
  color: string;
  tongueGuide: {
    position: string;
    airflow: string;
    vietnameseTrap: string;
    mouthShape: "aspirated" | "retroflex" | "rounded_u" | "nasal_ng" | "tone_sandhi" | "erhua";
  };
  drills: SoundDrillItem[];
}

export interface FreeSpeechPrompt {
  id: string;
  hsk: 1 | 2 | 3;
  category: string;
  title: string;
  promptVi: string;
  targetSeconds: number;
  starterHints: { hanzi: string; pinyin: string; vi: string }[];
  sampleAnswer: { hanzi: string; pinyin: string; vi: string };
}

export interface FreeSpeechAnalysisResult {
  overallScore: number;
  metrics: {
    tone: number;
    pronunciation: number;
    fluency: number;
    intonation: number;
    pace: number;
  };
  transcript: string;
  durationSec: number;
  syllablesPerSec: number;
  paceLabel: "Hơi chậm" | "Tự nhiên chuẩn bản xứ" | "Hơi nhanh";
  cefrBand: "HSK 1 · Khởi đầu" | "HSK 2 · Giao tiếp" | "HSK 3 · Tự tin" | "HSK 3+ · Rất tự nhiên";
  detectedVocab: { hanzi: string; pinyin: string; hsk: 1 | 2 | 3 | 4; vi: string }[];
  nativeUpgrades: { original: string; upgraded: string; pinyin: string; reason: string }[];
  coachSummary: string;
  evaluatedBy: "live-mic" | "sample-demo";
}

export interface GrammarPointProgress {
  formulaRead?: boolean;
  examplesRead?: boolean;
  exercisesDone: number;
  gameWins: number;
  masteryPct: number; // 0-100
  updatedAt?: string;
}

export interface GameScoreRecord {
  highScore: number;
  totalScore: number;
  bestCombo: number;
  correctCount: number;
  wrongCount: number;
  plays: number;
  /** Số lần mở game từ màn chọn game (dùng để xếp game hay chơi lên đầu). */
  starts?: number;
  stars: 0 | 1 | 2 | 3;
  bestLevel?: number;
  bestWords?: number;
  lastPlayedAt?: string;
}

export interface UserProgress {
  xp: number;
  streak: number;
  lastStudyDate: string;
  /** Tổng XP đã tiêu (mua đóng băng...), tăng dần; dùng để gộp đồng bộ không hoàn tiền. */
  xpSpent?: number;
  /** Lượt đóng băng chuỗi còn lại (tối đa 2, nhận mỗi mốc 7 ngày). */
  streakFreezes?: number;
  /** Các ngày đã học (YYYY-MM-DD), giữ 60 ngày gần nhất. */
  studyDays?: string[];
  dailyMinutes: number;
  dailyGoalMinutes: number;
  completedLessonIds: string[];
  avgPronunciationScore: number;
  pronunciationHistory: { date: string; score: number; sentenceId: string }[];
  toneAccuracy: Record<ToneNumber, { correct: number; total: number }>;
  srs: Record<string, SRSCardState>;
  wrongWordIds?: string[];
  grammarProgress?: Record<string, GrammarPointProgress>;
  gameStats?: Record<string, GameScoreRecord>;
  /** Vượt Ải: sao theo cửa, khóa "<hsk>-<cửa>" → 1..3. Đồng bộ qua D1 cùng tiến độ. */
  campaignStars?: Record<string, number>;
  /** Hành Trình Trung Hoa: khóa "<hsk>-<thành phố>-<chặng>" → 1..3 sao. */
  journeyStars?: Record<string, number>;
  /** Từ đã lưu từ truyện đọc (tối đa 300). */
  savedWords?: SavedWord[];
  weakSpots?: WeakSpotItem[];
  placedLevel?: 0 | 1 | 2 | 3;
  activeHskLevel?: 0 | 1 | 2 | 3 | 4;
  /** Lộ trình theo Chặng/Bài: id bài (p1-3) và boss chặng (boss-p1-s1) đã hoàn thành. */
  pathDoneIds?: string[];
  /** Cấp HSK đang xem trên bản đồ lộ trình. */
  pathLevel?: 1 | 2 | 3 | 4;
  /** Thiết lập mục tiêu lần đầu (ISO). Có giá trị thì không hỏi lại. */
  onboardedAt?: string;
  /** Cấp HSK muốn đạt (1–4). */
  goalHsk?: 1 | 2 | 3 | 4;
  /** Cấp HSK bắt đầu khi thiết lập mục tiêu (để tính số bài còn lại). */
  startHsk?: 1 | 2 | 3 | 4;
  completedSentenceIds?: string[];
  completedDialogueIds?: string[];
  completedStoryIds?: string[];
  speechProfile?: SpeechSkillMetrics;
  gameMeta?: GameMetaState;
}

export type GrammarCategory =
  | "Cấu trúc cơ bản"
  | "Trợ từ"
  | "Lượng từ & Phó từ"
  | "Câu so sánh & Đặc biệt"
  | "Câu phức & Liên từ";

export interface GrammarExample {
  hanzi: string;
  pinyin: string;
  vi: string;
  highlight?: string;
}

export interface GrammarExercise {
  id: string;
  type: "reorder" | "fill";
  prompt: string;
  // For "reorder": scrambled Chinese word tokens to arrange into the correct sentence
  tokens?: string[];
  correctOrder?: string[];
  // For "fill": sentence with "___" and options
  sentenceWithBlank?: string;
  options?: string[];
  correctOption?: string;
  answerPinyin: string;
  answerVi: string;
  explanation: string;
}

export interface GrammarPoint {
  id: string;
  hsk: 1 | 2 | 3 | 4;
  category: GrammarCategory;
  title: string;
  pattern: string;
  summary: string;
  vnTrap: {
    wrong: string;
    right: string;
    reason: string;
  };
  examples: GrammarExample[];
  exercises: GrammarExercise[];
}

export interface ReadingToken {
  hanzi: string;
  pinyin?: string;
  hanViet?: string;
  vi?: string;
  isPunctuation?: boolean;
}

export interface ReadingSentence {
  tokens: ReadingToken[];
  fullHanzi: string;
  fullPinyin: string;
  fullVi: string;
}

export interface ReadingQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ReadingPassage {
  id: string;
  hsk: 1 | 2 | 3 | 4;
  title: string;
  titleHanzi: string;
  topic: string;
  readMinutes: number;
  sentences: ReadingSentence[];
  questions: ReadingQuestion[];
}

export interface HSKMockQuestion {
  id: string;
  skill: "listening" | "reading" | "grammar";
  hsk: 1 | 2 | 3 | 4;
  prompt: string;
  audioText?: string;
  passageHanzi?: string;
  passagePinyin?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export type AIProviderMode = "edge" | "ollama" | "byok";

export interface AIConfig {
  mode: AIProviderMode;
  ollamaUrl: string;
  ollamaModel: string;
  byokBaseUrl: string;
  byokApiKey: string;
  byokModel: string;
}

export interface CloudSyncAccount {
  syncCode: string;
  displayName: string;
  pin: string;
  lastSyncedAt: string;
}

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  targetHsk: 1 | 2 | 3;
  dailyGoalMinutes: number;
  avatarColor: string;
  role?: "learner" | "admin";
  createdAt: string;
  lastLoginAt: string;
}

export type ActivityType =
  | "account_created"
  | "lesson_completed"
  | "pronunciation"
  | "tone_drill"
  | "grammar"
  | "reading_exam"
  | "hanzi_write"
  | "flashcard"
  | "roleplay";

export interface LearningActivity {
  id: string;
  activityType: ActivityType;
  stage: 0 | 1 | 2 | 3 | 4;
  title: string;
  score?: number | null;
  xpEarned: number;
  durationSec: number;
  createdAt: string;
}

export interface StageProgressItem {
  stage: 0 | 1 | 2 | 3 | 4;
  label: string;
  percent: number;
  detail: string;
  tab: AppTab;
}

export interface DailyStudyPoint {
  date: string; // YYYY-MM-DD
  label: string; // e.g. "13/12"
  xp: number;
  minutes: number;
  sessions: number;
}

export interface LeaderboardEntry {
  userId: string;
  displayName: string;
  avatarColor: string;
  targetHsk: 1 | 2 | 3;
  xp: number;
  streak: number;
  avgElsa: number;
  completedLessons: number;
  masteredVocab: number;
  isCurrentUser?: boolean;
}

export interface UserRoadmapAnalytics {
  stages: StageProgressItem[];
  recommendedStage: 0 | 1 | 2 | 3 | 4;
  dailyHistory: DailyStudyPoint[];
  recentActivities: LearningActivity[];
  leaderboard: LeaderboardEntry[];
  totalRegisteredUsers: number;
}

export type AppTab =
  | "path"
  | "dashboard"
  | "games"
  | "speak"
  | "tones"
  | "grammar"
  | "read"
  | "write"
  | "flashcards"
  | "roleplay";

/** Từ người học lưu khi đọc truyện, được ưu tiên trong thẻ ghi nhớ. */
export interface SavedWord {
  id: string;
  hanzi: string;
  pinyin: string;
  vi: string;
  hanViet?: string;
  hsk: 1 | 2 | 3 | 4;
  savedAt: number;
}
