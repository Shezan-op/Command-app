import React, { useState } from 'react';
import {
  Play,
  Pause,
  CheckCircle2,
  ShieldAlert,
  Lightbulb,
  Maximize2,
  Minimize2,
  LogOut,
  Clock,
  Zap,
  ArrowRight,
} from 'lucide-react';
import { useWorkSession } from '@/hooks/useWorkSession';
import { Modal } from '@/components/common/Modal';
import { Badge } from '@/components/common/Badge';
import { EmptyState } from '@/components/common/EmptyState';
import type { ScreenId, DistractionCategory } from '@/types';

interface WorkScreenProps {
  onNavigate: (screen: ScreenId) => void;
  onOpenQuickPark: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

export const WorkScreen: React.FC<WorkScreenProps> = ({
  onNavigate,
  onOpenQuickPark,
  isFullscreen,
  onToggleFullscreen,
}) => {
  const {
    activeSession,
    elapsedSeconds,
    pauseSession,
    resumeSession,
    completeSession,
    logInterruption,
  } = useWorkSession();

  // Interruption modal states
  const [isInterruptionModalOpen, setIsInterruptionModalOpen] = useState(false);
  const [selectedDistraction, setSelectedDistraction] = useState<DistractionCategory>('instagram');
  const [customReason, setCustomReason] = useState('');
  const [distractionMinutes, setDistractionMinutes] = useState(5);

  // Blocked modal states
  const [isBlockedModalOpen, setIsBlockedModalOpen] = useState(false);
  const [blockerNote, setBlockerNote] = useState('');

  // Completion summary modal
  const [isCompletionModalOpen, setIsCompletionModalOpen] = useState(false);
  const [completedSessionStats, setCompletedSessionStats] = useState<{
    totalMinutes: number;
    distractionBreakdown: { category: string; minutes: number }[];
  } | null>(null);

  // Format time MM:SS or HH:MM:SS
  const formatTime = (totalSecs: number) => {
    const hours = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;
    if (hours > 0) {
      return `${hours}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleDone = async () => {
    if (!activeSession) return;
    const focusMins = Math.round(elapsedSeconds / 60);
    const distractions = (activeSession.distractionSummary || []).map((d) => ({
      category: d.category.replace('_', ' '),
      minutes: d.minutes,
    }));

    setCompletedSessionStats({
      totalMinutes: focusMins,
      distractionBreakdown: distractions,
    });

    await completeSession(true);
    setIsCompletionModalOpen(true);
  };

  const handleLogInterruptionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await logInterruption(selectedDistraction, customReason || undefined, Number(distractionMinutes) || 5);
    setIsInterruptionModalOpen(false);
    setCustomReason('');
    setDistractionMinutes(5);
  };

  const handleBlockTask = async () => {
    if (!blockerNote.trim()) return;
    await completeSession(false); // don't mark done
    setIsBlockedModalOpen(false);
    setBlockerNote('');
    onNavigate('now');
  };

  if (!activeSession) {
    return (
      <div className="max-w-2xl mx-auto py-6 animate-in fade-in duration-150">
        <EmptyState
          icon={Zap}
          title="No Active Work Session"
          description="Enter focused execution mode by choosing a mission or letting the system select your next move."
          actionLabel="Select Next Move"
          onAction={() => onNavigate('now')}
        />
      </div>
    );
  }

  const isPaused = activeSession.isPaused;
  const targetMins = activeSession.targetDurationMinutes || 25;
  const targetSecs = targetMins * 60;
  const progressPercent = Math.min(100, (elapsedSeconds / targetSecs) * 100);

  return (
    <div className={`max-w-3xl mx-auto space-y-6 animate-in fade-in duration-150 ${isFullscreen ? 'py-4' : ''}`}>
      {/* Top Bar: Focus indicator & controls */}
      <div className="flex items-center justify-between gap-3 bg-bg-secondary border border-border-subtle p-4 rounded-xl">
        <div className="flex items-center gap-2.5">
          <span
            className={`w-3 h-3 rounded-full ${
              isPaused ? 'bg-amber-400' : 'bg-emerald-400 animate-pulse'
            }`}
          />
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-fg-primary">
            {isPaused ? 'SESSION PAUSED' : 'DEEP FOCUS EXECUTION'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Fullscreen focus toggle */}
          <button
            type="button"
            onClick={onToggleFullscreen}
            className="btn-secondary !px-2.5 !py-1.5 !text-xs text-fg-secondary hover:text-fg-primary"
            title={isFullscreen ? 'Exit Focus View' : 'Enter Focus View'}
          >
            {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            <span className="hidden sm:inline font-mono">{isFullscreen ? 'Standard' : 'Focus Mode'}</span>
          </button>

          {/* Leave / Interruption button */}
          <button
            type="button"
            onClick={() => setIsInterruptionModalOpen(true)}
            className="btn-secondary !px-2.5 !py-1.5 !text-xs text-amber-400 hover:text-amber-300"
            title="Log Interruption / Distraction"
          >
            <LogOut size={14} />
            <span className="hidden sm:inline font-mono">Interruption</span>
          </button>
        </div>
      </div>

      {/* Main Tactical Focus Engine Card */}
      <div className="commander-card border-accent/40 bg-gradient-to-b from-bg-secondary to-bg-primary p-6 sm:p-10 space-y-8 shadow-2xl relative overflow-hidden text-center">
        {/* Project & Task labels */}
        <div className="space-y-2">
          {activeSession.projectName && (
            <Badge variant="outline" size="md">
              {activeSession.projectName}
            </Badge>
          )}
          <h2 className="text-xl sm:text-2xl font-black text-fg-primary tracking-tight font-mono">
            {activeSession.taskTitle}
          </h2>
        </div>

        {/* Concrete Next Physical Action Box */}
        <div className="p-4 sm:p-5 rounded-xl bg-bg-secondary border border-border-strong text-left space-y-1 max-w-xl mx-auto">
          <span className="text-[10px] font-mono uppercase font-bold text-accent tracking-wider block">
            Target Physical Action
          </span>
          <p className="text-sm sm:text-base font-bold text-fg-primary font-mono leading-relaxed">
            {activeSession.nextPhysicalAction}
          </p>
        </div>

        {/* Massive Digital Timer */}
        <div className="space-y-3">
          <div className="font-mono font-black text-6xl sm:text-7xl lg:text-8xl tracking-tight text-fg-primary select-none drop-shadow-md">
            {formatTime(elapsedSeconds)}
          </div>

          <div className="flex items-center justify-center gap-2 text-xs font-mono text-fg-muted">
            <Clock size={13} />
            <span>Target: {targetMins} min session</span>
            {targetMins > 0 && (
              <span className="text-accent font-bold">({Math.round(progressPercent)}%)</span>
            )}
          </div>

          {/* Progress bar */}
          <div className="w-full max-w-md mx-auto h-1.5 bg-bg-tertiary rounded-full overflow-hidden">
            <div
              className="h-full bg-accent transition-all duration-300 rounded-full"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Primary Execution Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4 max-w-lg mx-auto">
          {/* Pause / Resume */}
          {isPaused ? (
            <button
              type="button"
              onClick={resumeSession}
              className="w-full sm:w-1/2 py-3.5 px-5 bg-emerald-500 hover:bg-emerald-600 text-bg-primary font-bold font-mono text-sm tracking-wider uppercase rounded-xl transition-all active:scale-95 shadow-md flex items-center justify-center gap-2"
            >
              <Play size={18} className="fill-bg-primary" />
              <span>RESUME</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={pauseSession}
              className="w-full sm:w-1/2 py-3.5 px-5 bg-bg-tertiary hover:bg-bg-hover text-fg-primary border border-border-strong font-bold font-mono text-sm tracking-wider uppercase rounded-xl transition-all active:scale-95 flex items-center justify-center gap-2"
            >
              <Pause size={18} />
              <span>PAUSE</span>
            </button>
          )}

          {/* DONE */}
          <button
            type="button"
            onClick={handleDone}
            className="w-full sm:w-1/2 py-3.5 px-5 bg-accent hover:bg-accent-hover text-bg-primary font-black font-mono text-sm tracking-wider uppercase rounded-xl transition-all active:scale-95 shadow-lg shadow-accent/20 flex items-center justify-center gap-2"
          >
            <CheckCircle2 size={18} />
            <span>DONE</span>
          </button>
        </div>

        {/* Auxiliary Controls: Park & Block */}
        <div className="flex items-center justify-center gap-3 pt-3 border-t border-border-subtle/50 text-xs">
          <button
            type="button"
            onClick={onOpenQuickPark}
            className="btn-ghost text-amber-300 hover:text-amber-200"
          >
            <Lightbulb size={14} className="text-amber-400" />
            <span>Park New Idea</span>
          </button>

          <span className="text-border-strong">•</span>

          <button
            type="button"
            onClick={() => setIsBlockedModalOpen(true)}
            className="btn-ghost text-red-400 hover:text-red-300"
          >
            <ShieldAlert size={14} />
            <span>Mark Blocked</span>
          </button>
        </div>
      </div>

      {/* Active Distraction Log */}
      {activeSession.distractionSummary && activeSession.distractionSummary.length > 0 && (
        <div className="commander-card p-4 space-y-2">
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-fg-muted block">
            Interruptions Logged During This Session
          </span>
          <div className="flex flex-wrap gap-2">
            {activeSession.distractionSummary.map((d, i) => (
              <div
                key={i}
                className="px-2.5 py-1 rounded-md bg-bg-primary border border-border-subtle text-xs font-mono text-fg-secondary"
              >
                <span className="text-amber-400 capitalize">{d.category.replace('_', ' ')}</span>:{' '}
                <span className="font-bold">{d.minutes}m</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Interruption Logger Modal */}
      <Modal
        isOpen={isInterruptionModalOpen}
        onClose={() => setIsInterruptionModalOpen(false)}
        title="Capture Interruption"
        subtitle="Truthful measurement without shame. What took you away from your task?"
        maxWidth="md"
      >
        <form onSubmit={handleLogInterruptionSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-2">
              Reason for Leaving:
            </label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                { id: 'genuine_break' as const, label: 'Genuine Break / Rest' },
                { id: 'needed_info' as const, label: 'Needed Information' },
                { id: 'needed_asset' as const, label: 'Needed Asset / File' },
                { id: 'instagram' as const, label: 'Instagram / Doomscroll' },
                { id: 'youtube' as const, label: 'YouTube / Video rabbit hole' },
                { id: 'whatsapp' as const, label: 'WhatsApp / Chat' },
                { id: 'ai' as const, label: 'AI Prompt Rabbit Hole' },
                { id: 'random_research' as const, label: 'Random Research' },
                { id: 'new_idea' as const, label: 'New Project Idea' },
                { id: 'other' as const, label: 'Other' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedDistraction(item.id)}
                  className={`p-2.5 rounded-lg border text-left font-medium transition-colors ${
                    selectedDistraction === item.id
                      ? 'bg-accent/15 border-accent text-accent font-bold'
                      : 'bg-bg-primary border-border-subtle text-fg-secondary hover:text-fg-primary'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
              Estimated Duration Away (Minutes)
            </label>
            <input
              type="number"
              min={1}
              max={180}
              value={distractionMinutes}
              onChange={(e) => setDistractionMinutes(Number(e.target.value))}
              className="commander-input font-mono text-xs"
              required
            />
          </div>

          {selectedDistraction === 'other' && (
            <div>
              <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
                Specify Reason
              </label>
              <input
                type="text"
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                placeholder="What happened?"
                className="commander-input text-xs"
              />
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border-subtle">
            <button
              type="button"
              onClick={() => setIsInterruptionModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              <span>Record & Continue</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Blocked Modal */}
      <Modal
        isOpen={isBlockedModalOpen}
        onClose={() => setIsBlockedModalOpen(false)}
        title="Declare Work Blocked"
        subtitle="This will pause this session and mark the task blocked."
        maxWidth="md"
      >
        <div className="space-y-4">
          <div>
            <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
              What is preventing progress?
            </label>
            <textarea
              value={blockerNote}
              onChange={(e) => setBlockerNote(e.target.value)}
              placeholder="State the blocker..."
              rows={3}
              className="commander-input resize-none"
              autoFocus
            />
          </div>
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border-subtle">
            <button
              type="button"
              onClick={() => setIsBlockedModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleBlockTask}
              disabled={!blockerNote.trim()}
              className="btn-danger"
            >
              <span>Stop & Mark Blocked</span>
            </button>
          </div>
        </div>
      </Modal>

      {/* Session Completion Summary Modal */}
      <Modal
        isOpen={isCompletionModalOpen}
        onClose={() => {
          setIsCompletionModalOpen(false);
          onNavigate('now');
        }}
        title="Session Completed!"
        subtitle="Great execution discipline. Here is your session breakdown."
        maxWidth="md"
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-bg-primary border border-emerald-500/30 text-center space-y-1">
            <span className="text-[10px] font-mono uppercase text-fg-muted font-bold">Total Focused Work</span>
            <div className="text-3xl font-black font-mono text-emerald-400">
              {completedSessionStats?.totalMinutes || 0} Minutes
            </div>
          </div>

          {completedSessionStats && completedSessionStats.distractionBreakdown.length > 0 && (
            <div className="space-y-2">
              <span className="text-xs font-mono font-bold uppercase text-fg-muted block">
                Distractions Logged:
              </span>
              <div className="space-y-1">
                {completedSessionStats.distractionBreakdown.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-bg-primary border border-border-subtle"
                  >
                    <span className="capitalize text-fg-secondary">{item.category}</span>
                    <span className="font-mono font-bold text-amber-400">{item.minutes}m</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2 pt-3 border-t border-border-subtle">
            <button
              type="button"
              onClick={() => {
                setIsCompletionModalOpen(false);
                onNavigate('now');
              }}
              className="btn-primary w-full"
            >
              <span>Choose Next Physical Action</span>
              <ArrowRight size={15} />
            </button>
            <button
              type="button"
              onClick={() => {
                setIsCompletionModalOpen(false);
                onNavigate('ship');
              }}
              className="btn-secondary w-full text-xs font-mono"
            >
              <span>Go to Ship System</span>
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
