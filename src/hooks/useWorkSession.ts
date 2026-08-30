import { useState, useEffect, useCallback } from 'react';
import { db } from '@/db/db';
import { broadcastSync } from '@/db/syncChannel';
import type { WorkSession, DistractionCategory, Interruption } from '@/types';
import { playStartTone, playCompleteChime, playTacticalClick } from '@/services/soundEffects';
import { showToast } from './useToast';

export function useWorkSession() {
  const [activeSession, setActiveSession] = useState<WorkSession | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  // Load or sync active session from Dexie
  const refreshActiveSession = useCallback(async () => {
    try {
      const openSessions = await db.workSessions
        .filter((s) => !s.isCompleted)
        .reverse()
        .sortBy('startedAt');

      const current = openSessions[0] || null;
      setActiveSession(current);

      if (current) {
        let activeMs = current.activeElapsedMs || 0;
        if (!current.isPaused) {
          const now = Date.now();
          const startedOrResumedTime = new Date(current.updatedAt || current.startedAt).getTime();
          const delta = Math.max(0, now - startedOrResumedTime);
          activeMs += delta;
        }
        setElapsedSeconds(Math.floor(activeMs / 1000));
      } else {
        setElapsedSeconds(0);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshActiveSession();

    // Listen for tab focus / visibilitychange to recalculate timestamp accurately after device sleep
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refreshActiveSession();
      }
    };

    window.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleVisibilityChange);

    return () => {
      window.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleVisibilityChange);
    };
  }, [refreshActiveSession]);

  // Real-time tick based strictly on Date.now() offset from persisted state
  useEffect(() => {
    if (!activeSession || activeSession.isPaused || activeSession.isCompleted) {
      return;
    }

    const interval = setInterval(() => {
      const now = Date.now();
      const lastUpdate = new Date(activeSession.updatedAt || activeSession.startedAt).getTime();
      const currentSegmentMs = Math.max(0, now - lastUpdate);
      const totalMs = (activeSession.activeElapsedMs || 0) + currentSegmentMs;
      setElapsedSeconds(Math.floor(totalMs / 1000));
    }, 500);

    return () => clearInterval(interval);
  }, [activeSession]);

  // Start a new work session
  const startSession = async (params: {
    taskTitle: string;
    nextPhysicalAction: string;
    targetDurationMinutes?: number;
    taskId?: string;
    missionId?: string;
    projectId?: string;
    projectName?: string;
  }) => {
    const now = new Date().toISOString();

    // If an existing session is open, complete it gracefully first
    if (activeSession && !activeSession.isCompleted) {
      await pauseSession();
    }

    const newSession: WorkSession = {
      id: `session_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      taskId: params.taskId,
      missionId: params.missionId,
      projectId: params.projectId,
      taskTitle: params.taskTitle,
      projectName: params.projectName,
      nextPhysicalAction: params.nextPhysicalAction,
      targetDurationMinutes: params.targetDurationMinutes || 25,
      startedAt: now,
      activeElapsedMs: 0,
      isPaused: false,
      isCompleted: false,
      interruptionsCount: 0,
      createdAt: now,
      updatedAt: now,
    };

    await db.workSessions.put(newSession);
    setActiveSession(newSession);
    setElapsedSeconds(0);
    broadcastSync('DB_MUTATION', 'workSessions');
    playStartTone();
    showToast('Work Session Started. Focus on this single task.', 'info');
  };

  // Pause session
  const pauseSession = async () => {
    if (!activeSession || activeSession.isPaused) return;

    const now = Date.now();
    const lastUpdate = new Date(activeSession.updatedAt || activeSession.startedAt).getTime();
    const delta = Math.max(0, now - lastUpdate);
    const updatedMs = (activeSession.activeElapsedMs || 0) + delta;

    const updated: WorkSession = {
      ...activeSession,
      activeElapsedMs: updatedMs,
      isPaused: true,
      pausedAt: new Date(now).toISOString(),
      updatedAt: new Date(now).toISOString(),
    };

    await db.workSessions.put(updated);
    setActiveSession(updated);
    broadcastSync('DB_MUTATION', 'workSessions');
    playTacticalClick();
  };

  // Resume session
  const resumeSession = async () => {
    if (!activeSession || !activeSession.isPaused) return;

    const now = new Date().toISOString();
    const updated: WorkSession = {
      ...activeSession,
      isPaused: false,
      pausedAt: undefined,
      updatedAt: now,
    };

    await db.workSessions.put(updated);
    setActiveSession(updated);
    broadcastSync('DB_MUTATION', 'workSessions');
    playStartTone();
    showToast('Session resumed.', 'info');
  };

  // Complete session & optionally mark task/mission done
  const completeSession = async (markTaskDone = true) => {
    if (!activeSession) return;

    const now = Date.now();
    let finalElapsedMs = activeSession.activeElapsedMs || 0;
    if (!activeSession.isPaused) {
      const lastUpdate = new Date(activeSession.updatedAt || activeSession.startedAt).getTime();
      finalElapsedMs += Math.max(0, now - lastUpdate);
    }

    const updatedSession: WorkSession = {
      ...activeSession,
      activeElapsedMs: finalElapsedMs,
      isPaused: false,
      isCompleted: true,
      endedAt: new Date(now).toISOString(),
      updatedAt: new Date(now).toISOString(),
    };

    await db.transaction('rw', [db.workSessions, db.tasks, db.missions], async () => {
      await db.workSessions.put(updatedSession);

      if (markTaskDone) {
        if (activeSession.taskId) {
          const task = await db.tasks.get(activeSession.taskId);
          if (task) {
            await db.tasks.put({
              ...task,
              status: 'done',
              completedAt: new Date(now).toISOString(),
              updatedAt: new Date(now).toISOString(),
            });
          }
        }
        if (activeSession.missionId) {
          const mission = await db.missions.get(activeSession.missionId);
          if (mission) {
            await db.missions.put({
              ...mission,
              status: 'done',
              completedAt: new Date(now).toISOString(),
              updatedAt: new Date(now).toISOString(),
            });
          }
        }
      }
    });

    setActiveSession(null);
    setElapsedSeconds(0);
    broadcastSync('DB_MUTATION', 'workSessions');
    playCompleteChime();
    showToast('Session Complete. Task completed!', 'success');
  };

  // Log an interruption (distraction)
  const logInterruption = async (reason: DistractionCategory, customReason?: string, durationMinutes = 5) => {
    if (!activeSession) return;

    const now = new Date().toISOString();
    const interruption: Interruption = {
      id: `int_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      sessionId: activeSession.id,
      timestamp: now,
      reason,
      customReason,
      durationMinutes,
      taskId: activeSession.taskId,
      projectId: activeSession.projectId,
    };

    const currentDistractions = activeSession.distractionSummary || [];
    const existingCat = currentDistractions.find((d) => d.category === reason);
    let updatedDistractions = [...currentDistractions];

    if (existingCat) {
      existingCat.minutes += durationMinutes;
    } else {
      updatedDistractions.push({ category: reason, minutes: durationMinutes });
    }

    const updatedSession: WorkSession = {
      ...activeSession,
      interruptionsCount: (activeSession.interruptionsCount || 0) + 1,
      distractionSummary: updatedDistractions,
      updatedAt: now,
    };

    await db.transaction('rw', [db.interruptions, db.workSessions], async () => {
      await db.interruptions.put(interruption);
      await db.workSessions.put(updatedSession);
    });

    setActiveSession(updatedSession);
    broadcastSync('DB_MUTATION', 'interruptions');
    showToast(`Interruption logged (${reason.replace('_', ' ')}).`, 'warning');
  };

  return {
    activeSession,
    elapsedSeconds,
    isLoading,
    startSession,
    pauseSession,
    resumeSession,
    completeSession,
    logInterruption,
    refreshActiveSession,
  };
}
