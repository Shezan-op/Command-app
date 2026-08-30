import { db } from './db';
import type {
  DailyPlan,
  Mission,
  Project,
  Task,
  WorkSession,
  Interruption,
  ParkedIdea,
  DecisionLog,
  ReferenceSession,
  ReferenceItem,
  ContentItem,
  ShipRecord,
  LearningItem,
} from '@/types';
import { broadcastSync } from './syncChannel';

export async function loadDemoData(): Promise<void> {
  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];

  const demoProject1: Project = {
    id: 'proj_portfolio_1',
    name: 'Personal Portfolio v3',
    description: 'High-impact personal portfolio showcasing frontend execution and case studies.',
    desiredOutcome: 'Hero section, projects showcase, and contact flow live on custom domain.',
    whyItMatters: 'Demonstrates real shipping ability and lands enterprise consulting contracts.',
    mustHaveOutcomes: [
      'Fast responsive hero section with zero layout shift',
      '3 complete case studies with live interactive previews',
      'Clean 1-click email/LinkedIn contact link',
      '100% offline & mobile responsive at 320px+',
    ],
    niceToHaveOutcomes: [
      'Subtle monospace micro-interactions',
      'Keyboard shortcut command drawer',
      'Dark/OLED mode toggle',
    ],
    fantasyFeatures: [
      '3D WebGL interactive particle canvas',
      'Automated client intake contract generator',
    ],
    currentPhase: 'active',
    nextPhysicalAction: 'Open hero.tsx and refine mobile padding on 360px viewport.',
    createdAt: new Date(Date.now() - 5 * 86400000).toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const demoProject2: Project = {
    id: 'proj_content_engine',
    name: 'Weekly Execution Newsletter',
    description: 'Practical breakdown of overcoming procrastination and building software.',
    desiredOutcome: 'Publish 1 issue every Sunday without second-guessing.',
    whyItMatters: 'Builds audience trust and enforces regular public output.',
    mustHaveOutcomes: [
      'Draft 1 high-signal 500-word tactical essay',
      'Format and proofread in markdown',
      'Send to subscriber list',
    ],
    niceToHaveOutcomes: ['Include 1 visual diagram'],
    fantasyFeatures: ['Custom subscriber portal with interactive exercises'],
    currentPhase: 'review',
    nextPhysicalAction: 'Proofread section 2 and export final HTML.',
    createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const demoTasks: Task[] = [
    {
      id: 'task_port_hero',
      projectId: demoProject1.id,
      title: 'Refine Portfolio Hero Mobile Layout',
      nextPhysicalAction: 'Open hero.tsx and adjust font size to clamp(1.75rem, 5vw, 3rem).',
      estimatedMinutes: 25,
      status: 'in_progress',
      priority: 1,
      order: 0,
      createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'task_port_case_study',
      projectId: demoProject1.id,
      title: 'Write Commander OS Case Study',
      nextPhysicalAction: 'Open case-study.md and summarize the offline IndexedDB architecture.',
      estimatedMinutes: 45,
      status: 'todo',
      priority: 2,
      order: 1,
      createdAt: new Date(Date.now() - 86400000).toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'task_news_draft',
      projectId: demoProject2.id,
      title: 'Finalize Newsletter Issue #12',
      nextPhysicalAction: 'Read through intro paragraph and cut first two fluff sentences.',
      estimatedMinutes: 30,
      status: 'todo',
      priority: 1,
      order: 0,
      createdAt: new Date(Date.now() - 86400000).toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  const demoMissions: Mission[] = [
    {
      id: 'mission_today_1',
      dateStr: todayStr,
      title: 'Finish portfolio hero layout',
      projectId: demoProject1.id,
      estimatedMinutes: 25,
      status: 'in_progress',
      desiredOutcome: 'Hero looks crisp on both 360px mobile and 1440px desktop.',
      nextPhysicalAction: 'Open hero.tsx and adjust container max-width and padding.',
      order: 0,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    },
    {
      id: 'mission_today_2',
      dateStr: todayStr,
      title: 'Ship Newsletter Issue #12',
      projectId: demoProject2.id,
      estimatedMinutes: 30,
      status: 'not_started',
      desiredOutcome: 'Newsletter published to Substack and LinkedIn.',
      nextPhysicalAction: 'Copy formatted markdown and schedule broadcast.',
      order: 1,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    },
    {
      id: 'mission_today_3',
      dateStr: todayStr,
      title: 'Complete IndexedDB Migration Lesson',
      estimatedMinutes: 35,
      status: 'not_started',
      desiredOutcome: 'Pass proof challenge by writing migration test script.',
      nextPhysicalAction: 'Open learning module and test schema upgrade transaction.',
      order: 2,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    },
  ];

  const demoDailyPlan: DailyPlan = {
    id: todayStr,
    dateStr: todayStr,
    minimums: {
      work: true,
      learning: false,
      body: true,
      mindfulness: true,
      personal: false,
    },
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };

  const demoSession: WorkSession = {
    id: 'session_demo_1',
    taskId: 'task_port_hero',
    projectId: demoProject1.id,
    taskTitle: 'Refine Portfolio Hero Mobile Layout',
    projectName: 'Personal Portfolio v3',
    nextPhysicalAction: 'Open hero.tsx and adjust font size to clamp(1.75rem, 5vw, 3rem).',
    targetDurationMinutes: 25,
    startedAt: new Date(Date.now() - 40 * 60000).toISOString(),
    endedAt: new Date(Date.now() - 10 * 60000).toISOString(),
    activeElapsedMs: 25 * 60 * 1000,
    isPaused: false,
    isCompleted: true,
    interruptionsCount: 1,
    distractionSummary: [{ category: 'instagram', minutes: 5 }],
    createdAt: new Date(Date.now() - 40 * 60000).toISOString(),
    updatedAt: new Date(Date.now() - 10 * 60000).toISOString(),
  };

  const demoInterruption: Interruption = {
    id: 'int_demo_1',
    sessionId: 'session_demo_1',
    timestamp: new Date(Date.now() - 25 * 60000).toISOString(),
    reason: 'instagram',
    durationMinutes: 5,
    taskId: 'task_port_hero',
    projectId: demoProject1.id,
  };

  const demoIdeas: ParkedIdea[] = [
    {
      id: 'idea_demo_1',
      title: 'Automated screenshot diff checker for PWAs',
      sourceContext: 'Thought during portfolio mobile testing',
      note: 'Could compare 320px vs 375px renders offline using canvas.',
      status: 'parked',
      createdAt: new Date(Date.now() - 86400000).toISOString(),
      updatedAt: new Date(Date.now() - 86400000).toISOString(),
    },
    {
      id: 'idea_demo_2',
      title: 'Audio cues on session completion',
      sourceContext: 'Work mode enhancement idea',
      status: 'accepted',
      createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  const demoDecision: DecisionLog = {
    id: 'dec_demo_1',
    question: 'Should I use client-side IndexedDB or an external Postgres API?',
    initialBelief: 'IndexedDB is better for personal offline-first execution.',
    reasoning: 'Zero network dependency, instant response time, no login friction, 100% privacy.',
    uncertainties: 'Storage quota limits for image references.',
    aiAgreement: 'yes',
    finalDecision: 'Use IndexedDB with Dexie and client-side canvas image compression to keep database under 50MB.',
    isLocked: true,
    lockedUntil: new Date(Date.now() + 18 * 3600000).toISOString(),
    projectId: demoProject1.id,
    createdAt: new Date(Date.now() - 6 * 3600000).toISOString(),
    updatedAt: new Date(Date.now() - 6 * 3600000).toISOString(),
  };

  const demoRefSession: ReferenceSession = {
    id: 'ref_demo_1',
    buildingTarget: 'Portfolio Hero Section',
    solvingProblem: 'Clean high-contrast typography hierarchy and minimal navigation',
    maxReferences: 5,
    referencesCount: 2,
    status: 'building',
    activeWorkMinutesLogged: 35,
    unlockedExtensionsCount: 0,
    projectId: demoProject1.id,
    createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const demoRefItems: ReferenceItem[] = [
    {
      id: 'ref_item_1',
      sessionId: demoRefSession.id,
      sourceUrl: 'https://linear.app',
      note: 'Dark high-contrast border rhythm and muted metadata font sizes.',
      whatImTaking: 'Border contrast and typographic hierarchy for action buttons.',
      createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
    },
    {
      id: 'ref_item_2',
      sessionId: demoRefSession.id,
      sourceUrl: 'https://craft.me',
      note: 'Document-like focused execution card layout.',
      whatImTaking: 'Card spacing and single-action emphasis.',
      createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
    },
  ];

  const demoLearning: LearningItem = {
    id: 'learn_demo_1',
    topic: 'TypeScript Advanced Generics',
    resourceTitle: 'Matt Pocock TypeScript Pro Masterclass',
    resourceUrl: 'https://totaltypescript.com',
    currentLesson: 'Lesson 4: Conditional Types & Infer keyword',
    nextAction: 'Watch 12-minute breakdown on infer helper patterns.',
    expectedOutput: 'Write a helper type ReturnTypeOfPromise<T> that unwraps nested Promise values.',
    status: 'active',
    createdAt: new Date(Date.now() - 4 * 86400000).toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const demoShipRecord: ShipRecord = {
    id: 'ship_demo_1',
    projectId: demoProject2.id,
    projectName: 'Weekly Execution Newsletter',
    whatWasShipped: 'Issue #11: The Anti-Doomscroll Execution Framework',
    destination: 'Substack & Twitter/X Thread',
    notes: 'Published on time with zero second-guessing.',
    shippedAt: new Date(Date.now() - 7 * 86400000).toISOString(),
    checklistCompleted: [
      'Core function works',
      'Required content exists',
      'Major bugs fixed',
      'Mobile checked',
      'Desktop checked',
      'Final asset exported',
      'Delivery location ready',
      'Publish/delivery action identified',
    ],
  };

  const demoContent: ContentItem = {
    id: 'content_demo_1',
    title: 'How I Stopped Collecting 500 Figma Bookmarks and Actually Built My App',
    format: 'thread',
    status: 'ready',
    targetPlatform: 'Twitter / X',
    readyDate: todayStr,
    notes: '5-tweet breakdown with Commander OS reference limiter screenshot.',
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    updatedAt: new Date().toISOString(),
  };

  await db.transaction(
    'rw',
    [
      db.dailyPlans,
      db.missions,
      db.projects,
      db.tasks,
      db.workSessions,
      db.interruptions,
      db.ideas,
      db.decisions,
      db.referenceSessions,
      db.references,
      db.contentItems,
      db.shipRecords,
      db.learningItems,
    ],
    async () => {
      await db.projects.bulkPut([demoProject1, demoProject2]);
      await db.tasks.bulkPut(demoTasks);
      await db.missions.bulkPut(demoMissions);
      await db.dailyPlans.put(demoDailyPlan);
      await db.workSessions.put(demoSession);
      await db.interruptions.put(demoInterruption);
      await db.ideas.bulkPut(demoIdeas);
      await db.decisions.put(demoDecision);
      await db.referenceSessions.put(demoRefSession);
      await db.references.bulkPut(demoRefItems);
      await db.contentItems.put(demoContent);
      await db.shipRecords.put(demoShipRecord);
      await db.learningItems.put(demoLearning);
    }
  );

  broadcastSync('DB_MUTATION', 'ALL');
}
