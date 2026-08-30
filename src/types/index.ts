// ==========================================
// COMMANDER EXECUTION OS - TYPE DEFINITIONS
// ==========================================

export type ScreenId = 
  | 'today'
  | 'now'
  | 'work'
  | 'park'
  | 'think'
  | 'projects'
  | 'project-detail'
  | 'ship'
  | 'learning'
  | 'references'
  | 'history'
  | 'settings';

export type MissionStatus = 'not_started' | 'in_progress' | 'done' | 'blocked' | 'parked';

export type DailyMinimumKey = 'work' | 'learning' | 'body' | 'mindfulness' | 'personal';

export interface Mission {
  id: string;
  dateStr: string; // YYYY-MM-DD
  title: string;
  projectId?: string;
  estimatedMinutes: number;
  status: MissionStatus;
  desiredOutcome: string;
  nextPhysicalAction: string;
  deadline?: string;
  order: number; // 0, 1, 2 (strictly max 3 per day)
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface DailyPlan {
  id: string; // YYYY-MM-DD
  dateStr: string;
  minimums: {
    work: boolean;
    learning: boolean;
    body: boolean;
    mindfulness: boolean;
    personal: boolean;
  };
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type ProjectPhase = 'idea' | 'planned' | 'active' | 'review' | 'ready_to_ship' | 'shipped' | 'paused' | 'dead';

export type GraveyardReason = 
  | 'not_valuable'
  | 'too_complex'
  | 'lost_interest'
  | 'wrong_timing'
  | 'vision_changed'
  | 'duplicate'
  | 'scope_exploded'
  | 'avoiding_difficult_work'
  | 'other';

export interface Project {
  id: string;
  name: string;
  description: string;
  desiredOutcome: string;
  whyItMatters: string;
  mustHaveOutcomes: string[];
  niceToHaveOutcomes: string[];
  fantasyFeatures: string[];
  currentPhase: ProjectPhase;
  nextPhysicalAction: string;
  graveyardReason?: GraveyardReason;
  graveyardNote?: string;
  graveyardNotes?: string;
  killDate?: string;
  isArchived?: boolean;
  createdAt: string;
  updatedAt: string;
  shippedAt?: string;
}

export type TaskStatus = 'todo' | 'in_progress' | 'done' | 'blocked' | 'parked';

export interface Task {
  id: string;
  projectId?: string;
  title: string;
  nextPhysicalAction: string;
  estimatedMinutes: number;
  status: TaskStatus;
  priority: number; // 1 = highest
  deadline?: string;
  blockedReason?: string;
  blockedByTaskId?: string;
  order: number;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export type DistractionCategory = 
  | 'genuine_break'
  | 'needed_info'
  | 'needed_asset'
  | 'whatsapp'
  | 'instagram'
  | 'youtube'
  | 'ai'
  | 'random_research'
  | 'new_idea'
  | 'other';

export interface Interruption {
  id: string;
  sessionId: string;
  timestamp: string;
  reason: DistractionCategory;
  customReason?: string;
  durationMinutes?: number;
  taskId?: string;
  projectId?: string;
}

export interface WorkSession {
  id: string;
  taskId?: string;
  missionId?: string;
  projectId?: string;
  taskTitle: string;
  projectName?: string;
  nextPhysicalAction: string;
  targetDurationMinutes?: number; // 0 or undefined for open-ended
  startedAt: string; // ISO string
  endedAt?: string; // ISO string
  activeElapsedMs: number; // calculated active ms excluding pauses
  isPaused: boolean;
  pausedAt?: string; // ISO string when pause began
  isCompleted: boolean;
  interruptionsCount: number;
  distractionSummary?: {
    category: DistractionCategory;
    minutes: number;
  }[];
  createdAt: string;
  updatedAt: string;
}

export type IdeaStatus = 'parked' | 'accepted' | 'rejected' | 'converted';

export interface ParkedIdea {
  id: string;
  title: string;
  sourceContext?: string;
  note?: string;
  tags?: string[];
  status: IdeaStatus;
  reviewDate?: string;
  convertedProjectId?: string;
  createdAt: string;
  updatedAt: string;
}

export type DecisionAgreement = 'yes' | 'no' | 'partially';

export interface DecisionLog {
  id: string;
  question: string;
  initialBelief: string;
  reasoning: string;
  uncertainties: string;
  aiPromptGenerated?: string;
  aiResponse?: string;
  aiAgreement?: DecisionAgreement;
  finalDecision: string;
  isLocked: boolean;
  lockedUntil?: string; // ISO string 24h
  overrideReason?: string;
  projectId?: string;
  createdAt: string;
  updatedAt: string;
}

export type ReferenceSessionStatus = 'researching' | 'building' | 'complete' | 'archived';

export interface ReferenceItem {
  id: string;
  sessionId: string;
  imageUrl?: string; // compressed base64 or blob URL
  sourceUrl?: string;
  note: string;
  whatImTaking: string; // MANDATORY: What exactly am I taking from this?
  createdAt: string;
}

export interface ReferenceSession {
  id: string;
  buildingTarget: string; // What are you building?
  solvingProblem: string; // What are you trying to solve?
  maxReferences: number; // default 5
  referencesCount: number;
  status: ReferenceSessionStatus;
  activeWorkMinutesLogged: number; // unlock requirement
  unlockedExtensionsCount: number;
  projectId?: string;
  createdAt: string;
  updatedAt: string;
}

export type ContentStatus = 
  | 'idea' 
  | 'draft' 
  | 'assets_ready' 
  | 'editing' 
  | 'ready' 
  | 'scheduled' 
  | 'published' 
  | 'repurposed';

export interface ContentItem {
  id: string;
  title: string;
  format: 'post' | 'video' | 'article' | 'thread' | 'carousel' | 'other';
  status: ContentStatus;
  targetPlatform?: string;
  readyDate?: string;
  scheduledDate?: string;
  delayReason?: string;
  publishedDate?: string;
  publishedUrl?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ShipRecord {
  id: string;
  projectId?: string;
  projectName: string;
  whatWasShipped: string;
  destination: string;
  notes?: string;
  shippedAt: string; // ISO string
  checklistCompleted: string[];
}

export type LearningStatus = 'active' | 'recall_pending' | 'build_pending' | 'completed' | 'parked';

export interface LearningItem {
  id: string;
  topic: string;
  resourceTitle: string;
  resourceUrl?: string;
  currentLesson: string;
  nextAction: string;
  expectedOutput: string;
  status: LearningStatus;
  recallNotes?: string;
  buildProof?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LearningSession {
  id: string;
  learningItemId: string;
  startedAt: string;
  endedAt?: string;
  durationMinutes: number;
  lessonWatched: string;
  watchedMarkedAt?: string;
  proofSubmittedAt?: string;
}

export interface UserSettings {
  id: string; // singleton 'commander_settings'
  commanderName: string;
  workHoursStart: string; // e.g. "09:00"
  workHoursEnd: string; // e.g. "18:00"
  defaultSessionDuration: number; // in minutes (0 for open-ended, or 25, 45, etc.)
  maxDailyMissions: number; // default 3
  referenceLimit: number; // default 5
  referenceUnlockWorkMinutes: number; // default 30
  accentColor: string; // e.g. '#F59E0B'
  themeMode: 'dark' | 'oled' | 'slate';
  weekStartsOnMonday: boolean;
  dailyMinimumLabels: {
    work: string;
    learning: string;
    body: string;
    mindfulness: string;
    personal: string;
  };
  keyboardShortcutsEnabled: boolean;
  hasCompletedOnboarding: boolean;
  createdAt: string;
  updatedAt: string;
}
