import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  FolderGit2,
  Plus,
  Skull,
  Play,
  ArrowRight,
  Sparkles,
  Search,
} from 'lucide-react';
import { db } from '@/db/db';
import { broadcastSync } from '@/db/syncChannel';
import { showToast } from '@/hooks/useToast';
import { Modal } from '@/components/common/Modal';
import { Badge } from '@/components/common/Badge';
import { EmptyState } from '@/components/common/EmptyState';
import type { Project, ProjectPhase, ScreenId } from '@/types';

interface ProjectsScreenProps {
  onNavigate?: (screen: ScreenId) => void;
  onSelectProject: (projectId: string) => void;
  onStartSession: (params: {
    taskTitle: string;
    nextPhysicalAction: string;
    targetDurationMinutes?: number;
    projectId?: string;
    projectName?: string;
  }) => void;
}

export const ProjectsScreen: React.FC<ProjectsScreenProps> = ({
  onSelectProject,
  onStartSession,
}) => {
  const [phaseFilter, setPhaseFilter] = useState<ProjectPhase | 'all' | 'graveyard'>('active');
  const [searchQuery, setSearchQuery] = useState('');

  // New Project Modal
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [desiredOutcome, setDesiredOutcome] = useState('');
  const [whyItMatters, setWhyItMatters] = useState('');
  const [mustHaves, setMustHaves] = useState('');
  const [niceToHaves, setNiceToHaves] = useState('');
  const [fantasyFeatures, setFantasyFeatures] = useState('');
  const [nextPhysicalAction, setNextPhysicalAction] = useState('');

  const projects = useLiveQuery(async () => {
    return await db.projects.reverse().sortBy('createdAt');
  }, []);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !nextPhysicalAction.trim()) {
      showToast('Project Name and Next Physical Action are required.', 'warning');
      return;
    }

    const now = new Date().toISOString();
    const newProject: Project = {
      id: `proj_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: name.trim(),
      description: desiredOutcome.trim(),
      desiredOutcome: desiredOutcome.trim() || name.trim(),
      whyItMatters: whyItMatters.trim() || 'Core execution milestone.',
      mustHaveOutcomes: mustHaves
        ? mustHaves.split('\n').map((s) => s.trim()).filter(Boolean)
        : ['Working MVP published to production'],
      niceToHaveOutcomes: niceToHaves
        ? niceToHaves.split('\n').map((s) => s.trim()).filter(Boolean)
        : [],
      fantasyFeatures: fantasyFeatures
        ? fantasyFeatures.split('\n').map((s) => s.trim()).filter(Boolean)
        : [],
      currentPhase: 'active',
      nextPhysicalAction: nextPhysicalAction.trim(),
      createdAt: now,
      updatedAt: now,
    };

    await db.projects.put(newProject);
    broadcastSync('DB_MUTATION', 'projects');
    showToast('Project created! Vision control active.', 'success');

    setName('');
    setDesiredOutcome('');
    setWhyItMatters('');
    setMustHaves('');
    setNiceToHaves('');
    setFantasyFeatures('');
    setNextPhysicalAction('');
    setIsNewModalOpen(false);
  };

  const filteredProjects = (projects || []).filter((p) => {
    if (phaseFilter === 'graveyard') {
      return p.currentPhase === 'dead';
    }
    if (phaseFilter !== 'all') {
      if (p.currentPhase === 'dead') return false;
      return p.currentPhase === phaseFilter;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.desiredOutcome.toLowerCase().includes(q) ||
        p.nextPhysicalAction.toLowerCase().includes(q)
      );
    }
    return p.currentPhase !== 'dead';
  });

  const graveyardCount = (projects || []).filter((p) => p.currentPhase === 'dead').length;
  const activeCount = (projects || []).filter((p) => p.currentPhase === 'active').length;

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-150">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-bg-secondary border border-border-subtle p-5 rounded-xl">
        <div>
          <div className="flex items-center gap-2 text-accent font-mono text-xs font-bold uppercase tracking-wider mb-1">
            <FolderGit2 size={14} />
            <span>VISION CONTROL & EXECUTION PHASES</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-fg-primary tracking-tight">
            Projects & Vision
          </h1>
          <p className="text-xs sm:text-sm text-fg-secondary mt-1">
            Distinguish Must-Have essentials from Fantasy scope. Defend against project abandonment.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsNewModalOpen(true)}
          className="btn-primary shrink-0"
        >
          <Plus size={16} />
          <span>New Project</span>
        </button>
      </div>

      {/* Phase Filter Tabs & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border-subtle pb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'active' as const, label: 'Active', count: activeCount },
            { id: 'planned' as const, label: 'Planned' },
            { id: 'review' as const, label: 'Review' },
            { id: 'ready_to_ship' as const, label: 'Ready to Ship' },
            { id: 'shipped' as const, label: 'Shipped' },
            { id: 'all' as const, label: 'All Projects' },
            { id: 'graveyard' as const, label: 'Graveyard', count: graveyardCount, isGraveyard: true },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setPhaseFilter(tab.id as ProjectPhase | 'all' | 'graveyard')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-mono transition-colors ${
                phaseFilter === tab.id
                  ? tab.isGraveyard
                    ? 'bg-red-500 text-bg-primary font-bold'
                    : 'bg-accent text-bg-primary font-bold'
                  : 'bg-bg-secondary text-fg-secondary hover:text-fg-primary hover:bg-bg-tertiary'
              }`}
            >
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && tab.count > 0 && (
                <span className="ml-1.5 px-1.5 py-0.2 rounded-full bg-bg-primary text-fg-primary text-[10px] font-bold">
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-60">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-muted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search projects..."
            className="commander-input !pl-8 !py-1.5 !text-xs"
          />
        </div>
      </div>

      {/* Projects Grid / List */}
      {filteredProjects.length === 0 ? (
        <EmptyState
          icon={FolderGit2}
          title={
            phaseFilter === 'graveyard'
              ? 'No Killed Projects in Graveyard'
              : 'No Projects Found in this Phase'
          }
          description="Projects hold your scoped Must-Haves, Nice-to-Haves, and Fantasy lists to keep you laser-focused on shipping."
          actionLabel="Create New Project"
          onAction={() => setIsNewModalOpen(true)}
        />
      ) : (
        <div className="space-y-4">
          {filteredProjects.map((project) => {
            const isDead = project.currentPhase === 'dead';
            const isShipped = project.currentPhase === 'shipped';

            return (
              <div
                key={project.id}
                className={`commander-card space-y-4 transition-all ${
                  isDead
                    ? 'border-red-500/30 bg-red-950/10'
                    : isShipped
                    ? 'border-emerald-500/30 bg-emerald-950/10'
                    : 'hover:border-border-strong'
                }`}
              >
                {/* Top Row: Phase badge & title */}
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          isDead
                            ? 'danger'
                            : isShipped
                            ? 'success'
                            : project.currentPhase === 'ready_to_ship'
                            ? 'warning'
                            : 'accent'
                        }
                      >
                        {project.currentPhase.replace('_', ' ')}
                      </Badge>
                      <span className="text-[11px] font-mono text-fg-muted">
                        Updated {new Date(project.updatedAt).toLocaleDateString()}
                      </span>
                    </div>

                    <h3
                      onClick={() => onSelectProject(project.id)}
                      className="text-base sm:text-lg font-bold text-fg-primary tracking-tight cursor-pointer hover:text-accent transition-colors"
                    >
                      {project.name}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectProject(project.id)}
                    className="btn-secondary !px-3 !py-1.5 !text-xs font-mono"
                  >
                    <span>View Vision & Tasks</span>
                    <ArrowRight size={13} />
                  </button>
                </div>

                {/* Desired Outcome */}
                {project.desiredOutcome && (
                  <p className="text-xs text-fg-secondary leading-relaxed font-sans">
                    <strong className="text-fg-muted font-mono font-normal">Target: </strong>
                    {project.desiredOutcome}
                  </p>
                )}

                {/* Scopes Mini-Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs pt-1">
                  <div className="p-2.5 rounded-lg bg-bg-primary border border-emerald-500/20">
                    <span className="text-[10px] font-mono font-bold uppercase text-emerald-400 block mb-1">
                      Must-Have ({project.mustHaveOutcomes.length})
                    </span>
                    <p className="text-fg-muted text-[11px] truncate">
                      {project.mustHaveOutcomes[0] || 'Core MVP working'}
                    </p>
                  </div>

                  <div className="p-2.5 rounded-lg bg-bg-primary border border-border-subtle">
                    <span className="text-[10px] font-mono font-bold uppercase text-fg-muted block mb-1">
                      Nice-to-Have ({project.niceToHaveOutcomes?.length || 0})
                    </span>
                    <p className="text-fg-muted text-[11px] truncate">
                      {project.niceToHaveOutcomes?.[0] || 'None defined'}
                    </p>
                  </div>

                  <div className="p-2.5 rounded-lg bg-bg-primary border border-purple-500/20">
                    <span className="text-[10px] font-mono font-bold uppercase text-purple-400 block mb-1">
                      Fantasy ({project.fantasyFeatures?.length || 0})
                    </span>
                    <p className="text-fg-muted text-[11px] truncate">
                      {project.fantasyFeatures?.[0] || 'None (prevented)'}
                    </p>
                  </div>
                </div>

                {/* Next Physical Action Bar */}
                {!isDead && !isShipped && project.nextPhysicalAction && (
                  <div className="p-3 rounded-lg bg-bg-primary border border-accent/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <span className="text-[10px] font-mono font-bold uppercase text-accent tracking-wider block">
                        Next Physical Action
                      </span>
                      <p className="text-xs font-bold text-fg-primary font-mono">
                        {project.nextPhysicalAction}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onStartSession({
                          taskTitle: `${project.name}: Next Action`,
                          nextPhysicalAction: project.nextPhysicalAction,
                          targetDurationMinutes: 25,
                          projectId: project.id,
                          projectName: project.name,
                        })
                      }
                      className="btn-primary !py-1.5 !px-3 !text-xs shrink-0 font-mono"
                    >
                      <Play size={12} className="fill-bg-primary" />
                      <span>START</span>
                    </button>
                  </div>
                )}

                {/* Graveyard Rationale if dead */}
                {isDead && (
                  <div className="p-3 rounded-lg bg-red-950/30 border border-red-500/30 text-xs font-mono text-red-300 space-y-1">
                    <div className="flex items-center gap-1.5 font-bold uppercase">
                      <Skull size={13} />
                      <span>Graveyard Kill Reason: {project.graveyardReason?.replace('_', ' ')}</span>
                    </div>
                    {project.graveyardNote && <p className="font-sans text-fg-muted">{project.graveyardNote}</p>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* New Project Modal */}
      <Modal
        isOpen={isNewModalOpen}
        onClose={() => setIsNewModalOpen(false)}
        title="Create New Project"
        subtitle="Establish clear scope boundaries so you finish instead of endless expanding."
        maxWidth="lg"
        hasUnsavedChanges={Boolean(name.trim())}
      >
        <form onSubmit={handleCreateProject} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
              Project Name *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Personal Portfolio v3"
              className="commander-input font-bold"
              required
              autoFocus
            />
          </div>

          <div>
            <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
              Desired Outcome (What does completion look like?) *
            </label>
            <input
              type="text"
              value={desiredOutcome}
              onChange={(e) => setDesiredOutcome(e.target.value)}
              placeholder="e.g. Hero, 3 case studies, and contact link live on domain"
              className="commander-input"
              required
            />
          </div>

          <div>
            <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
              Why Does This Matter? (Why should you finish it?)
            </label>
            <input
              type="text"
              value={whyItMatters}
              onChange={(e) => setWhyItMatters(e.target.value)}
              placeholder="e.g. Demonstrates real execution to high-paying clients"
              className="commander-input text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-bold text-emerald-400 uppercase tracking-wider block mb-1">
                Must-Have (1/line) *
              </label>
              <textarea
                value={mustHaves}
                onChange={(e) => setMustHaves(e.target.value)}
                placeholder="Mobile hero works&#10;Contact button works"
                rows={3}
                className="commander-input text-xs resize-none font-mono"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-fg-muted uppercase tracking-wider block mb-1">
                Nice-to-Have (1/line)
              </label>
              <textarea
                value={niceToHaves}
                onChange={(e) => setNiceToHaves(e.target.value)}
                placeholder="Dark mode toggle&#10;Subtle sound effects"
                rows={3}
                className="commander-input text-xs resize-none font-mono"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-purple-400 uppercase tracking-wider block mb-1">
                Fantasy Features (1/line)
              </label>
              <textarea
                value={fantasyFeatures}
                onChange={(e) => setFantasyFeatures(e.target.value)}
                placeholder="3D WebGL particle simulator"
                rows={3}
                className="commander-input text-xs resize-none font-mono"
              />
            </div>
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
              placeholder="e.g. Run npx create-vite and scaffold components"
              className="commander-input font-mono text-xs border-accent/40"
              required
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-border-subtle">
            <button
              type="button"
              onClick={() => setIsNewModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name.trim() || !nextPhysicalAction.trim()}
              className="btn-primary"
            >
              <span>Create & Launch Project</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
