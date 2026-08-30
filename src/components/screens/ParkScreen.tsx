import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Lightbulb,
  Plus,
  Trash2,
  Check,
  XCircle,
  Clock,
  FolderGit2,
  Search,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { db } from '@/db/db';
import { broadcastSync } from '@/db/syncChannel';
import { showToast } from '@/hooks/useToast';
import { Modal } from '@/components/common/Modal';
import { Badge } from '@/components/common/Badge';
import { EmptyState } from '@/components/common/EmptyState';
import type { ParkedIdea, IdeaStatus, ScreenId, Project } from '@/types';

interface ParkScreenProps {
  onNavigate: (screen: ScreenId) => void;
  onSelectProject?: (projectId: string) => void;
}

export const ParkScreen: React.FC<ParkScreenProps> = ({ onNavigate }) => {
  const [filterTab, setFilterTab] = useState<'parked' | 'accepted' | 'rejected' | 'converted' | 'all'>('parked');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [isCaptureModalOpen, setIsCaptureModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newNote, setNewNote] = useState('');
  const [newContext, setNewContext] = useState('');

  // Turn into project modal
  const [convertingIdea, setConvertingIdea] = useState<ParkedIdea | null>(null);
  const [projName, setProjName] = useState('');
  const [projOutcome, setProjOutcome] = useState('');
  const [projMustHave, setProjMustHave] = useState('');
  const [projNextAction, setProjNextAction] = useState('');

  const ideas = useLiveQuery(async () => {
    return await db.ideas.reverse().sortBy('createdAt');
  }, []);

  const handleCaptureSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const now = new Date().toISOString();
    const idea: ParkedIdea = {
      id: `idea_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      title: newTitle.trim(),
      note: newNote.trim() || undefined,
      sourceContext: newContext.trim() || 'Manual Entry',
      status: 'parked',
      createdAt: now,
      updatedAt: now,
    };

    await db.ideas.put(idea);
    broadcastSync('DB_MUTATION', 'ideas');
    showToast('Idea parked. Ready for scheduled review.', 'success');
    setNewTitle('');
    setNewNote('');
    setNewContext('');
    setIsCaptureModalOpen(false);
  };

  const handleUpdateStatus = async (idea: ParkedIdea, newStatus: IdeaStatus) => {
    const now = new Date().toISOString();
    await db.ideas.update(idea.id, {
      status: newStatus,
      updatedAt: now,
    });
    broadcastSync('DB_MUTATION', 'ideas');
    const label = {
      accepted: 'Idea Accepted (Kept)',
      rejected: 'Idea Killed (Rejected)',
      parked: 'Idea Deferred (Later)',
      converted: 'Idea Converted',
    }[newStatus];
    showToast(label, 'info');
  };

  const handleDeleteIdea = async (id: string) => {
    await db.ideas.delete(id);
    broadcastSync('DB_MUTATION', 'ideas');
    showToast('Idea removed.', 'info');
  };

  const handleStartConvert = (idea: ParkedIdea) => {
    setConvertingIdea(idea);
    setProjName(idea.title);
    setProjOutcome(idea.note || '');
    setProjMustHave('');
    setProjNextAction('');
  };

  const handleConvertSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!convertingIdea || !projName.trim() || !projNextAction.trim()) {
      showToast('Project Name and Next Action are required.', 'warning');
      return;
    }

    const now = new Date().toISOString();
    const projectId = `proj_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    const newProject: Project = {
      id: projectId,
      name: projName.trim(),
      description: convertingIdea.note || '',
      desiredOutcome: projOutcome.trim() || projName.trim(),
      whyItMatters: 'Converted from high-potential parked idea.',
      mustHaveOutcomes: projMustHave
        ? projMustHave.split('\n').map((s) => s.trim()).filter(Boolean)
        : ['Deliver working MVP to production'],
      niceToHaveOutcomes: [],
      fantasyFeatures: [],
      currentPhase: 'planned',
      nextPhysicalAction: projNextAction.trim(),
      createdAt: now,
      updatedAt: now,
    };

    await db.transaction('rw', [db.projects, db.ideas], async () => {
      await db.projects.put(newProject);
      await db.ideas.update(convertingIdea.id, {
        status: 'converted',
        convertedProjectId: projectId,
        updatedAt: now,
      });
    });

    broadcastSync('DB_MUTATION', 'projects');
    showToast('Project created! Navigating to projects...', 'success');
    setConvertingIdea(null);
    onNavigate('projects');
  };

  const filteredIdeas = (ideas || []).filter((idea) => {
    if (filterTab !== 'all' && idea.status !== filterTab) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        idea.title.toLowerCase().includes(q) ||
        (idea.note && idea.note.toLowerCase().includes(q)) ||
        (idea.sourceContext && idea.sourceContext.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const pendingCount = (ideas || []).filter((i) => i.status === 'parked').length;

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-150">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-bg-secondary border border-border-subtle p-5 rounded-xl">
        <div>
          <div className="flex items-center gap-2 text-amber-400 font-mono text-xs font-bold uppercase tracking-wider mb-1">
            <Lightbulb size={14} />
            <span>DISTRACTION PARKING & IDEA TRIAGE</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-fg-primary tracking-tight">
            Parked Ideas
          </h1>
          <p className="text-xs sm:text-sm text-fg-secondary mt-1">
            New ideas are saved here to protect active work. Review them strictly to KEEP, KILL, or TURN INTO PROJECT.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsCaptureModalOpen(true)}
          className="btn-primary shrink-0"
        >
          <Plus size={16} />
          <span>Park New Idea</span>
        </button>
      </div>

      {/* Triage Tabs & Search Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border-subtle pb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'parked' as const, label: 'Pending Review', count: pendingCount },
            { id: 'accepted' as const, label: 'Kept' },
            { id: 'rejected' as const, label: 'Killed' },
            { id: 'converted' as const, label: 'Converted' },
            { id: 'all' as const, label: 'All Ideas' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterTab(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-mono transition-colors ${
                filterTab === tab.id
                  ? 'bg-accent text-bg-primary font-bold'
                  : 'bg-bg-secondary text-fg-secondary hover:text-fg-primary hover:bg-bg-tertiary'
              }`}
            >
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && tab.count > 0 && (
                <span className="ml-1.5 px-1.5 py-0.2 rounded-full bg-bg-primary text-accent text-[10px] font-bold">
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-muted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search parked thoughts..."
            className="commander-input !pl-8 !py-1.5 !text-xs"
          />
        </div>
      </div>

      {/* Ideas List */}
      {filteredIdeas.length === 0 ? (
        <EmptyState
          icon={Lightbulb}
          title={
            filterTab === 'parked'
              ? 'Zero Pending Stray Ideas'
              : 'No Ideas Found in this Category'
          }
          description="Whenever a sudden project or website idea hits you while working, park it immediately so it doesn't interrupt your flow."
          actionLabel="Park an Idea"
          onAction={() => setIsCaptureModalOpen(true)}
        />
      ) : (
        <div className="space-y-3">
          {filteredIdeas.map((idea) => {
            return (
              <div
                key={idea.id}
                className="commander-card space-y-3 border-border-subtle hover:border-border-strong transition-all"
              >
                {/* Header & Status */}
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          idea.status === 'accepted'
                            ? 'success'
                            : idea.status === 'rejected'
                            ? 'danger'
                            : idea.status === 'converted'
                            ? 'accent'
                            : 'warning'
                        }
                      >
                        {idea.status}
                      </Badge>
                      {idea.sourceContext && (
                        <span className="text-[11px] font-mono text-fg-muted">
                          Context: {idea.sourceContext}
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-fg-primary tracking-tight">
                      {idea.title}
                    </h3>
                  </div>

                  <button
                    onClick={() => handleDeleteIdea(idea.id)}
                    className="p-1 text-fg-muted hover:text-red-400 rounded transition-colors"
                    title="Delete Idea"
                    aria-label="Delete idea"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>

                {/* Note */}
                {idea.note && (
                  <p className="text-xs text-fg-secondary leading-relaxed bg-bg-primary/50 p-2.5 rounded-lg border border-border-subtle font-sans">
                    {idea.note}
                  </p>
                )}

                {/* Review Action Buttons */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border-subtle text-xs">
                  <div className="flex items-center gap-1.5">
                    {/* KEEP */}
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus(idea, 'accepted')}
                      className={`btn-secondary !px-2.5 !py-1 !text-xs ${
                        idea.status === 'accepted' ? 'border-emerald-500/50 text-emerald-400 font-bold' : ''
                      }`}
                    >
                      <Check size={13} className="text-emerald-400" />
                      <span>KEEP</span>
                    </button>

                    {/* KILL */}
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus(idea, 'rejected')}
                      className={`btn-secondary !px-2.5 !py-1 !text-xs ${
                        idea.status === 'rejected' ? 'border-red-500/50 text-red-400 font-bold' : ''
                      }`}
                    >
                      <XCircle size={13} className="text-red-400" />
                      <span>KILL</span>
                    </button>

                    {/* LATER */}
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus(idea, 'parked')}
                      className={`btn-secondary !px-2.5 !py-1 !text-xs ${
                        idea.status === 'parked' ? 'border-amber-500/50 text-amber-400 font-bold' : ''
                      }`}
                    >
                      <Clock size={13} className="text-amber-400" />
                      <span>LATER</span>
                    </button>
                  </div>

                  {/* TURN INTO PROJECT */}
                  <button
                    type="button"
                    onClick={() => handleStartConvert(idea)}
                    className="btn-primary !px-3 !py-1 !text-xs font-mono"
                  >
                    <FolderGit2 size={13} />
                    <span>TURN INTO PROJECT</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Manual Capture Modal */}
      <Modal
        isOpen={isCaptureModalOpen}
        onClose={() => setIsCaptureModalOpen(false)}
        title="Park Stray Idea"
        subtitle="Write the idea down quickly and return to execution."
        maxWidth="md"
        hasUnsavedChanges={Boolean(newTitle.trim())}
      >
        <form onSubmit={handleCaptureSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
              Idea Title *
            </label>
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. Chrome extension for one-click reference extraction..."
              className="commander-input font-medium"
              autoFocus
              required
            />
          </div>

          <div>
            <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
              Notes / Key Concept
            </label>
            <textarea
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder="Key technical details or why this matters..."
              rows={3}
              className="commander-input resize-none"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
              Context / Origin
            </label>
            <input
              type="text"
              value={newContext}
              onChange={(e) => setNewContext(e.target.value)}
              placeholder="e.g. Brainstorming while working on Portfolio hero"
              className="commander-input text-xs"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border-subtle">
            <button
              type="button"
              onClick={() => setIsCaptureModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!newTitle.trim()}
              className="btn-primary"
            >
              <span>Save to Park</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Convert to Project Modal */}
      <Modal
        isOpen={Boolean(convertingIdea)}
        onClose={() => setConvertingIdea(null)}
        title="Convert Idea to Structured Project"
        subtitle="Guard against perfectionism: define clear must-haves and an immediate next physical action."
        maxWidth="lg"
      >
        <form onSubmit={handleConvertSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
              Project Name *
            </label>
            <input
              type="text"
              value={projName}
              onChange={(e) => setProjName(e.target.value)}
              className="commander-input font-bold"
              required
            />
          </div>

          <div>
            <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
              Desired Outcome (Completion Target)
            </label>
            <input
              type="text"
              value={projOutcome}
              onChange={(e) => setProjOutcome(e.target.value)}
              placeholder="e.g. Working CLI published to npm and tested on Linux/Mac"
              className="commander-input"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
              Must-Have Outcomes (1 per line - what defines MVP success?)
            </label>
            <textarea
              value={projMustHave}
              onChange={(e) => setProjMustHave(e.target.value)}
              placeholder="CLI parses command args&#10;Outputs compressed SVG&#10;Zero external runtime dependencies"
              rows={3}
              className="commander-input font-mono text-xs resize-none"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-accent uppercase tracking-wider block mb-1.5 flex items-center gap-1.5">
              <Sparkles size={13} />
              <span>Next Physical Action (CRITICAL) *</span>
            </label>
            <input
              type="text"
              value={projNextAction}
              onChange={(e) => setProjNextAction(e.target.value)}
              placeholder="e.g. Run npx create-vite and set up package structure"
              className="commander-input font-mono text-xs border-accent/40"
              required
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-border-subtle">
            <button
              type="button"
              onClick={() => setConvertingIdea(null)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!projName.trim() || !projNextAction.trim()}
              className="btn-primary"
            >
              <span>Create Project & Initialize</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
