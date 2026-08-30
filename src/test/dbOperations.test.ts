import { describe, it, expect, beforeEach } from 'vitest';
import { db, ensureSettings } from '@/db/db';
import type { Mission, ParkedIdea, DecisionLog, LearningItem } from '@/types';

describe('Dexie Database CRUD and Constraint Operations', () => {
  beforeEach(async () => {
    await db.missions.clear();
    await db.ideas.clear();
    await db.decisions.clear();
    await db.referenceSessions.clear();
    await db.learningItems.clear();
  });

  it('initializes default singleton settings if missing', async () => {
    const settings = await ensureSettings();
    expect(settings).toBeDefined();
    expect(settings.maxDailyMissions).toBe(3);
    expect(settings.referenceLimit).toBe(5);
  });

  it('stores and retrieves daily missions in order', async () => {
    const today = '2026-08-29';
    const mission1: Mission = {
      id: 'm_1',
      dateStr: today,
      title: 'Mission 1',
      desiredOutcome: 'Done',
      nextPhysicalAction: 'Action 1',
      estimatedMinutes: 25,
      status: 'not_started',
      order: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const mission2: Mission = {
      id: 'm_2',
      dateStr: today,
      title: 'Mission 2',
      desiredOutcome: 'Done',
      nextPhysicalAction: 'Action 2',
      estimatedMinutes: 45,
      status: 'not_started',
      order: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await db.missions.bulkPut([mission1, mission2]);
    const stored = await db.missions.where('dateStr').equals(today).sortBy('order');
    expect(stored).toHaveLength(2);
    expect(stored[0].title).toBe('Mission 1');
    expect(stored[1].title).toBe('Mission 2');
  });

  it('stores parked ideas and updates status during review', async () => {
    const idea: ParkedIdea = {
      id: 'idea_1',
      title: 'Auto-bundler CLI',
      sourceContext: 'Work mode distraction',
      status: 'parked',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await db.ideas.put(idea);
    let retrieved = await db.ideas.get('idea_1');
    expect(retrieved?.status).toBe('parked');

    await db.ideas.update('idea_1', { status: 'accepted' });
    retrieved = await db.ideas.get('idea_1');
    expect(retrieved?.status).toBe('accepted');
  });

  it('stores decisions with 24h lock mechanism', async () => {
    const now = new Date();
    const lockedUntil = new Date(now.getTime() + 24 * 3600000).toISOString();

    const decision: DecisionLog = {
      id: 'dec_1',
      question: 'Should I use Tailwind v3 or CSS modules?',
      initialBelief: 'Tailwind v3',
      reasoning: 'Fast, utility-first, theme tokens',
      uncertainties: 'Bundle size',
      finalDecision: 'Use Tailwind with custom dark theme tokens',
      isLocked: true,
      lockedUntil,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    await db.decisions.put(decision);
    const retrieved = await db.decisions.get('dec_1');
    expect(retrieved?.isLocked).toBe(true);
    expect(new Date(retrieved!.lockedUntil!).getTime()).toBeGreaterThan(Date.now());
  });

  it('handles learning item proof state progression', async () => {
    const item: LearningItem = {
      id: 'learn_1',
      topic: 'IndexedDB Transactions',
      resourceTitle: 'MDN Web Docs',
      currentLesson: 'Transactions & Error Handling',
      nextAction: 'Read transaction safety guide',
      expectedOutput: 'Write a transactional bulkPut test',
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await db.learningItems.put(item);
    expect((await db.learningItems.get('learn_1'))?.status).toBe('active');

    // Flipped to recall pending
    await db.learningItems.update('learn_1', { status: 'recall_pending' });
    expect((await db.learningItems.get('learn_1'))?.status).toBe('recall_pending');

    // Flipped to completed with proofs
    await db.learningItems.update('learn_1', {
      status: 'completed',
      recallNotes: 'Transactions rollback automatically on uncaught error',
      buildProof: 'db.transaction("rw", [db.missions], ...)',
    });
    const completed = await db.learningItems.get('learn_1');
    expect(completed?.status).toBe('completed');
    expect(completed?.recallNotes).toBeDefined();
  });
});
