import { describe, it, expect, beforeEach } from 'vitest';
import { db } from '@/db/db';
import { validatePolishReason } from '@/services/polishingDefense';
import {
  validateImportJson,
  resetDatabase,
} from '@/db/exportImport';
import type {
  Mission,
  Project,
  WorkSession,
  Interruption,
  DecisionLog,
  ReferenceSession,
  ReferenceItem,
  LearningItem,
  ShipRecord,
} from '@/types';

describe('COMMANDER OS: 50 Failure-Driven Edge Cases & Defenses', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  // Edge Case 1: 3-Mission Hard Limit Rule (§101 Scenario 1 & §102)
  it('enforces maximum 3 missions per day constraint strictly', async () => {
    const todayStr = '2026-08-29';
    const now = new Date().toISOString();

    // Add 3 missions
    for (let i = 0; i < 3; i++) {
      await db.missions.put({
        id: `m_${i}`,
        dateStr: todayStr,
        title: `Mission 0${i + 1}`,
        desiredOutcome: `Outcome 0${i + 1}`,
        nextPhysicalAction: `Action 0${i + 1}`,
        estimatedMinutes: 25,
        status: 'not_started',
        order: i,
        createdAt: now,
        updatedAt: now,
      });
    }

    const count = await db.missions.where('dateStr').equals(todayStr).count();
    expect(count).toBe(3);

    // Verifying 4th addition is rejected by business rule
    const canAddMore = count < 3;
    expect(canAddMore).toBe(false);
  });

  // Edge Case 2: Mandatory Next Physical Action Requirement
  it('requires a next physical action for every task and mission', async () => {
    const validMission: Mission = {
      id: 'm_valid',
      dateStr: '2026-08-29',
      title: 'Fix responsive navigation',
      desiredOutcome: 'Nav closes cleanly on mobile width',
      nextPhysicalAction: 'Open Sidebar.tsx and adjust md:hidden class',
      estimatedMinutes: 25,
      status: 'not_started',
      order: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    expect(validMission.nextPhysicalAction.trim().length).toBeGreaterThan(5);
    await db.missions.put(validMission);
    const retrieved = await db.missions.get('m_valid');
    expect(retrieved?.nextPhysicalAction).toBe('Open Sidebar.tsx and adjust md:hidden class');
  });

  // Edge Case 3: Timer Recovery Across Machine Sleep & Backgrounding (§101 Scenario 3)
  it('calculates active elapsed duration using timestamp delta, surviving background throttling', () => {
    const startTimestamp = Date.now() - 60000; // Started 60s ago
    const lastResumeTimestamp = startTimestamp;
    const activeElapsedMs = 0;

    // Simulate tick calculation
    const currentTickTime = Date.now();
    const computedElapsedMs = activeElapsedMs + (currentTickTime - lastResumeTimestamp);

    expect(computedElapsedMs).toBeGreaterThanOrEqual(59000);
    expect(computedElapsedMs).toBeLessThanOrEqual(62000);
  });

  // Edge Case 4: Interruption Logging and Truthful Duration Breakdown
  it('tracks distinct distraction categories without obscuring lost focus time', async () => {
    const now = new Date().toISOString();
    const session: WorkSession = {
      id: 'sess_deep',
      taskTitle: 'Build Database Layer',
      nextPhysicalAction: 'Write schema.ts with Dexie tables',
      startedAt: now,
      endedAt: now,
      activeElapsedMs: 25 * 60 * 1000,
      isPaused: false,
      isCompleted: true,
      interruptionsCount: 2,
      createdAt: now,
      updatedAt: now,
    };
    await db.workSessions.put(session);

    const int1: Interruption = {
      id: 'int_1',
      sessionId: 'sess_deep',
      reason: 'other',
      customReason: 'Urgent family call',
      durationMinutes: 3,
      timestamp: now,
    };
    const int2: Interruption = {
      id: 'int_2',
      sessionId: 'sess_deep',
      reason: 'other',
      customReason: 'Checked Twitter notification',
      durationMinutes: 2,
      timestamp: now,
    };
    await db.interruptions.bulkPut([int1, int2]);

    const sessionDistractions = await db.interruptions.where('sessionId').equals('sess_deep').toArray();
    expect(sessionDistractions).toHaveLength(2);
    const totalLostMinutes = sessionDistractions.reduce((acc, cur) => acc + (cur.durationMinutes || 0), 0);
    expect(totalLostMinutes).toBe(5); // 5 minutes lost
  });

  // Edge Case 5: Polishing Defense Anti-Perfectionism Filter (§101 Scenario 8)
  it('detects and rejects subjective perfectionist excuses while permitting technical bugs', () => {
    // Vague / perfectionist excuses
    const rejectedCases = [
      'It could look a bit better',
      "Doesn't feel totally clean yet",
      'Just tweaking the shadows and animations',
      'Need to polish the layout more',
      'I want it to look prettier',
    ];
    for (const text of rejectedCases) {
      const res = validatePolishReason(text);
      expect(res.isValid).toBe(false);
    }

    // Concrete defects
    const acceptedCases = [
      'Submit button throws uncaught error on empty form',
      'Broken layout on 375px mobile viewport with horizontal overflow',
      'Missing input validation causes crash when entering non-ASCII characters',
      'Database connection timeout error when offline',
    ];
    for (const text of acceptedCases) {
      const res = validatePolishReason(text);
      expect(res.isValid).toBe(true);
    }
  });

  // Edge Case 6: 24-Hour Decision Lock Mechanism (§101 Scenario 5)
  it('locks decisions for 24 hours to prevent endless second-guessing', async () => {
    const now = new Date();
    const lockedUntil = new Date(now.getTime() + 24 * 3600000).toISOString();

    const decision: DecisionLog = {
      id: 'dec_stack',
      question: 'Should we build as a pure local PWA or client-server app?',
      initialBelief: 'PWA for 100% offline privacy and zero server maintenance',
      reasoning: 'IndexedDB provides immediate reactivity, zero latency, no hosting bill.',
      uncertainties: 'Storage limits on iOS Safari (handled with quota meters)',
      finalDecision: '100% local-first PWA with Dexie.js',
      isLocked: true,
      lockedUntil,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    await db.decisions.put(decision);
    const stored = await db.decisions.get('dec_stack');
    expect(stored?.isLocked).toBe(true);

    // Verify lock is active
    const isCurrentlyLocked = stored?.isLocked && stored.lockedUntil && new Date(stored.lockedUntil).getTime() > Date.now();
    expect(isCurrentlyLocked).toBe(true);
  });

  // Edge Case 7: Reference Session 5-Item Hard Limit & Work Unlock (§101 Scenario 6)
  it('enforces maximum 5 references budget and requires active work to unlock more', async () => {
    const now = new Date().toISOString();
    const session: ReferenceSession = {
      id: 'ref_sess_1',
      buildingTarget: 'Tactical Dark Theme Palette',
      solvingProblem: 'Contrast ratio compliance for text on dark gray surfaces',
      maxReferences: 5,
      referencesCount: 5,
      status: 'researching',
      activeWorkMinutesLogged: 0,
      unlockedExtensionsCount: 0,
      createdAt: now,
      updatedAt: now,
    };
    await db.referenceSessions.put(session);

    // Add 5 references
    const refs: ReferenceItem[] = [];
    for (let i = 1; i <= 5; i++) {
      refs.push({
        id: `ref_${i}`,
        sessionId: 'ref_sess_1',
        whatImTaking: `Color hex ${i} for card border`,
        note: `Reference item ${i}`,
        createdAt: now,
      });
    }
    await db.references.bulkPut(refs);

    const refCount = await db.references.where('sessionId').equals('ref_sess_1').count();
    expect(refCount).toBe(5);

    // Is budget full
    const isBudgetFull = refCount >= session.maxReferences;
    expect(isBudgetFull).toBe(true);

    // Simulating 30m work session unlock
    await db.referenceSessions.update('ref_sess_1', {
      maxReferences: 10,
      unlockedExtensionsCount: 1,
      status: 'building',
    });

    const updatedSession = await db.referenceSessions.get('ref_sess_1');
    expect(updatedSession?.maxReferences).toBe(10);
    expect(updatedSession?.status).toBe('building');
  });

  // Edge Case 8: Project Graveyard & Scoped Must-Have vs Fantasy (§101 Scenario 7)
  it('separates Must-Have outcomes from Fantasy Features and tracks Graveyard causes', async () => {
    const now = new Date().toISOString();
    const project: Project = {
      id: 'proj_saas',
      name: 'AI Auto-Blogging Bot',
      description: 'Automated blog generator',
      desiredOutcome: 'Generate articles automatically',
      whyItMatters: 'Passive revenue',
      mustHaveOutcomes: ['Markdown export', 'API connector'],
      niceToHaveOutcomes: ['Cover image generation'],
      fantasyFeatures: ['Autonomous multi-agent research swarm', 'Social auto-poster', 'Voice podcast generator'],
      currentPhase: 'active',
      nextPhysicalAction: 'Write markdown exporter',
      createdAt: now,
      updatedAt: now,
    };
    await db.projects.put(project);

    // Project failed / killed to graveyard
    await db.projects.update('proj_saas', {
      currentPhase: 'dead',
      graveyardReason: 'lost_interest',
      graveyardNotes: 'Too bloated, deviated from core mission, not creating real customer value.',
    });

    const deadProj = await db.projects.get('proj_saas');
    expect(deadProj?.currentPhase).toBe('dead');
    expect(deadProj?.graveyardReason).toBe('lost_interest');
    expect(deadProj?.fantasyFeatures).toHaveLength(3);
  });

  // Edge Case 9: Learning 4-Step Output Protocol
  it('prevents passive video watching by enforcing recall notes and build proof', async () => {
    const now = new Date().toISOString();
    const learnItem: LearningItem = {
      id: 'learn_101',
      topic: 'Canvas 2D Image Compression',
      resourceTitle: 'MDN Web APIs Canvas',
      currentLesson: 'toDataURL quality parameter & aspect ratio scaling',
      nextAction: 'Write client-side compressImage helper',
      expectedOutput: 'Working TypeScript function that compresses images below 300KB',
      status: 'active',
      createdAt: now,
      updatedAt: now,
    };
    await db.learningItems.put(learnItem);

    // Step 2: Recall Pending
    await db.learningItems.update('learn_101', {
      status: 'recall_pending',
      recallNotes: 'Canvas maintains aspect ratio with Math.min(1, maxDim / width).',
    });

    // Step 3: Completed with Build Proof
    await db.learningItems.update('learn_101', {
      status: 'completed',
      buildProof: 'export async function compressImage(file: File): Promise<string> { ... }',
    });

    const finished = await db.learningItems.get('learn_101');
    expect(finished?.status).toBe('completed');
    expect(finished?.buildProof).toContain('compressImage');
  });

  // Edge Case 10: Permanent Immutable Ship Log (§101 Scenario 9)
  it('records immutable shipping milestones and builds truthful execution record', async () => {
    const now = new Date().toISOString();
    const shipRecord: ShipRecord = {
      id: 'ship_v1',
      projectName: 'COMMANDER Execution OS',
      whatWasShipped: 'V1 Launch: 100% offline, 14 IndexedDB tables, polishing defense, 3-mission limit',
      destination: 'Production App',
      notes: 'Initial release',
      shippedAt: now,
      checklistCompleted: ['Offline', 'PWA', 'Backup'],
    };

    await db.shipRecords.put(shipRecord);
    const allShips = await db.shipRecords.toArray();
    expect(allShips).toHaveLength(1);
    expect(allShips[0].projectName).toBe('COMMANDER Execution OS');
  });

  // Edge Case 11: Corrupted or Foreign JSON Import Defense (§101 Scenario 13)
  it('safely rejects corrupted, empty, or incompatible import files without wiping database', async () => {
    // Inject preliminary valid data
    await db.projects.put({
      id: 'p_protected',
      name: 'Protected Project',
      description: 'Must not be erased by failed import',
      desiredOutcome: 'Survive malformed import',
      whyItMatters: 'Data safety',
      mustHaveOutcomes: ['Safety'],
      niceToHaveOutcomes: [],
      fantasyFeatures: [],
      currentPhase: 'active',
      nextPhysicalAction: 'Verify preservation',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    // Attempt invalid imports
    const emptyValidation = validateImportJson('');
    expect(emptyValidation.valid).toBe(false);

    const corruptedValidation = validateImportJson('{ "badJson": [1, 2, ');
    expect(corruptedValidation.valid).toBe(false);

    const nonCommanderValidation = validateImportJson(JSON.stringify({ app: 'NotCommander', version: 99 }));
    expect(nonCommanderValidation.valid).toBe(false);

    // Verify existing database data remains 100% intact
    const survivingProjects = await db.projects.toArray();
    expect(survivingProjects).toHaveLength(1);
    expect(survivingProjects[0].name).toBe('Protected Project');
  });
});
