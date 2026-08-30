import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Ship,
  CheckCircle2,
  AlertTriangle,
  Share2,
  Send,
  Plus,
} from 'lucide-react';
import { db } from '@/db/db';
import { broadcastSync } from '@/db/syncChannel';
import { showToast } from '@/hooks/useToast';
import { validatePolishReason } from '@/services/polishingDefense';
import { playShipFanfare } from '@/services/soundEffects';
import { Modal } from '@/components/common/Modal';
import { Badge } from '@/components/common/Badge';
import { EmptyState } from '@/components/common/EmptyState';
import type {
  ContentItem,
  ShipRecord,
  ContentStatus,
  ScreenId,
} from '@/types';

interface ShipScreenProps {
  onNavigate: (screen: ScreenId) => void;
  onSelectProject: (projectId: string) => void;
}

const DEFAULT_SHIP_CHECKLIST = [
  'Core function works',
  'Required content exists',
  'Major bugs fixed',
  'Mobile checked (320px+ viewport)',
  'Desktop checked',
  'Final asset exported / deployed',
  'Delivery location ready',
  'Publish / delivery action identified',
];

export const ShipScreen: React.FC<ShipScreenProps> = ({ onNavigate, onSelectProject }) => {
  const [activeTab, setActiveTab] = useState<'projects' | 'content' | 'log'>('projects');

  // Ready to Ship project states
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [completedChecks, setCompletedChecks] = useState<Set<string>>(new Set());
  const [shipDestination, setShipDestination] = useState('');
  const [shipNotes, setShipNotes] = useState('');
  const [whatWasShipped, setWhatWasShipped] = useState('');

  // Polishing Defense Modal
  const [isPolishModalOpen, setIsPolishModalOpen] = useState(false);
  const [polishReason, setPolishReason] = useState('');
  const [polishFeedback, setPolishFeedback] = useState<string | null>(null);

  // Content Workflow states
  const [isNewContentModalOpen, setIsNewContentModalOpen] = useState(false);
  const [contentTitle, setContentTitle] = useState('');
  const [contentFormat, setContentFormat] = useState<ContentItem['format']>('post');
  const [contentPlatform, setContentPlatform] = useState('Twitter / X');
  const [contentNotes, setContentNotes] = useState('');

  // Content "Post Later" Defense Modal
  const [delayingContent, setDelayingContent] = useState<ContentItem | null>(null);
  const [scheduledDate, setScheduledDate] = useState('');
  const [delayReason, setDelayReason] = useState('');

  const readyProjects = useLiveQuery(async () => {
    return await db.projects.filter((p) => p.currentPhase === 'ready_to_ship' || p.currentPhase === 'review').toArray();
  }, []);

  const shipRecords = useLiveQuery(async () => {
    return await db.shipRecords.reverse().sortBy('shippedAt');
  }, []);

  const contentItems = useLiveQuery(async () => {
    return await db.contentItems.reverse().sortBy('createdAt');
  }, []);

  const activeProject =
    readyProjects?.find((p) => p.id === selectedProjectId) || readyProjects?.[0] || null;

  const handleToggleCheck = (checkItem: string) => {
    setCompletedChecks((prev) => {
      const next = new Set(prev);
      if (next.has(checkItem)) {
        next.delete(checkItem);
      } else {
        next.add(checkItem);
      }
      return next;
    });
  };

  const isAllChecklistComplete =
    DEFAULT_SHIP_CHECKLIST.every((c) => completedChecks.has(c));

  const handleShipProject = async () => {
    if (!activeProject || !whatWasShipped.trim()) {
      showToast('Please specify what was shipped.', 'warning');
      return;
    }

    const now = new Date().toISOString();
    const shipRecord: ShipRecord = {
      id: `ship_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      projectId: activeProject.id,
      projectName: activeProject.name,
      whatWasShipped: whatWasShipped.trim(),
      destination: shipDestination.trim() || 'Production Deployment',
      notes: shipNotes.trim() || undefined,
      shippedAt: now,
      checklistCompleted: Array.from(completedChecks),
    };

    await db.transaction('rw', [db.projects, db.shipRecords], async () => {
      await db.shipRecords.put(shipRecord);
      await db.projects.update(activeProject.id, {
        currentPhase: 'shipped',
        shippedAt: now,
        updatedAt: now,
      });
    });

    broadcastSync('DB_MUTATION', 'shipRecords');
    playShipFanfare();
    showToast(`SHIPPED! ${activeProject.name} is officially live!`, 'success', 5000);

    setWhatWasShipped('');
    setShipDestination('');
    setShipNotes('');
    setCompletedChecks(new Set());
    setActiveTab('log');
  };

  const handleAttemptPolish = () => {
    setPolishReason('');
    setPolishFeedback(null);
    setIsPolishModalOpen(true);
  };

  const handleConfirmPolish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject) return;

    const validation = validatePolishReason(polishReason);
    if (!validation.isValid) {
      setPolishFeedback(validation.feedback);
      return;
    }

    // Objective defect confirmed: allow moving back to active building
    const now = new Date().toISOString();
    await db.projects.update(activeProject.id, {
      currentPhase: 'active',
      nextPhysicalAction: `Fix objective defect: ${polishReason.trim()}`,
      updatedAt: now,
    });

    broadcastSync('DB_MUTATION', 'projects');
    showToast('Objective defect accepted. Back to active work.', 'info');
    setIsPolishModalOpen(false);
    onSelectProject(activeProject.id);
  };

  // Content workflow actions
  const handleCreateContent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contentTitle.trim()) return;

    const now = new Date().toISOString();
    const newItem: ContentItem = {
      id: `content_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      title: contentTitle.trim(),
      format: contentFormat,
      status: 'draft',
      targetPlatform: contentPlatform.trim(),
      notes: contentNotes.trim() || undefined,
      createdAt: now,
      updatedAt: now,
    };

    await db.contentItems.put(newItem);
    broadcastSync('DB_MUTATION', 'contentItems');
    showToast('Content draft created.', 'success');
    setContentTitle('');
    setContentNotes('');
    setIsNewContentModalOpen(false);
  };

  const handleUpdateContentStatus = async (item: ContentItem, newStatus: ContentStatus) => {
    const now = new Date().toISOString();

    // If attempting to delay a 'ready' item, enforce "Post Later" defense
    if (item.status === 'ready' && newStatus !== 'published') {
      setDelayingContent(item);
      setScheduledDate('');
      setDelayReason('');
      return;
    }

    await db.contentItems.update(item.id, {
      status: newStatus,
      publishedDate: newStatus === 'published' ? now : undefined,
      updatedAt: now,
    });

    broadcastSync('DB_MUTATION', 'contentItems');
    if (newStatus === 'published') {
      playShipFanfare();
      showToast('Content Published! No hoarding in drafts.', 'success');
    }
  };

  const handleSaveContentDelayDefense = async () => {
    if (!delayingContent) return;
    if (!scheduledDate.trim() && !delayReason.trim()) {
      showToast('Provide either a scheduled timestamp or a delay reason.', 'warning');
      return;
    }

    const now = new Date().toISOString();
    await db.contentItems.update(delayingContent.id, {
      status: scheduledDate ? 'scheduled' : 'editing',
      scheduledDate: scheduledDate || undefined,
      delayReason: delayReason || undefined,
      updatedAt: now,
    });

    broadcastSync('DB_MUTATION', 'contentItems');
    showToast('Delay rationale recorded.', 'info');
    setDelayingContent(null);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-150">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-bg-secondary border border-border-subtle p-5 rounded-xl">
        <div>
          <div className="flex items-center gap-2 text-emerald-400 font-mono text-xs font-bold uppercase tracking-wider mb-1">
            <Ship size={14} />
            <span>SHIPPING SYSTEM & POLISHING DEFENSE</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-fg-primary tracking-tight">
            Ship It.
          </h1>
          <p className="text-xs sm:text-sm text-fg-secondary mt-1">
            Building is not shipping. Complete the release checklist, overcome perfectionism, and push it live.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'content' && (
            <button
              type="button"
              onClick={() => setIsNewContentModalOpen(true)}
              className="btn-primary shrink-0"
            >
              <Plus size={16} />
              <span>New Content Piece</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-border-subtle pb-2">
        <button
          onClick={() => setActiveTab('projects')}
          className={`px-4 py-2 rounded-lg text-xs font-mono font-bold transition-colors ${
            activeTab === 'projects'
              ? 'bg-accent text-bg-primary'
              : 'bg-bg-secondary text-fg-secondary hover:text-fg-primary'
          }`}
        >
          Project Release ({readyProjects?.length || 0})
        </button>

        <button
          onClick={() => setActiveTab('content')}
          className={`px-4 py-2 rounded-lg text-xs font-mono font-bold transition-colors ${
            activeTab === 'content'
              ? 'bg-accent text-bg-primary'
              : 'bg-bg-secondary text-fg-secondary hover:text-fg-primary'
          }`}
        >
          Content Pipeline ({contentItems?.length || 0})
        </button>

        <button
          onClick={() => setActiveTab('log')}
          className={`px-4 py-2 rounded-lg text-xs font-mono font-bold transition-colors ${
            activeTab === 'log'
              ? 'bg-accent text-bg-primary'
              : 'bg-bg-secondary text-fg-secondary hover:text-fg-primary'
          }`}
        >
          Permanent Shipping Log ({shipRecords?.length || 0})
        </button>
      </div>

      {/* TAB 1: PROJECT RELEASE & CHECKLIST */}
      {activeTab === 'projects' && (
        <div className="space-y-6">
          {!activeProject ? (
            <EmptyState
              icon={Ship}
              title="No Projects Ready to Ship"
              description="Move an active project into 'Ready to Ship' or 'Review' phase once core Must-Haves are functional."
              actionLabel="Go to Projects"
              onAction={() => onNavigate('projects')}
            />
          ) : (
            <div className="commander-card space-y-6 border-accent/40 bg-gradient-to-b from-bg-secondary to-bg-card p-6">
              {/* Project selector bar if multiple */}
              {readyProjects && readyProjects.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-2">
                  {readyProjects.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => {
                        setSelectedProjectId(p.id);
                        setCompletedChecks(new Set());
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold ${
                        activeProject.id === p.id
                          ? 'bg-accent text-bg-primary font-bold'
                          : 'bg-bg-tertiary text-fg-secondary'
                      }`}
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border-subtle pb-4">
                <div className="space-y-1">
                  <Badge variant="warning">READY TO SHIP CANDIDATE</Badge>
                  <h2 className="text-xl font-black text-fg-primary font-mono tracking-tight">
                    {activeProject.name}
                  </h2>
                  <p className="text-xs text-fg-secondary">
                    Target: {activeProject.desiredOutcome}
                  </p>
                </div>

                {/* Polishing defense trigger */}
                <button
                  type="button"
                  onClick={handleAttemptPolish}
                  className="btn-secondary !text-xs text-amber-400 hover:text-amber-300 font-mono"
                >
                  <AlertTriangle size={13} />
                  <span>Delay / &ldquo;It Could Be Better&rdquo;</span>
                </button>
              </div>

              {/* Interactive Shipping Checklist */}
              <div className="space-y-3">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-fg-muted block">
                  Mandatory Shipping Verification Checklist
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {DEFAULT_SHIP_CHECKLIST.map((item) => {
                    const isChecked = completedChecks.has(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => handleToggleCheck(item)}
                        className={`p-3 rounded-lg border text-left text-xs font-medium transition-all flex items-center justify-between gap-3 ${
                          isChecked
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 font-bold'
                            : 'bg-bg-primary border-border-subtle text-fg-secondary hover:border-border-strong'
                        }`}
                      >
                        <span>{item}</span>
                        <div
                          className={`w-4 h-4 rounded flex items-center justify-center border transition-colors shrink-0 ${
                            isChecked
                              ? 'bg-emerald-500 border-emerald-500 text-bg-primary'
                              : 'border-border-strong bg-bg-secondary'
                          }`}
                        >
                          {isChecked && <CheckCircle2 size={12} />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Release Metadata Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1">
                    What Exactly Was Shipped? *
                  </label>
                  <input
                    type="text"
                    value={whatWasShipped}
                    onChange={(e) => setWhatWasShipped(e.target.value)}
                    placeholder="e.g. Portfolio v3 Hero & 3 Case Studies"
                    className="commander-input font-bold text-xs"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1">
                    Destination / URL / Delivery Location
                  </label>
                  <input
                    type="text"
                    value={shipDestination}
                    onChange={(e) => setShipDestination(e.target.value)}
                    placeholder="e.g. Live at myportfolio.com / GitHub / Client handoff"
                    className="commander-input text-xs"
                  />
                </div>
              </div>

              {/* Final Dominant SHIP IT Button */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleShipProject}
                  disabled={!whatWasShipped.trim()}
                  className="w-full py-4 px-6 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed text-bg-primary font-black font-mono text-base tracking-wider uppercase rounded-xl transition-all duration-150 active:scale-[0.98] shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2"
                >
                  <Ship size={20} />
                  <span>SHIP IT TO PRODUCTION</span>
                </button>
                {!isAllChecklistComplete && (
                  <p className="text-[11px] text-amber-400 text-center font-mono mt-2">
                    Note: Unchecked checklist items will be recorded in shipping log.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: CONTENT SHIPPING WORKFLOW */}
      {activeTab === 'content' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-fg-muted">
              Anti-Hoarding Content Pipeline
            </span>
            <span className="text-xs text-fg-secondary font-mono">
              Central Goal: Post and Publish
            </span>
          </div>

          {contentItems?.length === 0 ? (
            <EmptyState
              icon={Share2}
              title="No Content in Pipeline"
              description="Track essays, threads, videos, and carousels so they don't die in draft form."
              actionLabel="Create Content Piece"
              onAction={() => setIsNewContentModalOpen(true)}
            />
          ) : (
            <div className="space-y-3">
              {contentItems?.map((item) => {
                const isPublished = item.status === 'published';
                const isReady = item.status === 'ready';

                return (
                  <div
                    key={item.id}
                    className={`commander-card space-y-3 border-border-subtle transition-all ${
                      isPublished
                        ? 'border-emerald-500/30 bg-emerald-950/10'
                        : isReady
                        ? 'border-accent/40 bg-accent/5'
                        : ''
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Badge variant={isPublished ? 'success' : isReady ? 'accent' : 'default'}>
                            {item.status.toUpperCase()}
                          </Badge>
                          <span className="text-xs font-mono text-fg-muted uppercase">
                            • {item.format} on {item.targetPlatform || 'General'}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-fg-primary tracking-tight">
                          {item.title}
                        </h3>
                      </div>

                      {/* Status pipeline buttons */}
                      <div className="flex items-center gap-2 shrink-0">
                        {isReady ? (
                          <button
                            type="button"
                            onClick={() => handleUpdateContentStatus(item, 'published')}
                            className="btn-primary !py-2 !px-4 !text-xs font-mono uppercase"
                          >
                            <Send size={13} />
                            <span>POST IT NOW</span>
                          </button>
                        ) : !isPublished ? (
                          <select
                            value={item.status}
                            onChange={(e) =>
                              handleUpdateContentStatus(item, e.target.value as ContentStatus)
                            }
                            className="commander-input !py-1 !text-xs font-mono"
                          >
                            <option value="draft">Draft</option>
                            <option value="assets_ready">Assets Ready</option>
                            <option value="editing">Editing</option>
                            <option value="ready">Ready to Post</option>
                            <option value="scheduled">Scheduled Externally</option>
                            <option value="published">Published</option>
                          </select>
                        ) : (
                          <span className="text-xs font-mono text-emerald-400 font-bold">
                            Shipped {new Date(item.publishedDate || item.updatedAt).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>

                    {item.notes && (
                      <p className="text-xs text-fg-secondary font-sans leading-relaxed">
                        {item.notes}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PERMANENT SHIPPING LOG */}
      {activeTab === 'log' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-fg-muted">
              Permanent Verified Release Log
            </span>
            <span className="text-xs text-fg-secondary font-mono">
              Total Shipped: {shipRecords?.length || 0}
            </span>
          </div>

          {shipRecords?.length === 0 ? (
            <EmptyState
              icon={Ship}
              title="No Shipped Records Yet"
              description="Complete your first project release checklist to establish your immutable shipping record."
            />
          ) : (
            <div className="space-y-3">
              {shipRecords?.map((record) => (
                <div
                  key={record.id}
                  className="commander-card space-y-3 border-emerald-500/30 bg-bg-secondary p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="success">SHIPPED</Badge>
                        <span className="text-xs font-mono text-fg-muted">
                          {new Date(record.shippedAt).toLocaleString()}
                        </span>
                      </div>
                      <h3 className="text-base font-black text-fg-primary font-mono">
                        {record.projectName}: {record.whatWasShipped}
                      </h3>
                      <p className="text-xs text-accent font-mono">
                        Destination: {record.destination}
                      </p>
                    </div>
                  </div>

                  {record.notes && (
                    <p className="text-xs text-fg-secondary leading-relaxed bg-bg-primary/60 p-2.5 rounded-lg border border-border-subtle">
                      {record.notes}
                    </p>
                  )}

                  {record.checklistCompleted.length > 0 && (
                    <div className="pt-2 border-t border-border-subtle/50 text-[11px] font-mono text-fg-muted flex flex-wrap gap-2">
                      {record.checklistCompleted.map((c, i) => (
                        <span key={i} className="flex items-center gap-1 text-emerald-400">
                          <CheckCircle2 size={11} />
                          <span>{c}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Polishing Defense Modal */}
      <Modal
        isOpen={isPolishModalOpen}
        onClose={() => setIsPolishModalOpen(false)}
        title="Polishing Defense Protocol"
        subtitle="Vague excuses like 'could look better' or 'not perfect' are strictly rejected."
        maxWidth="md"
        hasUnsavedChanges={Boolean(polishReason.trim())}
      >
        <form onSubmit={handleConfirmPolish} className="space-y-4">
          <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs leading-relaxed">
            <AlertTriangle size={16} className="inline mr-1 text-amber-400" />
            <strong>&ldquo;Could be better&rdquo; is not a valid reason to avoid shipping.</strong>
            <p className="mt-1 text-fg-secondary">
              State the exact technical bug or broken user requirement preventing release.
            </p>
          </div>

          <div>
            <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
              What MEASURABLE problem are you fixing? *
            </label>
            <textarea
              value={polishReason}
              onChange={(e) => {
                setPolishReason(e.target.value);
                setPolishFeedback(null);
              }}
              placeholder="e.g. Mobile navigation drawer does not close on 360px screen width..."
              rows={3}
              className="commander-input text-xs resize-none"
              autoFocus
              required
            />
          </div>

          {polishFeedback && (
            <div className="p-3 rounded-lg bg-red-950/40 border border-red-500/40 text-red-300 text-xs font-mono">
              {polishFeedback}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border-subtle">
            <button
              type="button"
              onClick={() => setIsPolishModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!polishReason.trim()}
              className="btn-primary"
            >
              <span>Submit for Verification</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* New Content Piece Modal */}
      <Modal
        isOpen={isNewContentModalOpen}
        onClose={() => setIsNewContentModalOpen(false)}
        title="Add Content Pipeline Piece"
        subtitle="Track your output so ideas get published instead of sitting in drafts."
        maxWidth="md"
        hasUnsavedChanges={Boolean(contentTitle.trim())}
      >
        <form onSubmit={handleCreateContent} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
              Title / Topic *
            </label>
            <input
              type="text"
              value={contentTitle}
              onChange={(e) => setContentTitle(e.target.value)}
              placeholder="e.g. Why I stopped collecting inspiration and built Commander OS"
              className="commander-input font-medium text-xs"
              required
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
                Format
              </label>
              <select
                value={contentFormat}
                onChange={(e) => setContentFormat(e.target.value as ContentItem['format'])}
                className="commander-input text-xs"
              >
                <option value="post">Single Post</option>
                <option value="thread">Thread</option>
                <option value="article">Article / Essay</option>
                <option value="carousel">Carousel / Slides</option>
                <option value="video">Video</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
                Platform
              </label>
              <input
                type="text"
                value={contentPlatform}
                onChange={(e) => setContentPlatform(e.target.value)}
                placeholder="Twitter, Substack, LinkedIn..."
                className="commander-input text-xs"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
              Draft Notes / Key Points
            </label>
            <textarea
              value={contentNotes}
              onChange={(e) => setContentNotes(e.target.value)}
              placeholder="Key takeaways..."
              rows={3}
              className="commander-input text-xs resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border-subtle">
            <button
              type="button"
              onClick={() => setIsNewContentModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              <span>Create Draft</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Content "Post Later" Defense Modal */}
      <Modal
        isOpen={Boolean(delayingContent)}
        onClose={() => setDelayingContent(null)}
        title="Post Later Defense"
        subtitle="Ready content does not become published content by itself."
        maxWidth="md"
      >
        <div className="space-y-4">
          <div className="p-3.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs leading-relaxed">
            <AlertTriangle size={16} className="inline mr-1 text-amber-400" />
            <strong>Infinite &ldquo;I'll post later&rdquo; is banned.</strong>
            <p className="mt-1 text-fg-secondary">
              Provide an external scheduled date/time or an explicit delay reason.
            </p>
          </div>

          <div>
            <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
              Scheduled Date / Time (Optional)
            </label>
            <input
              type="datetime-local"
              value={scheduledDate}
              onChange={(e) => setScheduledDate(e.target.value)}
              className="commander-input font-mono text-xs"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
              Or State Reason for Delay
            </label>
            <textarea
              value={delayReason}
              onChange={(e) => setDelayReason(e.target.value)}
              placeholder="Why are you postponing publication?"
              rows={2}
              className="commander-input text-xs resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border-subtle">
            <button
              type="button"
              onClick={() => setDelayingContent(null)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveContentDelayDefense}
              className="btn-primary"
            >
              <span>Confirm</span>
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
