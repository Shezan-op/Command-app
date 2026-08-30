import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  BookOpen,
  Play,
  CheckCircle2,
  ExternalLink,
  Plus,
  Trash2,
  ArrowRight,
  Brain,
  Hammer,
  Eye,
} from 'lucide-react';
import { db } from '@/db/db';
import { broadcastSync } from '@/db/syncChannel';
import { showToast } from '@/hooks/useToast';
import { playCompleteChime } from '@/services/soundEffects';
import { Modal } from '@/components/common/Modal';
import { Badge } from '@/components/common/Badge';
import { EmptyState } from '@/components/common/EmptyState';
import type { LearningItem, ScreenId } from '@/types';

interface LearningScreenProps {
  onNavigate: (screen: ScreenId) => void;
  onStartSession: (params: {
    taskTitle: string;
    nextPhysicalAction: string;
    targetDurationMinutes?: number;
  }) => void;
}

export const LearningScreen: React.FC<LearningScreenProps> = ({
  onNavigate,
  onStartSession,
}) => {
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [provingItem, setProvingItem] = useState<LearningItem | null>(null);

  // New Item Form
  const [topic, setTopic] = useState('');
  const [resourceTitle, setResourceTitle] = useState('');
  const [resourceUrl, setResourceUrl] = useState('');
  const [currentLesson, setCurrentLesson] = useState('');
  const [nextAction, setNextAction] = useState('');
  const [expectedOutput, setExpectedOutput] = useState('');

  // Proof form (Recall + Build)
  const [recallText, setRecallText] = useState('');
  const [buildProofText, setBuildProofText] = useState('');

  const learningItems = useLiveQuery(async () => {
    return await db.learningItems.reverse().sortBy('createdAt');
  }, []);

  const handleCreateLearningItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() || !nextAction.trim() || !expectedOutput.trim()) {
      showToast('Topic, Next Action, and Expected Output are required.', 'warning');
      return;
    }

    const now = new Date().toISOString();
    const newItem: LearningItem = {
      id: `learn_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      topic: topic.trim(),
      resourceTitle: resourceTitle.trim() || topic.trim(),
      resourceUrl: resourceUrl.trim() || undefined,
      currentLesson: currentLesson.trim() || 'Lesson 1',
      nextAction: nextAction.trim(),
      expectedOutput: expectedOutput.trim(),
      status: 'active',
      createdAt: now,
      updatedAt: now,
    };

    await db.learningItems.put(newItem);
    broadcastSync('DB_MUTATION', 'learningItems');
    showToast('Learning item created. Output-driven learning active!', 'success');

    setTopic('');
    setResourceTitle('');
    setResourceUrl('');
    setCurrentLesson('');
    setNextAction('');
    setExpectedOutput('');
    setIsNewModalOpen(false);
  };

  const handleStartWatchSession = (item: LearningItem) => {
    onStartSession({
      taskTitle: `Learn: ${item.topic} (${item.currentLesson})`,
      nextPhysicalAction: item.nextAction,
      targetDurationMinutes: 25,
    });
    onNavigate('work');
  };

  const handleMarkWatched = async (item: LearningItem) => {
    const now = new Date().toISOString();
    await db.learningItems.update(item.id, {
      status: 'recall_pending',
      updatedAt: now,
    });
    broadcastSync('DB_MUTATION', 'learningItems');
    showToast('Video/Lecture watched. Now prove understanding with Recall & Output!', 'info');

    setProvingItem({ ...item, status: 'recall_pending' });
    setRecallText('');
    setBuildProofText('');
  };

  const handleSubmitProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!provingItem || !recallText.trim() || !buildProofText.trim()) {
      showToast('Both Active Recall and Build Output Proof are required.', 'warning');
      return;
    }

    const now = new Date().toISOString();
    await db.learningItems.update(provingItem.id, {
      status: 'completed',
      recallNotes: recallText.trim(),
      buildProof: buildProofText.trim(),
      completedAt: now,
      updatedAt: now,
    });

    broadcastSync('DB_MUTATION', 'learningItems');
    playCompleteChime();
    showToast('PROOF PASSED! Learning item successfully mastered and recorded.', 'success');
    setProvingItem(null);
  };

  const handleDeleteItem = async (id: string) => {
    await db.learningItems.delete(id);
    broadcastSync('DB_MUTATION', 'learningItems');
    showToast('Learning item removed.', 'info');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-150">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-bg-secondary border border-border-subtle p-5 rounded-xl">
        <div>
          <div className="flex items-center gap-2 text-accent font-mono text-xs font-bold uppercase tracking-wider mb-1">
            <BookOpen size={14} />
            <span>OUTPUT-DRIVEN LEARNING OS</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-fg-primary tracking-tight">
            Learning Tracker
          </h1>
          <p className="text-xs sm:text-sm text-fg-secondary mt-1">
            Watching tutorials is not learning. Four-step protocol: WATCH → RECALL → BUILD PROOF → PASS.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsNewModalOpen(true)}
          className="btn-primary shrink-0"
        >
          <Plus size={16} />
          <span>New Learning Item</span>
        </button>
      </div>

      {/* Items List */}
      {!learningItems || learningItems.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No Learning Items Active"
          description="Whenever you start a book, tutorial, or course, register it here with an expected physical output."
          actionLabel="Add Learning Item"
          onAction={() => setIsNewModalOpen(true)}
        />
      ) : (
        <div className="space-y-4">
          {learningItems.map((item) => {
            const isCompleted = item.status === 'completed';
            const isRecallPending = item.status === 'recall_pending';

            return (
              <div
                key={item.id}
                className={`commander-card space-y-4 border-border-subtle transition-all ${
                  isCompleted
                    ? 'border-emerald-500/30 bg-emerald-950/10'
                    : isRecallPending
                    ? 'border-accent/40 bg-accent/5'
                    : 'hover:border-border-strong'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border-subtle/70 pb-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          isCompleted
                            ? 'success'
                            : isRecallPending
                            ? 'warning'
                            : 'accent'
                        }
                      >
                        {isCompleted
                          ? 'PASSED & MASTERED'
                          : isRecallPending
                          ? 'PROOF PENDING'
                          : 'IN PROGRESS'}
                      </Badge>
                      <span className="text-xs font-mono text-fg-muted font-bold">
                        {item.topic}
                      </span>
                    </div>

                    <h3 className="text-base sm:text-lg font-bold text-fg-primary tracking-tight">
                      {item.resourceTitle}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2">
                    {item.resourceUrl && (
                      <a
                        href={item.resourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-secondary !p-2 !text-xs"
                        title="Open Resource URL"
                      >
                        <ExternalLink size={13} />
                      </a>
                    )}
                    <button
                      onClick={() => handleDeleteItem(item.id)}
                      className="p-1.5 text-fg-muted hover:text-red-400 rounded transition-colors"
                      aria-label="Delete learning item"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                {/* Lesson & Next Physical Action */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-bg-primary border border-border-subtle space-y-1">
                    <span className="text-[10px] font-mono uppercase text-fg-muted font-bold block">
                      Current Lesson & Action
                    </span>
                    <p className="text-fg-primary font-bold font-mono">{item.currentLesson}</p>
                    <p className="text-fg-secondary">{item.nextAction}</p>
                  </div>

                  <div className="p-3 rounded-lg bg-bg-primary border border-accent/20 space-y-1">
                    <span className="text-[10px] font-mono uppercase text-accent font-bold block">
                      Mandatory Expected Output
                    </span>
                    <p className="text-fg-primary font-bold font-mono">{item.expectedOutput}</p>
                  </div>
                </div>

                {/* 4-Step Flow Action Controls */}
                <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle/50">
                  <div className="flex items-center gap-2 text-xs font-mono text-fg-muted">
                    <span className={item.status === 'active' ? 'text-accent font-bold' : ''}>
                      1. Watch
                    </span>
                    <span>→</span>
                    <span className={isRecallPending ? 'text-amber-400 font-bold' : ''}>
                      2. Recall
                    </span>
                    <span>→</span>
                    <span className={isRecallPending ? 'text-amber-400 font-bold' : ''}>
                      3. Build Proof
                    </span>
                    <span>→</span>
                    <span className={isCompleted ? 'text-emerald-400 font-bold' : ''}>
                      4. Pass
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {!isCompleted && !isRecallPending && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleStartWatchSession(item)}
                          className="btn-secondary !py-1.5 !px-3 !text-xs font-mono"
                        >
                          <Play size={12} />
                          <span>Watch Session</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleMarkWatched(item)}
                          className="btn-primary !py-1.5 !px-3 !text-xs font-mono"
                        >
                          <Eye size={12} />
                          <span>I WATCHED IT</span>
                        </button>
                      </>
                    )}

                    {isRecallPending && (
                      <button
                        type="button"
                        onClick={() => {
                          setProvingItem(item);
                          setRecallText('');
                          setBuildProofText('');
                        }}
                        className="btn-primary !py-1.5 !px-4 !text-xs font-mono bg-amber-500 hover:bg-amber-600 text-bg-primary uppercase"
                      >
                        <Hammer size={13} />
                        <span>NOW PROVE IT</span>
                      </button>
                    )}

                    {isCompleted && (
                      <span className="text-xs font-mono text-emerald-400 font-bold flex items-center gap-1">
                        <CheckCircle2 size={13} />
                        <span>Completed on {new Date(item.completedAt || item.updatedAt).toLocaleDateString()}</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Submitted Proof Notes if completed */}
                {isCompleted && item.recallNotes && (
                  <div className="p-3 rounded-lg bg-bg-primary/80 border border-emerald-500/20 text-xs space-y-1.5">
                    <span className="font-mono text-emerald-400 uppercase font-bold text-[10px] block">
                      Active Recall Summary:
                    </span>
                    <p className="text-fg-secondary font-sans leading-relaxed">{item.recallNotes}</p>
                    {item.buildProof && (
                      <>
                        <span className="font-mono text-emerald-400 uppercase font-bold text-[10px] block pt-1">
                          Build Output Proof:
                        </span>
                        <p className="text-fg-primary font-mono text-[11px] bg-bg-secondary p-2 rounded border border-border-subtle">
                          {item.buildProof}
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* New Learning Item Modal */}
      <Modal
        isOpen={isNewModalOpen}
        onClose={() => setIsNewModalOpen(false)}
        title="Add Learning Execution Item"
        subtitle="Specify what output you will build so consumption translates into real ability."
        maxWidth="md"
        hasUnsavedChanges={Boolean(topic.trim())}
      >
        <form onSubmit={handleCreateLearningItem} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
              Topic / Skill *
            </label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. TypeScript Generics or Tailwind CSS Grid"
              className="commander-input font-bold text-xs"
              required
              autoFocus
            />
          </div>

          <div>
            <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
              Resource Title & URL (Optional)
            </label>
            <div className="space-y-2">
              <input
                type="text"
                value={resourceTitle}
                onChange={(e) => setResourceTitle(e.target.value)}
                placeholder="Course / Video / Book title..."
                className="commander-input text-xs"
              />
              <input
                type="url"
                value={resourceUrl}
                onChange={(e) => setResourceUrl(e.target.value)}
                placeholder="https://..."
                className="commander-input text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
                Current Lesson
              </label>
              <input
                type="text"
                value={currentLesson}
                onChange={(e) => setCurrentLesson(e.target.value)}
                placeholder="e.g. Lesson 4: Conditional Types"
                className="commander-input text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-accent uppercase tracking-wider block mb-1.5">
                Next Action *
              </label>
              <input
                type="text"
                value={nextAction}
                onChange={(e) => setNextAction(e.target.value)}
                placeholder="e.g. Watch 10-min infer tutorial"
                className="commander-input font-mono text-xs border-accent/40"
                required
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-emerald-400 uppercase tracking-wider block mb-1.5">
              Expected Output Proof *
            </label>
            <textarea
              value={expectedOutput}
              onChange={(e) => setExpectedOutput(e.target.value)}
              placeholder="e.g. Write a small script using infer to unwrap promise types (NOT just 'understand it')"
              rows={2}
              className="commander-input text-xs resize-none font-mono"
              required
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border-subtle">
            <button
              type="button"
              onClick={() => setIsNewModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!topic.trim() || !nextAction.trim() || !expectedOutput.trim()}
              className="btn-primary"
            >
              <span>Create Item</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* "NOW PROVE IT" Proof Submission Modal */}
      <Modal
        isOpen={Boolean(provingItem)}
        onClose={() => setProvingItem(null)}
        title="Now Prove It: Active Recall & Build"
        subtitle="Passive watching is not learning. Write what you recall from memory, then submit your build output."
        maxWidth="lg"
        hasUnsavedChanges={Boolean(recallText.trim() || buildProofText.trim())}
      >
        <form onSubmit={handleSubmitProof} className="space-y-4">
          <div className="p-3.5 rounded-lg bg-bg-primary border border-accent/30 space-y-1">
            <span className="text-[10px] font-mono text-accent font-bold uppercase block">
              Required Proof Target:
            </span>
            <p className="text-xs font-bold text-fg-primary font-mono">
              {provingItem?.expectedOutput}
            </p>
          </div>

          <div>
            <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5 flex items-center gap-1.5">
              <Brain size={13} className="text-accent" />
              <span>1. Active Recall (What key concepts do you remember without looking?) *</span>
            </label>
            <textarea
              value={recallText}
              onChange={(e) => setRecallText(e.target.value)}
              placeholder="Summarize the core mechanism in your own words..."
              rows={3}
              className="commander-input text-xs resize-none"
              autoFocus
              required
            />
          </div>

          <div>
            <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5 flex items-center gap-1.5">
              <Hammer size={13} className="text-emerald-400" />
              <span>2. Build Output Proof (Code snippet, test result, or output note) *</span>
            </label>
            <textarea
              value={buildProofText}
              onChange={(e) => setBuildProofText(e.target.value)}
              placeholder="Paste the code you wrote or concrete output proof..."
              rows={4}
              className="commander-input font-mono text-xs resize-none border-emerald-500/40"
              required
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border-subtle">
            <button
              type="button"
              onClick={() => setProvingItem(null)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!recallText.trim() || !buildProofText.trim()}
              className="btn-primary"
            >
              <span>Submit Proof & Pass</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
