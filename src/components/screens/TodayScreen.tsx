import React, { useState } from 'react';
import {
  Plus,
  Play,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  ArrowRight,
  Sparkles,
  Calendar as CalendarIcon,
  Flame,
  Clock,
  Trash2,
} from 'lucide-react';
import { db } from '@/db/db';
import { broadcastSync } from '@/db/syncChannel';
import { useTodayMissions, useDailyPlan, useProjects, useSettings } from '@/hooks/useDb';
import { showToast } from '@/hooks/useToast';
import { Modal } from '@/components/common/Modal';
import { Badge } from '@/components/common/Badge';
import { EmptyState } from '@/components/common/EmptyState';
import type { Mission, MissionStatus, ScreenId } from '@/types';

interface TodayScreenProps {
  onNavigate: (screen: ScreenId) => void;
  onStartSession: (params: {
    taskTitle: string;
    nextPhysicalAction: string;
    targetDurationMinutes?: number;
    missionId?: string;
    projectId?: string;
    projectName?: string;
  }) => void;
  onOpenQuickPark: () => void;
}

export const TodayScreen: React.FC<TodayScreenProps> = ({
  onNavigate,
  onStartSession,
  onOpenQuickPark,
}) => {
  const todayStr = new Date().toISOString().split('T')[0];
  const { settings } = useSettings();
  const missions = useTodayMissions(todayStr) || [];
  const dailyPlan = useDailyPlan(todayStr);
  const projects = useProjects() || [];

  // Modal states
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isLimitModalOpen, setIsLimitModalOpen] = useState(false);
  const [editingMission, setEditingMission] = useState<Mission | null>(null);

  // Form states for mission
  const [title, setTitle] = useState('');
  const [desiredOutcome, setDesiredOutcome] = useState('');
  const [nextPhysicalAction, setNextPhysicalAction] = useState('');
  const [projectId, setProjectId] = useState('');
  const [estimatedMinutes, setEstimatedMinutes] = useState(25);

  const maxMissions = settings?.maxDailyMissions || 3;

  const handleOpenCreate = () => {
    if (missions.length >= maxMissions) {
      setIsLimitModalOpen(true);
      return;
    }
    setTitle('');
    setDesiredOutcome('');
    setNextPhysicalAction('');
    setProjectId('');
    setEstimatedMinutes(settings?.defaultSessionDuration || 25);
    setEditingMission(null);
    setIsCreateModalOpen(true);
  };

  const handleSaveMission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !nextPhysicalAction.trim()) {
      showToast('Title and Next Physical Action are required.', 'warning');
      return;
    }

    const now = new Date().toISOString();

    if (editingMission) {
      const updated: Mission = {
        ...editingMission,
        title: title.trim(),
        desiredOutcome: desiredOutcome.trim() || title.trim(),
        nextPhysicalAction: nextPhysicalAction.trim(),
        projectId: projectId || undefined,
        estimatedMinutes: Number(estimatedMinutes) || 25,
        updatedAt: now,
      };
      await db.missions.put(updated);
      showToast('Mission updated.', 'success');
    } else {
      const newMission: Mission = {
        id: `mission_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        dateStr: todayStr,
        title: title.trim(),
        desiredOutcome: desiredOutcome.trim() || title.trim(),
        nextPhysicalAction: nextPhysicalAction.trim(),
        projectId: projectId || undefined,
        estimatedMinutes: Number(estimatedMinutes) || 25,
        status: 'not_started',
        order: missions.length,
        createdAt: now,
        updatedAt: now,
      };
      await db.missions.put(newMission);
      showToast('Mission created. Stay focused!', 'success');
    }

    broadcastSync('DB_MUTATION', 'missions');
    setIsCreateModalOpen(false);
  };

  const handleToggleStatus = async (mission: Mission, newStatus: MissionStatus) => {
    const now = new Date().toISOString();
    const updated: Mission = {
      ...mission,
      status: newStatus,
      completedAt: newStatus === 'done' ? now : undefined,
      updatedAt: now,
    };
    await db.missions.put(updated);
    broadcastSync('DB_MUTATION', 'missions');
    if (newStatus === 'done') {
      showToast('Mission completed! Great execution.', 'success');
    }
  };

  const handleDeleteMission = async (id: string) => {
    await db.missions.delete(id);
    // Reorder remaining
    const remaining = missions.filter((m) => m.id !== id);
    for (let i = 0; i < remaining.length; i++) {
      await db.missions.update(remaining[i].id, { order: i });
    }
    broadcastSync('DB_MUTATION', 'missions');
    showToast('Mission deleted.', 'info');
  };

  const handleToggleDailyMinimum = async (category: 'work' | 'learning' | 'body' | 'mindfulness' | 'personal') => {
    if (!dailyPlan) return;
    const updated = {
      ...dailyPlan,
      minimums: {
        ...dailyPlan.minimums,
        [category]: !dailyPlan.minimums[category],
      },
      updatedAt: new Date().toISOString(),
    };
    await db.dailyPlans.put(updated);
    broadcastSync('DB_MUTATION', 'dailyPlans');
  };

  const handleStartMission = (mission: Mission) => {
    const proj = projects.find((p) => p.id === mission.projectId);
    onStartSession({
      taskTitle: mission.title,
      nextPhysicalAction: mission.nextPhysicalAction,
      targetDurationMinutes: mission.estimatedMinutes || 25,
      missionId: mission.id,
      projectId: mission.projectId,
      projectName: proj?.name,
    });
    onNavigate('work');
  };

  // Metrics summary
  const completedCount = missions.filter((m) => m.status === 'done').length;
  const inProgressCount = missions.filter((m) => m.status === 'in_progress').length;

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-150">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-bg-secondary border border-border-subtle p-5 rounded-xl">
        <div>
          <div className="flex items-center gap-2 text-accent font-mono text-xs font-bold uppercase tracking-wider mb-1">
            <Flame size={14} />
            <span>DAILY EXECUTION PROTOCOL</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-fg-primary tracking-tight">
            Today's Missions
          </h1>
          <p className="text-xs sm:text-sm text-fg-secondary mt-1">
            Strictly 3 priorities. No endless task rearranging. Pick, execute, and ship.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleOpenCreate}
            className="btn-primary w-full sm:w-auto"
          >
            <Plus size={16} />
            <span>Add Mission ({missions.length}/{maxMissions})</span>
          </button>
        </div>
      </div>

      {/* Today's 3 Missions Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-fg-muted">
              Primary Missions
            </span>
            <Badge variant={completedCount === maxMissions ? 'success' : 'default'}>
              {completedCount} / {maxMissions} Completed
            </Badge>
          </div>
          <button
            onClick={() => onNavigate('now')}
            className="text-xs font-mono font-bold text-accent hover:underline flex items-center gap-1"
          >
            <span>What Should I Do Now?</span>
            <ArrowRight size={13} />
          </button>
        </div>

        {missions.length === 0 ? (
          <EmptyState
            icon={CalendarIcon}
            title="No Missions Set for Today"
            description="Decide the 1 to 3 non-negotiable outcomes that must be completed today before you do anything else."
            actionLabel="Set Mission 01"
            onAction={handleOpenCreate}
          />
        ) : (
          <div className="space-y-3">
            {missions.map((mission, index) => {
              const project = projects.find((p) => p.id === mission.projectId);
              const isDone = mission.status === 'done';
              const isInProgress = mission.status === 'in_progress';
              const isBlocked = mission.status === 'blocked';

              return (
                <div
                  key={mission.id}
                  className={`commander-card relative overflow-hidden transition-all ${
                    isDone
                      ? 'border-emerald-500/30 bg-emerald-950/10'
                      : isInProgress
                      ? 'border-accent/40 bg-accent/5'
                      : isBlocked
                      ? 'border-red-500/30 bg-red-950/10'
                      : 'hover:border-border-strong'
                  }`}
                >
                  {/* Mission number badge & project */}
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-black text-xs px-2 py-0.5 rounded bg-bg-tertiary text-fg-primary border border-border-subtle">
                        MISSION 0{index + 1}
                      </span>
                      {project && (
                        <span className="text-xs font-medium text-fg-secondary font-mono">
                          • {project.name}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Badge
                        variant={
                          isDone
                            ? 'success'
                            : isInProgress
                            ? 'accent'
                            : isBlocked
                            ? 'danger'
                            : 'default'
                        }
                      >
                        {mission.status.replace('_', ' ')}
                      </Badge>
                      <button
                        onClick={() => handleDeleteMission(mission.id)}
                        className="p-1 text-fg-muted hover:text-red-400 rounded transition-colors"
                        title="Delete Mission"
                        aria-label="Delete mission"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Title & Outcome */}
                  <div className="space-y-1">
                    <h3
                      className={`text-base font-bold text-fg-primary tracking-tight ${
                        isDone ? 'line-through text-fg-muted' : ''
                      }`}
                    >
                      {mission.title}
                    </h3>
                    {mission.desiredOutcome && (
                      <p className="text-xs text-fg-secondary leading-relaxed">
                        <strong className="text-fg-muted font-mono font-normal">Outcome: </strong>
                        {mission.desiredOutcome}
                      </p>
                    )}
                  </div>

                  {/* Next Physical Action Highlight */}
                  <div className="mt-3.5 p-3 rounded-lg bg-bg-primary/80 border border-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <span className="text-[10px] font-mono uppercase font-bold text-accent tracking-wider block">
                        Next Physical Action
                      </span>
                      <p className="text-xs font-semibold text-fg-primary font-mono">
                        {mission.nextPhysicalAction}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="flex items-center gap-1 text-[11px] font-mono text-fg-muted mr-1">
                        <Clock size={12} />
                        <span>{mission.estimatedMinutes}m</span>
                      </div>

                      {!isDone && (
                        <button
                          type="button"
                          onClick={() => handleStartMission(mission)}
                          className="btn-primary !px-3 !py-1.5 !text-xs font-mono"
                        >
                          <Play size={13} className="fill-bg-primary" />
                          <span>START</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          handleToggleStatus(mission, isDone ? 'not_started' : 'done')
                        }
                        className={`p-1.5 rounded-md border text-xs font-medium transition-colors ${
                          isDone
                            ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                            : 'bg-bg-tertiary text-fg-secondary border-border-subtle hover:text-fg-primary'
                        }`}
                        title={isDone ? 'Mark uncompleted' : 'Mark completed'}
                      >
                        <CheckCircle2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Daily Minimum Protocol & Summary Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Daily Minimum Checklist */}
        <div className="commander-card space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-fg-primary">
              Daily Minimums
            </span>
            <span className="text-[11px] font-mono text-fg-muted">
              Non-negotiable maintenance
            </span>
          </div>

          <div className="space-y-2">
            {[
              { key: 'work' as const, label: settings?.dailyMinimumLabels.work || 'Deep Work Session' },
              { key: 'learning' as const, label: settings?.dailyMinimumLabels.learning || 'Daily Lesson Output' },
              { key: 'body' as const, label: settings?.dailyMinimumLabels.body || 'Physical Training' },
              { key: 'mindfulness' as const, label: settings?.dailyMinimumLabels.mindfulness || 'Prayer / Stillness' },
              { key: 'personal' as const, label: settings?.dailyMinimumLabels.personal || 'Personal Logistics' },
            ].map(({ key, label }) => {
              const isChecked = Boolean(dailyPlan?.minimums[key]);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleToggleDailyMinimum(key)}
                  className={`w-full flex items-center justify-between p-2.5 rounded-lg border text-xs font-medium transition-all ${
                    isChecked
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-fg-primary font-semibold'
                      : 'bg-bg-primary/50 border-border-subtle text-fg-secondary hover:border-border-strong hover:text-fg-primary'
                  }`}
                >
                  <span className={isChecked ? 'line-through text-fg-muted' : ''}>{label}</span>
                  <div
                    className={`w-4 h-4 rounded flex items-center justify-center border transition-colors ${
                      isChecked
                        ? 'bg-emerald-500 border-emerald-500 text-bg-primary'
                        : 'border-border-strong bg-bg-primary'
                    }`}
                  >
                    {isChecked && <CheckCircle2 size={12} />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Today's Execution Summary */}
        <div className="commander-card space-y-3 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-fg-primary">
                Execution Truth
              </span>
              <span className="text-[11px] font-mono text-fg-muted">Real stored data</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 mt-3">
              <div className="p-3 rounded-lg bg-bg-primary/70 border border-border-subtle">
                <span className="text-[10px] font-mono uppercase text-fg-muted block">Missions</span>
                <span className="text-xl font-black text-fg-primary font-mono">
                  {completedCount} / {missions.length}
                </span>
                <span className="text-[10px] text-fg-secondary block mt-0.5">
                  {completedCount === missions.length && missions.length > 0 ? '100% Shipped' : 'In progress'}
                </span>
              </div>

              <div className="p-3 rounded-lg bg-bg-primary/70 border border-border-subtle">
                <span className="text-[10px] font-mono uppercase text-fg-muted block">Active Now</span>
                <span className="text-xl font-black text-accent font-mono">
                  {inProgressCount}
                </span>
                <span className="text-[10px] text-fg-secondary block mt-0.5">Under execution</span>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-border-subtle flex items-center justify-between">
            <span className="text-xs text-fg-muted font-mono">Distraction defense active</span>
            <button
              onClick={onOpenQuickPark}
              className="text-xs font-mono text-amber-400 hover:underline flex items-center gap-1"
            >
              <Lightbulb size={12} />
              <span>Park Stray Idea</span>
            </button>
          </div>
        </div>
      </div>

      {/* Create / Edit Mission Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title={editingMission ? 'Edit Mission' : `Create Today's Mission #${missions.length + 1}`}
        subtitle="Missions require concrete wording and an immediate physical next action."
        maxWidth="lg"
        hasUnsavedChanges={Boolean(title.trim())}
      >
        <form onSubmit={handleSaveMission} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
              Mission Title (Concrete wording) *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Finish portfolio hero section (NOT 'Work on portfolio')"
              className="commander-input font-medium"
              autoFocus
              required
            />
            <p className="text-[11px] text-fg-muted mt-1 font-mono">
              Bad: "Improve website." Good: "Fix mobile navigation spacing and publish."
            </p>
          </div>

          <div>
            <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
              Desired Outcome (What does completion look like?)
            </label>
            <input
              type="text"
              value={desiredOutcome}
              onChange={(e) => setDesiredOutcome(e.target.value)}
              placeholder="e.g. Hero works crisply on mobile & desktop with zero overflow"
              className="commander-input"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-accent uppercase tracking-wider block mb-1.5 flex items-center gap-1.5">
              <Sparkles size={13} />
              <span>Next Physical Action (CRITICAL) *</span>
            </label>
            <input
              type="text"
              value={nextPhysicalAction}
              onChange={(e) => setNextPhysicalAction(e.target.value)}
              placeholder="e.g. Open hero.tsx and replace placeholder SVG with real component"
              className="commander-input border-accent/40 font-mono text-xs"
              required
            />
            <p className="text-[11px] text-fg-muted mt-1 font-mono">
              Must be a concrete immediate physical step you can start in 10 seconds.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
                Related Project (Optional)
              </label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="commander-input text-xs"
              >
                <option value="">-- Standalone / General --</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
                Estimated Duration (Minutes)
              </label>
              <select
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
                className="commander-input text-xs"
              >
                <option value={15}>15 minutes (Quick strike)</option>
                <option value={25}>25 minutes (Standard focus)</option>
                <option value={45}>45 minutes (Deep session)</option>
                <option value={60}>60 minutes (Power block)</option>
                <option value={90}>90 minutes (Extended sprint)</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-border-subtle">
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!title.trim() || !nextPhysicalAction.trim()}
              className="btn-primary"
            >
              <span>{editingMission ? 'Save Changes' : 'Commit Mission'}</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </form>
      </Modal>

      {/* 3-Mission Limit Defense Modal */}
      <Modal
        isOpen={isLimitModalOpen}
        onClose={() => setIsLimitModalOpen(false)}
        title="Daily Mission Limit Reached"
        maxWidth="md"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-3.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs leading-relaxed">
            <AlertTriangle size={20} className="shrink-0 text-amber-400" />
            <div>
              <strong>You already chose today's {maxMissions} missions.</strong>
              <p className="mt-1 text-fg-secondary">
                Adding 20 priorities means having zero priorities. To conquer procrastination, you must execute the 3 you already chose.
              </p>
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <span className="text-xs font-mono font-bold uppercase text-fg-muted block">
              Choose an action:
            </span>

            <button
              type="button"
              onClick={() => {
                setIsLimitModalOpen(false);
                onOpenQuickPark();
              }}
              className="w-full flex items-center justify-between p-3 rounded-lg bg-bg-tertiary hover:bg-bg-hover text-fg-primary border border-border-subtle text-xs font-medium text-left transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <Lightbulb size={16} className="text-amber-400" />
                <div>
                  <div className="font-semibold">Park as an Idea</div>
                  <div className="text-[11px] text-fg-muted">Save thought without hijacking today's focus</div>
                </div>
              </div>
              <ArrowRight size={14} />
            </button>

            <button
              type="button"
              onClick={() => {
                setIsLimitModalOpen(false);
                onNavigate('projects');
              }}
              className="w-full flex items-center justify-between p-3 rounded-lg bg-bg-tertiary hover:bg-bg-hover text-fg-primary border border-border-subtle text-xs font-medium text-left transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <Plus size={16} className="text-fg-secondary" />
                <div>
                  <div className="font-semibold">Add to Project Backlog</div>
                  <div className="text-[11px] text-fg-muted">Queue for a future day</div>
                </div>
              </div>
              <ArrowRight size={14} />
            </button>
          </div>

          <div className="flex justify-end pt-3 border-t border-border-subtle">
            <button
              type="button"
              onClick={() => setIsLimitModalOpen(false)}
              className="btn-secondary"
            >
              Dismiss
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
