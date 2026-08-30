import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowLeft,
  Plus,
  Play,
  CheckCircle2,
  Skull,
  Trash2,
  HelpCircle,
  Clock,
  Sparkles,
  ShieldCheck,
  Ship,
} from 'lucide-react';
import { db } from '@/db/db';
import { broadcastSync } from '@/db/syncChannel';
import { showToast } from '@/hooks/useToast';
import { Modal } from '@/components/common/Modal';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Badge } from '@/components/common/Badge';
import type {
  ProjectPhase,
  Task,
  TaskStatus,
  ScreenId,
  GraveyardReason,
} from '@/types';

interface ProjectDetailScreenProps {
  projectId: string;
  onNavigate: (screen: ScreenId) => void;
  onBack: () => void;
  onStartSession: (params: {
    taskTitle: string;
    nextPhysicalAction: string;
    targetDurationMinutes?: number;
    taskId?: string;
    projectId?: string;
    projectName?: string;
  }) => void;
}

export const ProjectDetailScreen: React.FC<ProjectDetailScreenProps> = ({
  projectId,
  onNavigate,
  onBack,
  onStartSession,
}) => {
  const project = useLiveQuery(async () => {
    return await db.projects.get(projectId);
  }, [projectId]);

  const tasks = useLiveQuery(async () => {
    return await db.tasks.where('projectId').equals(projectId).sortBy('order');
  }, [projectId]);

  const relatedSessions = useLiveQuery(async () => {
    return await db.workSessions.where('projectId').equals(projectId).toArray();
  }, [projectId]);

  const relatedDecisions = useLiveQuery(async () => {
    return await db.decisions.where('projectId').equals(projectId).toArray();
  }, [projectId]);

  // Modals
  const [isNewTaskModalOpen, setIsNewTaskModalOpen] = useState(false);
  const [isVisionCheckOpen, setIsVisionCheckOpen] = useState(false);
  const [isGraveyardModalOpen, setIsGraveyardModalOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);

  // New Task form fields
  const [taskTitle, setTaskTitle] = useState('');
  const [taskNextAction, setTaskNextAction] = useState('');
  const [taskMinutes, setTaskMinutes] = useState(25);
  const [taskPriority, setTaskPriority] = useState(1);

  // Vision Mismatch Check fields
  const [objectivelyWrong, setObjectivelyWrong] = useState('');
  const [isMustHaveAchievable, setIsMustHaveAchievable] = useState<boolean | null>(null);

  // Graveyard fields
  const [killReason, setKillReason] = useState<GraveyardReason>('avoiding_difficult_work');
  const [killNote, setKillNote] = useState('');

  if (!project) {
    return (
      <div className="max-w-2xl mx-auto py-12 text-center space-y-4">
        <p className="text-fg-muted font-mono text-sm">Project not found or deleted.</p>
        <button onClick={onBack} className="btn-secondary">
          <ArrowLeft size={14} />
          <span>Back to Projects</span>
        </button>
      </div>
    );
  }

  const handleUpdatePhase = async (newPhase: ProjectPhase) => {
    const now = new Date().toISOString();
    await db.projects.update(project.id, {
      currentPhase: newPhase,
      shippedAt: newPhase === 'shipped' ? now : undefined,
      updatedAt: now,
    });
    broadcastSync('DB_MUTATION', 'projects');
    showToast(`Project moved to ${newPhase.replace('_', ' ')}.`, 'info');
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim() || !taskNextAction.trim()) {
      showToast('Title and Next Physical Action are required.', 'warning');
      return;
    }

    const now = new Date().toISOString();
    const newTask: Task = {
      id: `task_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      projectId: project.id,
      title: taskTitle.trim(),
      nextPhysicalAction: taskNextAction.trim(),
      estimatedMinutes: Number(taskMinutes) || 25,
      status: 'todo',
      priority: Number(taskPriority) || 1,
      order: tasks?.length || 0,
      createdAt: now,
      updatedAt: now,
    };

    await db.tasks.put(newTask);
    broadcastSync('DB_MUTATION', 'tasks');
    showToast('Task added to project backlog.', 'success');
    setTaskTitle('');
    setTaskNextAction('');
    setIsNewTaskModalOpen(false);
  };

  const handleToggleTaskStatus = async (task: Task, newStatus: TaskStatus) => {
    const now = new Date().toISOString();
    await db.tasks.update(task.id, {
      status: newStatus,
      completedAt: newStatus === 'done' ? now : undefined,
      updatedAt: now,
    });
    broadcastSync('DB_MUTATION', 'tasks');
  };

  const handleDeleteTask = async (id: string) => {
    await db.tasks.delete(id);
    broadcastSync('DB_MUTATION', 'tasks');
    showToast('Task deleted.', 'info');
  };

  const handleGraveyardSubmit = async () => {
    const now = new Date().toISOString();
    await db.projects.update(project.id, {
      currentPhase: 'dead',
      graveyardReason: killReason,
      graveyardNote: killNote.trim() || undefined,
      killDate: now,
      updatedAt: now,
    });
    broadcastSync('DB_MUTATION', 'projects');
    showToast('Project moved to Graveyard.', 'warning');
    setIsGraveyardModalOpen(false);
  };

  const handleCascadeDeleteProject = async () => {
    // Delete project and related tasks
    await db.transaction('rw', [db.projects, db.tasks], async () => {
      await db.projects.delete(project.id);
      await db.tasks.where('projectId').equals(project.id).delete();
    });
    broadcastSync('DB_MUTATION', 'projects');
    showToast('Project and related tasks permanently deleted.', 'info');
    onBack();
  };

  const handleArchiveProject = async () => {
    await db.projects.update(project.id, {
      isArchived: true,
      updatedAt: new Date().toISOString(),
    });
    broadcastSync('DB_MUTATION', 'projects');
    showToast('Project archived.', 'info');
    onBack();
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-150">
      {/* Top navigation back button */}
      <button
        onClick={onBack}
        className="btn-ghost !px-2 text-xs font-mono text-fg-muted hover:text-fg-primary flex items-center gap-1.5"
      >
        <ArrowLeft size={14} />
        <span>Back to Projects</span>
      </button>

      {/* Main Project Header Card */}
      <div className="commander-card space-y-4 border-border-subtle bg-bg-secondary p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border-subtle pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Badge variant={project.currentPhase === 'active' ? 'accent' : 'default'}>
                {project.currentPhase.replace('_', ' ')}
              </Badge>
              {project.isArchived && <Badge variant="outline">ARCHIVED</Badge>}
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-fg-primary tracking-tight">
              {project.name}
            </h1>
          </div>

          {/* Phase Selector */}
          <div className="flex items-center gap-2">
            <select
              value={project.currentPhase}
              onChange={(e) => handleUpdatePhase(e.target.value as ProjectPhase)}
              className="commander-input !py-1.5 !text-xs font-mono font-semibold"
            >
              <option value="idea">Phase: Idea</option>
              <option value="planned">Phase: Planned</option>
              <option value="active">Phase: Active</option>
              <option value="review">Phase: Review</option>
              <option value="ready_to_ship">Phase: Ready to Ship</option>
              <option value="shipped">Phase: Shipped</option>
              <option value="paused">Phase: Paused</option>
              <option value="dead">Phase: Dead (Graveyard)</option>
            </select>

            {project.currentPhase === 'ready_to_ship' && (
              <button
                type="button"
                onClick={() => onNavigate('ship')}
                className="btn-primary !py-1.5 !px-3 !text-xs font-mono shrink-0"
              >
                <Ship size={14} />
                <span>Go to Ship Checklist</span>
              </button>
            )}
          </div>
        </div>

        {/* Desired Outcome & Rationale */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1">
            <span className="font-mono text-fg-muted uppercase font-bold text-[10px]">
              Desired Outcome
            </span>
            <p className="text-fg-primary font-medium">{project.desiredOutcome}</p>
          </div>
          <div className="space-y-1">
            <span className="font-mono text-fg-muted uppercase font-bold text-[10px]">
              Why It Matters
            </span>
            <p className="text-fg-secondary font-medium">{project.whyItMatters}</p>
          </div>
        </div>

        {/* Vision Mismatch Escape Hatch Prevention Button */}
        <div className="pt-2 flex items-center justify-between border-t border-border-subtle/50">
          <button
            type="button"
            onClick={() => setIsVisionCheckOpen(true)}
            className="text-xs font-mono font-semibold text-amber-400 hover:text-amber-300 flex items-center gap-1.5 bg-amber-500/10 px-3 py-1.5 rounded-lg border border-amber-500/20"
          >
            <HelpCircle size={14} />
            <span>&ldquo;It Doesn't Look Like My Vision&rdquo; Reality Check</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleArchiveProject}
              className="btn-ghost text-fg-secondary hover:text-fg-primary !text-xs"
              title="Archive Project"
            >
              <span>Archive</span>
            </button>
            <button
              type="button"
              onClick={() => setIsGraveyardModalOpen(true)}
              className="btn-ghost text-red-400 hover:text-red-300 !text-xs"
            >
              <Skull size={13} />
              <span>Kill to Graveyard</span>
            </button>
            <button
              type="button"
              onClick={() => setIsDeleteConfirmOpen(true)}
              className="btn-ghost text-fg-muted hover:text-red-400 !p-1.5"
              aria-label="Delete project"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Scopes Breakdown Cards (Must Have / Nice / Fantasy) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="commander-card border-emerald-500/30 bg-emerald-950/10 p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-bold text-emerald-400 uppercase tracking-wider">
              Must-Have Scope
            </span>
            <ShieldCheck size={14} className="text-emerald-400" />
          </div>
          <p className="text-[11px] text-fg-muted">What makes this project successful.</p>
          <ul className="space-y-1 text-xs text-fg-primary list-disc list-inside font-medium">
            {project.mustHaveOutcomes.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="commander-card border-border-subtle bg-bg-secondary p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-bold text-fg-secondary uppercase tracking-wider">
              Nice-to-Have Scope
            </span>
          </div>
          <p className="text-[11px] text-fg-muted">Improves project but not essential for MVP.</p>
          <ul className="space-y-1 text-xs text-fg-secondary list-disc list-inside">
            {(project.niceToHaveOutcomes || []).length > 0 ? (
              project.niceToHaveOutcomes?.map((item, idx) => <li key={idx}>{item}</li>)
            ) : (
              <li className="text-fg-muted italic">None</li>
            )}
          </ul>
        </div>

        <div className="commander-card border-purple-500/20 bg-purple-950/10 p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-bold text-purple-400 uppercase tracking-wider">
              Fantasy Features
            </span>
          </div>
          <p className="text-[11px] text-fg-muted">Cool ideas that are strictly banned from MVP.</p>
          <ul className="space-y-1 text-xs text-purple-300 list-disc list-inside">
            {(project.fantasyFeatures || []).length > 0 ? (
              project.fantasyFeatures?.map((item, idx) => <li key={idx}>{item}</li>)
            ) : (
              <li className="text-fg-muted italic">None (good discipline!)</li>
            )}
          </ul>
        </div>
      </div>

      {/* Project Tasks Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-fg-muted">
            Tasks & Actionable Steps ({tasks?.length || 0})
          </span>
          <button
            type="button"
            onClick={() => setIsNewTaskModalOpen(true)}
            className="btn-secondary !py-1 !px-2.5 !text-xs font-mono"
          >
            <Plus size={13} />
            <span>Add Task</span>
          </button>
        </div>

        {!tasks || tasks.length === 0 ? (
          <div className="p-8 text-center rounded-xl border border-dashed border-border-subtle bg-bg-secondary/40 space-y-2">
            <p className="text-xs text-fg-secondary">No specific tasks created for this project yet.</p>
            <button
              type="button"
              onClick={() => setIsNewTaskModalOpen(true)}
              className="btn-primary !py-1.5 !px-3 !text-xs"
            >
              Add First Task
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {tasks.map((t) => {
              const isDone = t.status === 'done';
              const isBlocked = t.status === 'blocked';

              return (
                <div
                  key={t.id}
                  className={`p-3.5 rounded-lg border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isDone
                      ? 'bg-bg-primary/50 border-border-subtle opacity-70'
                      : isBlocked
                      ? 'bg-red-950/20 border-red-500/30'
                      : 'bg-bg-secondary border-border-subtle hover:border-border-strong'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          isDone
                            ? 'success'
                            : isBlocked
                            ? 'danger'
                            : t.priority === 1
                            ? 'accent'
                            : 'default'
                        }
                      >
                        {isBlocked ? 'BLOCKED' : isDone ? 'DONE' : `PRIORITY ${t.priority}`}
                      </Badge>
                      <h4
                        className={`text-sm font-bold text-fg-primary ${
                          isDone ? 'line-through text-fg-muted' : ''
                        }`}
                      >
                        {t.title}
                      </h4>
                    </div>

                    <p className="text-xs font-mono text-fg-secondary">
                      <span className="text-accent font-bold">Action: </span>
                      {t.nextPhysicalAction}
                    </p>

                    {t.blockedReason && (
                      <p className="text-xs text-red-300 font-mono">
                        Blocker: {t.blockedReason}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="flex items-center gap-1 text-[11px] font-mono text-fg-muted mr-1">
                      <Clock size={12} />
                      <span>{t.estimatedMinutes}m</span>
                    </div>

                    {!isDone && (
                      <button
                        type="button"
                        onClick={() =>
                          onStartSession({
                            taskTitle: t.title,
                            nextPhysicalAction: t.nextPhysicalAction,
                            targetDurationMinutes: t.estimatedMinutes || 25,
                            taskId: t.id,
                            projectId: project.id,
                            projectName: project.name,
                          })
                        }
                        className="btn-primary !py-1 !px-2.5 !text-xs font-mono"
                      >
                        <Play size={11} className="fill-bg-primary" />
                        <span>START</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleToggleTaskStatus(t, isDone ? 'todo' : 'done')}
                      className={`p-1.5 rounded-md border text-xs ${
                        isDone
                          ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                          : 'bg-bg-tertiary text-fg-secondary border-border-subtle hover:text-fg-primary'
                      }`}
                      title={isDone ? 'Mark incomplete' : 'Mark complete'}
                    >
                      <CheckCircle2 size={15} />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteTask(t.id)}
                      className="p-1 text-fg-muted hover:text-red-400"
                      aria-label="Delete task"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Task Modal */}
      <Modal
        isOpen={isNewTaskModalOpen}
        onClose={() => setIsNewTaskModalOpen(false)}
        title="Add Project Task"
        subtitle="Break work into small, immediate physical steps."
        maxWidth="md"
        hasUnsavedChanges={Boolean(taskTitle.trim())}
      >
        <form onSubmit={handleAddTask} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
              Task Title *
            </label>
            <input
              type="text"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="e.g. Implement contact form validation"
              className="commander-input font-medium text-xs"
              required
              autoFocus
            />
          </div>

          <div>
            <label className="text-xs font-bold text-accent uppercase tracking-wider block mb-1.5 flex items-center gap-1.5">
              <Sparkles size={13} />
              <span>Next Physical Action *</span>
            </label>
            <input
              type="text"
              value={taskNextAction}
              onChange={(e) => setTaskNextAction(e.target.value)}
              placeholder="e.g. Open ContactForm.tsx and add z.string().email() schema"
              className="commander-input font-mono text-xs border-accent/40"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
                Priority
              </label>
              <select
                value={taskPriority}
                onChange={(e) => setTaskPriority(Number(e.target.value))}
                className="commander-input text-xs"
              >
                <option value={1}>1 (Highest)</option>
                <option value={2}>2 (Medium)</option>
                <option value={3}>3 (Low)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
                Duration (Min)
              </label>
              <select
                value={taskMinutes}
                onChange={(e) => setTaskMinutes(Number(e.target.value))}
                className="commander-input text-xs"
              >
                <option value={15}>15 min</option>
                <option value={25}>25 min</option>
                <option value={45}>45 min</option>
                <option value={60}>60 min</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border-subtle">
            <button
              type="button"
              onClick={() => setIsNewTaskModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              <span>Add Task</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Vision Mismatch Reality Check Modal */}
      <Modal
        isOpen={isVisionCheckOpen}
        onClose={() => {
          setIsVisionCheckOpen(false);
          setObjectivelyWrong('');
          setIsMustHaveAchievable(null);
        }}
        title="Vision Mismatch Reality Check"
        subtitle="Guard against abandoning projects when execution doesn't match your imagined perfection."
        maxWidth="md"
      >
        <div className="space-y-4">
          <div>
            <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
              1. What is OBJECTIVELY wrong? (Be concrete) *
            </label>
            <textarea
              value={objectivelyWrong}
              onChange={(e) => setObjectivelyWrong(e.target.value)}
              placeholder="e.g. The mobile layout font size is too small and unreadable on 360px (NOT 'it doesn't feel cool')"
              rows={3}
              className="commander-input text-xs resize-none"
              autoFocus
            />
          </div>

          {objectivelyWrong.trim() && (
            <div className="space-y-2 p-3.5 rounded-lg bg-bg-primary border border-border-subtle animate-in fade-in">
              <span className="text-xs font-bold text-fg-primary block">
                2. Is the MUST-HAVE outcome still achievable?
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsMustHaveAchievable(true)}
                  className={`flex-1 py-2 rounded-lg border font-mono text-xs font-bold ${
                    isMustHaveAchievable === true
                      ? 'bg-emerald-500 text-bg-primary border-emerald-500'
                      : 'bg-bg-secondary text-fg-secondary border-border-subtle'
                  }`}
                >
                  YES, STILL ACHIEVABLE
                </button>
                <button
                  type="button"
                  onClick={() => setIsMustHaveAchievable(false)}
                  className={`flex-1 py-2 rounded-lg border font-mono text-xs font-bold ${
                    isMustHaveAchievable === false
                      ? 'bg-red-500 text-bg-primary border-red-500'
                      : 'bg-bg-secondary text-fg-secondary border-border-subtle'
                  }`}
                >
                  NO, IMPOSSIBLE
                </button>
              </div>
            </div>
          )}

          {isMustHaveAchievable === true && (
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs leading-relaxed space-y-2 animate-in zoom-in-95">
              <strong>DECISION: CONTINUE EXECUTING.</strong>
              <p>
                The project does NOT need to match your fantasy to be successful. Fix the single objective issue above and ship the Must-Haves.
              </p>
              <button
                type="button"
                onClick={() => setIsVisionCheckOpen(false)}
                className="btn-primary w-full !py-2 !text-xs font-mono"
              >
                Continue Execution
              </button>
            </div>
          )}

          {isMustHaveAchievable === false && (
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs leading-relaxed space-y-2 animate-in zoom-in-95">
              <strong>DECISION: REVISE SCOPE.</strong>
              <p>
                Do not restart the entire project. Update your Must-Have list to a simpler, achievable target and complete it.
              </p>
              <button
                type="button"
                onClick={() => setIsVisionCheckOpen(false)}
                className="btn-secondary w-full !py-2 !text-xs font-mono text-amber-400"
              >
                Revise Scope Now
              </button>
            </div>
          )}
        </div>
      </Modal>

      {/* Kill to Graveyard Modal */}
      <Modal
        isOpen={isGraveyardModalOpen}
        onClose={() => setIsGraveyardModalOpen(false)}
        title="Move Project to Graveyard"
        subtitle="Capture the truthful failure reason so you learn from your anti-patterns."
        maxWidth="md"
      >
        <div className="space-y-4">
          <div>
            <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
              Why was this project killed? *
            </label>
            <select
              value={killReason}
              onChange={(e) => setKillReason(e.target.value as GraveyardReason)}
              className="commander-input text-xs font-medium"
            >
              <option value="avoiding_difficult_work">Avoiding difficult work / resistance</option>
              <option value="not_valuable">Not valuable after all</option>
              <option value="too_complex">Too complex / technical limitation</option>
              <option value="lost_interest">Lost interest</option>
              <option value="wrong_timing">Wrong timing</option>
              <option value="vision_changed">Vision changed</option>
              <option value="scope_exploded">Scope exploded</option>
              <option value="duplicate">Duplicate of another project</option>
              <option value="other">Other reason</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
              Post-Mortem Note
            </label>
            <textarea
              value={killNote}
              onChange={(e) => setKillNote(e.target.value)}
              placeholder="What specifically caused this to stall?"
              rows={3}
              className="commander-input text-xs resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border-subtle">
            <button
              type="button"
              onClick={() => setIsGraveyardModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleGraveyardSubmit}
              className="btn-danger"
            >
              <span>Confirm Graveyard</span>
            </button>
          </div>
        </div>
      </Modal>

      {/* Safe Cascade Delete Confirm Dialog */}
      <ConfirmDialog
        isOpen={isDeleteConfirmOpen}
        onClose={() => setIsDeleteConfirmOpen(false)}
        onConfirm={handleCascadeDeleteProject}
        title="Delete Project & Relations"
        message={`This project contains ${tasks?.length || 0} tasks, ${
          relatedSessions?.length || 0
        } work sessions, and ${
          relatedDecisions?.length || 0
        } decisions. Deleting will permanently remove this project and its related tasks.`}
        confirmText="Permanently Delete"
        isDestructive={true}
      />
    </div>
  );
};
