import React, { useState, useEffect, useCallback } from 'react';
import {
  Compass,
  Play,
  ShieldAlert,
  Clock,
  Sparkles,
  Layers,
  CheckCircle2,
  ListFilter,
} from 'lucide-react';
import { db } from '@/db/db';
import { broadcastSync } from '@/db/syncChannel';
import { getSmartNextAction, type NextActionRecommendation } from '@/services/smartNextAction';
import { showToast } from '@/hooks/useToast';
import { playButtonClickSound } from '@/services/soundEffects';
import { Badge } from '@/components/common/Badge';
import { Modal } from '@/components/common/Modal';
import { EmptyState } from '@/components/common/EmptyState';
import type { ScreenId, Task, Mission } from '@/types';

interface WhatNowScreenProps {
  onNavigate: (screen: ScreenId) => void;
  onStartSession: (params: {
    taskTitle: string;
    nextPhysicalAction: string;
    targetDurationMinutes?: number;
    taskId?: string;
    missionId?: string;
    projectId?: string;
    projectName?: string;
  }) => void;
  onOpenQuickPark?: () => void;
}

export const WhatNowScreen: React.FC<WhatNowScreenProps> = ({
  onNavigate,
  onStartSession,
}) => {
  const [recommendation, setRecommendation] = useState<NextActionRecommendation | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [skippedIds, setSkippedIds] = useState<Set<string>>(new Set());

  // Modals
  const [isBlockedModalOpen, setIsBlockedModalOpen] = useState(false);
  const [blockerReason, setBlockerReason] = useState('');
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [allManualCandidates, setAllManualCandidates] = useState<{ tasks: Task[]; missions: Mission[] }>({
    tasks: [],
    missions: [],
  });

  const fetchNextMove = useCallback(async () => {
    setIsLoading(true);
    try {
      const next = await getSmartNextAction(skippedIds);
      setRecommendation(next);
    } finally {
      setIsLoading(false);
    }
  }, [skippedIds]);

  useEffect(() => {
    fetchNextMove();
  }, [fetchNextMove]);

  const handleStart = () => {
    if (!recommendation) return;

    playButtonClickSound();
    onStartSession({
      taskTitle: recommendation.title,
      nextPhysicalAction: recommendation.nextPhysicalAction,
      targetDurationMinutes: recommendation.estimatedMinutes || 25,
      taskId: recommendation.rawTask?.id,
      missionId: recommendation.rawMission?.id,
      projectId: recommendation.projectId,
      projectName: recommendation.projectName,
    });
    onNavigate('work');
  };

  const handleBlockCurrent = () => {
    setIsBlockedModalOpen(true);
  };

  const handleConfirmBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recommendation || !blockerReason.trim()) return;

    const now = new Date().toISOString();
    if (recommendation.rawTask) {
      await db.tasks.update(recommendation.rawTask.id, {
        status: 'blocked',
        updatedAt: now,
      });
    } else if (recommendation.rawMission) {
      await db.missions.update(recommendation.rawMission.id, {
        status: 'blocked',
        updatedAt: now,
      });
    }

    broadcastSync('DB_MUTATION', 'tasks');
    showToast('Task marked as blocked. Recalculating next move...', 'warning');
    setIsBlockedModalOpen(false);
    setBlockerReason('');
    fetchNextMove();
  };

  const handleSkipWrongTask = () => {
    if (!recommendation) return;
    playButtonClickSound();
    setSkippedIds((prev) => new Set(prev).add(recommendation.id));
    showToast('Skipping current candidate...', 'info');
    fetchNextMove();
  };

  const handleParkCurrent = async () => {
    if (!recommendation) return;

    const now = new Date().toISOString();
    if (recommendation.rawTask) {
      await db.tasks.update(recommendation.rawTask.id, {
        status: 'parked',
        updatedAt: now,
      });
    } else if (recommendation.rawMission) {
      await db.missions.update(recommendation.rawMission.id, {
        status: 'parked',
        updatedAt: now,
      });
    }

    broadcastSync('DB_MUTATION', 'tasks');
    showToast('Task parked to backlog.', 'info');
    fetchNextMove();
  };

  const handleOpenManualChooser = async () => {
    const tasks = await db.tasks
      .filter((t) => t.status !== 'done' && t.status !== 'blocked' && t.status !== 'parked')
      .toArray();

    const todayStr = new Date().toISOString().split('T')[0];
    const missions = await db.missions
      .where('dateStr')
      .equals(todayStr)
      .filter((m) => m.status !== 'done' && m.status !== 'blocked' && m.status !== 'parked')
      .toArray();

    setAllManualCandidates({ tasks, missions });
    setIsManualModalOpen(true);
  };

  const handlePickManualCandidate = (type: 'task' | 'mission', item: Task | Mission) => {
    onStartSession({
      taskTitle: item.title,
      nextPhysicalAction: item.nextPhysicalAction,
      targetDurationMinutes: item.estimatedMinutes || 25,
      taskId: type === 'task' ? item.id : undefined,
      missionId: type === 'mission' ? item.id : undefined,
      projectId: item.projectId,
      projectName: type === 'mission' ? "Today's Mission" : 'Custom Selection',
    });
    setIsManualModalOpen(false);
    onNavigate('work');
  };

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto py-16 text-center space-y-3 font-mono text-sm text-fg-muted">
        <div className="w-8 h-8 rounded-full border-2 border-accent border-t-transparent animate-spin mx-auto" />
        <p>Analyzing priorities and selecting single next physical action...</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in duration-150">
      {/* Title & Guidance */}
      <div className="text-center space-y-1.5 pt-2 sm:pt-4">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent/15 border border-accent/30 text-accent text-xs font-mono font-bold tracking-wider uppercase">
          <Compass size={14} />
          <span>Execution Clarity</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-fg-primary tracking-tight">
          What Should I Do Right Now?
        </h1>
        <p className="text-xs sm:text-sm text-fg-secondary max-w-md mx-auto">
          No endless lists. No decision fatigue. The system calculated your single highest-leverage next move.
        </p>
      </div>

      {/* Main Single Next Action Card */}
      {!recommendation ? (
        <EmptyState
          icon={CheckCircle2}
          title="All Priorities Clear!"
          description="You currently have no active missions or in-progress tasks queued. Create today's missions or set an active project milestone."
          actionLabel="Create Today's Mission"
          onAction={() => onNavigate('today')}
        />
      ) : (
        <div className="commander-card border-accent/50 bg-gradient-to-b from-bg-secondary to-bg-card p-6 sm:p-8 space-y-6 shadow-2xl relative overflow-hidden">
          {/* Priority pill & project */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-4">
            <div className="flex items-center gap-2">
              <Badge variant="accent" size="md">
                {recommendation.priorityLabel}
              </Badge>
              <span className="font-mono text-xs font-semibold text-fg-secondary">
                {recommendation.projectName}
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-xs font-mono text-fg-muted">
              <Clock size={13} />
              <span>{recommendation.estimatedMinutes} min estimated</span>
            </div>
          </div>

          {/* Core Action Display */}
          <div className="space-y-3">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-fg-muted block">
              YOUR NEXT PHYSICAL MOVE
            </span>

            <div className="p-4 sm:p-5 rounded-xl bg-bg-primary border border-border-strong space-y-2">
              <p className="text-lg sm:text-xl font-bold text-fg-primary font-mono leading-snug">
                {recommendation.nextPhysicalAction}
              </p>
              {recommendation.title !== recommendation.nextPhysicalAction && (
                <p className="text-xs text-fg-muted font-sans">
                  Task: {recommendation.title}
                </p>
              )}
            </div>

            <p className="text-xs text-fg-secondary font-mono italic">
              Why this task: {recommendation.reason}
            </p>
          </div>

          {/* Dominant Primary CTA */}
          <div className="pt-2">
            <button
              type="button"
              onClick={handleStart}
              className="w-full py-4 px-6 bg-accent hover:bg-accent-hover text-bg-primary font-black font-mono text-base tracking-wider uppercase rounded-xl transition-all duration-150 active:scale-[0.98] shadow-lg shadow-accent/20 flex items-center justify-center gap-2.5"
            >
              <Play size={20} className="fill-bg-primary" />
              <span>START THIS ACTION NOW</span>
            </button>
          </div>

          {/* Secondary Actions (Controlled Escapes) */}
          <div className="pt-4 border-t border-border-subtle/70 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <button
              type="button"
              onClick={handleBlockCurrent}
              className="p-2.5 rounded-lg bg-bg-tertiary/70 hover:bg-bg-hover text-fg-secondary hover:text-red-400 border border-border-subtle font-medium text-center transition-colors"
            >
              <ShieldAlert size={14} className="mx-auto mb-1 text-red-400" />
              <span>Blocked</span>
            </button>

            <button
              type="button"
              onClick={handleSkipWrongTask}
              className="p-2.5 rounded-lg bg-bg-tertiary/70 hover:bg-bg-hover text-fg-secondary hover:text-fg-primary border border-border-subtle font-medium text-center transition-colors"
            >
              <Layers size={14} className="mx-auto mb-1 text-fg-muted" />
              <span>Wrong Task</span>
            </button>

            <button
              type="button"
              onClick={handleParkCurrent}
              className="p-2.5 rounded-lg bg-bg-tertiary/70 hover:bg-bg-hover text-fg-secondary hover:text-amber-400 border border-border-subtle font-medium text-center transition-colors"
            >
              <Sparkles size={14} className="mx-auto mb-1 text-amber-400" />
              <span>Park to Later</span>
            </button>

            <button
              type="button"
              onClick={handleOpenManualChooser}
              className="p-2.5 rounded-lg bg-bg-tertiary/70 hover:bg-bg-hover text-fg-secondary hover:text-fg-primary border border-border-subtle font-medium text-center transition-colors"
            >
              <ListFilter size={14} className="mx-auto mb-1 text-fg-muted" />
              <span>Choose Manual</span>
            </button>
          </div>
        </div>
      )}

      {/* Blocked Reason Modal */}
      <Modal
        isOpen={isBlockedModalOpen}
        onClose={() => setIsBlockedModalOpen(false)}
        title="Mark Task as Blocked"
        subtitle="State the exact external blocker so this task is moved out of active queue."
        maxWidth="md"
        hasUnsavedChanges={Boolean(blockerReason.trim())}
      >
        <div className="space-y-4">
          <div>
            <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
              What is blocking this action? *
            </label>
            <textarea
              value={blockerReason}
              onChange={(e) => setBlockerReason(e.target.value)}
              placeholder="e.g. Waiting for client SVG logo asset export..."
              rows={3}
              className="commander-input resize-none font-medium"
              autoFocus
              required
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border-subtle">
            <button
              type="button"
              onClick={() => setIsBlockedModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmBlock}
              disabled={!blockerReason.trim()}
              className="btn-danger"
            >
              <span>Confirm Blocker</span>
            </button>
          </div>
        </div>
      </Modal>

      {/* Manual Task Selector Modal */}
      <Modal
        isOpen={isManualModalOpen}
        onClose={() => setIsManualModalOpen(false)}
        title="Manual Action Selector"
        subtitle="Caution: Picking manually often leads to decision fatigue. Choose quickly and start."
        maxWidth="lg"
      >
        <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
          {allManualCandidates.missions.length === 0 && allManualCandidates.tasks.length === 0 ? (
            <div className="p-6 text-center text-xs text-fg-muted">
              No actionable items found in backlog.
            </div>
          ) : (
            <div className="space-y-3">
              {allManualCandidates.missions.map((m) => (
                <div
                  key={m.id}
                  className="p-3.5 rounded-lg border border-border-subtle bg-bg-primary hover:border-accent/50 flex items-center justify-between gap-3 transition-colors"
                >
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-mono text-accent font-bold uppercase">
                      Today's Mission #{m.order + 1}
                    </span>
                    <h4 className="text-sm font-bold text-fg-primary">{m.title}</h4>
                    <p className="text-xs text-fg-secondary font-mono">
                      {m.nextPhysicalAction}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handlePickManualCandidate('mission', m)}
                    className="btn-primary !py-1.5 !px-3 !text-xs shrink-0"
                  >
                    <Play size={12} className="fill-bg-primary" />
                    <span>Select</span>
                  </button>
                </div>
              ))}

              {allManualCandidates.tasks.map((t) => (
                <div
                  key={t.id}
                  className="p-3.5 rounded-lg border border-border-subtle bg-bg-primary hover:border-accent/50 flex items-center justify-between gap-3 transition-colors"
                >
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-mono text-fg-muted font-bold uppercase">
                      Backlog Task
                    </span>
                    <h4 className="text-sm font-bold text-fg-primary">{t.title}</h4>
                    <p className="text-xs text-fg-secondary font-mono">
                      {t.nextPhysicalAction}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handlePickManualCandidate('task', t)}
                    className="btn-secondary !py-1.5 !px-3 !text-xs shrink-0"
                  >
                    <Play size={12} />
                    <span>Select</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};
