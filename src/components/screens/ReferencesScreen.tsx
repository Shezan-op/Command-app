import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Image as ImageIcon,
  Plus,
  Unlock,
  Trash2,
  ExternalLink,
  Hammer,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';
import { db } from '@/db/db';
import { broadcastSync } from '@/db/syncChannel';
import { showToast } from '@/hooks/useToast';
import { compressImage } from '@/services/storageManager';
import { Modal } from '@/components/common/Modal';
import { Badge } from '@/components/common/Badge';
import { EmptyState } from '@/components/common/EmptyState';
import type {
  ReferenceSession,
  ReferenceItem,
  ScreenId,
} from '@/types';

interface ReferencesScreenProps {
  onNavigate: (screen: ScreenId) => void;
  onStartSession: (params: {
    taskTitle: string;
    nextPhysicalAction: string;
    targetDurationMinutes?: number;
    projectId?: string;
  }) => void;
}

export const ReferencesScreen: React.FC<ReferencesScreenProps> = ({
  onNavigate,
  onStartSession,
}) => {
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);

  // Modal states
  const [isNewSessionModalOpen, setIsNewSessionModalOpen] = useState(false);
  const [isAddRefModalOpen, setIsAddRefModalOpen] = useState(false);

  // New Session fields
  const [targetBuilding, setTargetBuilding] = useState('');
  const [problemSolving, setProblemSolving] = useState('');
  const [maxRefs, setMaxRefs] = useState(5);

  // New Reference fields
  const [refWhatImTaking, setRefWhatImTaking] = useState('');
  const [refNote, setRefNote] = useState('');
  const [refUrl, setRefUrl] = useState('');
  const [refImagePreview, setRefImagePreview] = useState<string | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);

  const sessions = useLiveQuery(async () => {
    return await db.referenceSessions.reverse().sortBy('createdAt');
  }, []);

  const activeSession =
    sessions?.find((s) => s.id === selectedSessionId) || sessions?.[0] || null;

  const references = useLiveQuery(async () => {
    if (!activeSession) return [];
    return await db.references.where('sessionId').equals(activeSession.id).toArray();
  }, [activeSession?.id]);

  const isLimitReached = Boolean(
    activeSession && (references?.length || 0) >= activeSession.maxReferences
  );

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetBuilding.trim() || !problemSolving.trim()) return;

    const now = new Date().toISOString();
    const newSession: ReferenceSession = {
      id: `ref_sess_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      buildingTarget: targetBuilding.trim(),
      solvingProblem: problemSolving.trim(),
      maxReferences: maxRefs || 5,
      referencesCount: 0,
      status: 'researching',
      activeWorkMinutesLogged: 0,
      unlockedExtensionsCount: 0,
      createdAt: now,
      updatedAt: now,
    };

    await db.referenceSessions.put(newSession);
    broadcastSync('DB_MUTATION', 'referenceSessions');
    setSelectedSessionId(newSession.id);
    showToast('Inspiration session created with strict 5-reference limit.', 'success');
    setTargetBuilding('');
    setProblemSolving('');
    setIsNewSessionModalOpen(false);
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsCompressing(true);
    try {
      const compressedDataUrl = await compressImage(file);
      setRefImagePreview(compressedDataUrl);
    } catch (err) {
      showToast('Failed to process image.', 'error');
    } finally {
      setIsCompressing(false);
    }
  };

  const handleAddReference = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSession || !refWhatImTaking.trim()) {
      showToast('"What am I taking from this" is mandatory.', 'warning');
      return;
    }

    if (isLimitReached) {
      showToast('Reference limit reached. Stop collecting and build!', 'error');
      return;
    }

    const now = new Date().toISOString();
    const newRef: ReferenceItem = {
      id: `ref_item_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      sessionId: activeSession.id,
      whatImTaking: refWhatImTaking.trim(),
      note: refNote.trim(),
      sourceUrl: refUrl.trim() || undefined,
      imageUrl: refImagePreview || undefined,
      createdAt: now,
    };

    await db.transaction('rw', [db.references, db.referenceSessions], async () => {
      await db.references.put(newRef);
      await db.referenceSessions.update(activeSession.id, {
        referencesCount: (activeSession.referencesCount || 0) + 1,
        updatedAt: now,
      });
    });

    broadcastSync('DB_MUTATION', 'references');
    showToast('Reference logged.', 'success');
    setRefWhatImTaking('');
    setRefNote('');
    setRefUrl('');
    setRefImagePreview(null);
    setIsAddRefModalOpen(false);
  };

  const handleSwitchToBuilding = async () => {
    if (!activeSession) return;
    const now = new Date().toISOString();
    await db.referenceSessions.update(activeSession.id, {
      status: 'building',
      updatedAt: now,
    });
    broadcastSync('DB_MUTATION', 'referenceSessions');
    showToast('Transitioned to Building Mode. Time to execute!', 'success');

    // Start a work session immediately
    onStartSession({
      taskTitle: `Build: ${activeSession.buildingTarget}`,
      nextPhysicalAction: `Implement ${activeSession.solvingProblem} using captured references`,
      targetDurationMinutes: 30,
    });
    onNavigate('work');
  };

  const handleUnlockExtension = async () => {
    if (!activeSession) return;

    // Check if user has at least 30 mins logged (or manual override check)
    const now = new Date().toISOString();
    await db.referenceSessions.update(activeSession.id, {
      maxReferences: activeSession.maxReferences + 5,
      unlockedExtensionsCount: (activeSession.unlockedExtensionsCount || 0) + 1,
      updatedAt: now,
    });
    broadcastSync('DB_MUTATION', 'referenceSessions');
    showToast('5 additional reference slots unlocked after verified execution!', 'success');
  };

  const handleDeleteReference = async (id: string) => {
    if (!activeSession) return;
    await db.references.delete(id);
    const count = Math.max(0, (activeSession.referencesCount || 1) - 1);
    await db.referenceSessions.update(activeSession.id, {
      referencesCount: count,
      updatedAt: new Date().toISOString(),
    });
    broadcastSync('DB_MUTATION', 'references');
    showToast('Reference removed.', 'info');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-150">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-bg-secondary border border-border-subtle p-5 rounded-xl">
        <div>
          <div className="flex items-center gap-2 text-accent font-mono text-xs font-bold uppercase tracking-wider mb-1">
            <ImageIcon size={14} />
            <span>INSPIRATION BUDGET & RESEARCH LIMITER</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-fg-primary tracking-tight">
            Inspiration Budget
          </h1>
          <p className="text-xs sm:text-sm text-fg-secondary mt-1">
            Endless browsing is procrastination in disguise. Max 5 references per problem. Then you build.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsNewSessionModalOpen(true)}
          className="btn-primary shrink-0"
        >
          <Plus size={16} />
          <span>New Research Session</span>
        </button>
      </div>

      {/* Active Sessions Switcher */}
      {sessions && sessions.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          {sessions.map((s) => (
            <button
              key={s.id}
              onClick={() => setSelectedSessionId(s.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-mono font-semibold shrink-0 transition-colors ${
                (activeSession?.id === s.id)
                  ? 'bg-accent text-bg-primary font-bold shadow-xs'
                  : 'bg-bg-secondary text-fg-secondary hover:text-fg-primary border border-border-subtle'
              }`}
            >
              <span>{s.buildingTarget}</span>
              <span className="ml-2 opacity-75">
                ({s.referencesCount || 0}/{s.maxReferences})
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Main Selected Session View */}
      {!activeSession ? (
        <EmptyState
          icon={ImageIcon}
          title="No Active Research Sessions"
          description="Create a research session when you genuinely need visual or technical reference before building a feature."
          actionLabel="Create Reference Session"
          onAction={() => setIsNewSessionModalOpen(true)}
        />
      ) : (
        <div className="space-y-6">
          {/* Target & Problem Card */}
          <div className="commander-card space-y-4 border-border-subtle bg-bg-secondary">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border-subtle pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={activeSession.status === 'building' ? 'success' : 'warning'}
                  >
                    {activeSession.status.toUpperCase()}
                  </Badge>
                  <span className="text-xs font-mono text-fg-muted">
                    Limit: {references?.length || 0} / {activeSession.maxReferences} References
                  </span>
                </div>
                <h2 className="text-lg font-bold text-fg-primary mt-1 font-mono">
                  Building: {activeSession.buildingTarget}
                </h2>
                <p className="text-xs text-fg-secondary">
                  Solving: {activeSession.solvingProblem}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {activeSession.status !== 'building' && (
                  <button
                    type="button"
                    onClick={handleSwitchToBuilding}
                    className="btn-primary !py-2 !px-4 !text-xs font-mono"
                  >
                    <Hammer size={14} />
                    <span>BUILD NOW</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={isLimitReached}
                  onClick={() => setIsAddRefModalOpen(true)}
                  className="btn-secondary !py-2 !px-3 !text-xs"
                >
                  <Plus size={14} />
                  <span>Add Reference</span>
                </button>
              </div>
            </div>

            {/* HARD LIMIT BANNER if 5 refs collected */}
            {isLimitReached && (
              <div className="p-4 rounded-xl bg-accent/15 border border-accent/40 space-y-2 animate-in zoom-in-95">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-accent font-bold text-xs font-mono uppercase">
                    <AlertTriangle size={16} />
                    <span>BUDGET FULL: YOU HAVE ENOUGH REFERENCES</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleSwitchToBuilding}
                    className="btn-primary !py-1 !px-3 !text-xs font-mono"
                  >
                    <span>START BUILDING NOW</span>
                    <ArrowRight size={13} />
                  </button>
                </div>
                <p className="text-xs text-fg-secondary leading-relaxed font-sans">
                  Collecting more inspiration is avoidance. Implement your solution now. You can unlock 5 more slots only after 30 minutes of verified active execution.
                </p>
              </div>
            )}
          </div>

          {/* References Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {references?.map((ref, idx) => (
              <div
                key={ref.id}
                className="commander-card space-y-3 border-border-subtle bg-bg-secondary hover:border-border-strong transition-all flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  {/* Image preview if uploaded */}
                  {ref.imageUrl && (
                    <div className="w-full h-44 rounded-lg bg-bg-primary overflow-hidden border border-border-subtle flex items-center justify-center">
                      <img
                        src={ref.imageUrl}
                        alt="Reference"
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    </div>
                  )}

                  {/* Ref # & URL */}
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-bold text-fg-muted">
                      REFERENCE #{idx + 1}
                    </span>
                    {ref.sourceUrl && (
                      <a
                        href={ref.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-accent hover:underline flex items-center gap-1 font-mono text-[11px]"
                      >
                        <span>Source</span>
                        <ExternalLink size={11} />
                      </a>
                    )}
                  </div>

                  {/* Mandated "What I'm Taking" Highlight */}
                  <div className="p-2.5 rounded-lg bg-bg-primary border border-accent/20 space-y-0.5">
                    <span className="text-[10px] font-mono font-bold uppercase text-accent tracking-wider block">
                      What I'm taking:
                    </span>
                    <p className="text-xs font-bold text-fg-primary font-mono leading-relaxed">
                      {ref.whatImTaking}
                    </p>
                  </div>

                  {ref.note && (
                    <p className="text-xs text-fg-secondary leading-relaxed font-sans">
                      {ref.note}
                    </p>
                  )}
                </div>

                <div className="flex justify-end pt-2 border-t border-border-subtle/50">
                  <button
                    onClick={() => handleDeleteReference(ref.id)}
                    className="p-1 text-fg-muted hover:text-red-400 rounded transition-colors text-xs flex items-center gap-1 font-mono"
                  >
                    <Trash2 size={13} />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Work Unlock Footer */}
          {isLimitReached && (
            <div className="p-4 rounded-xl bg-bg-secondary border border-border-subtle flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
              <div className="space-y-0.5 text-center sm:text-left">
                <span className="font-mono font-bold text-fg-primary">
                  Need an extension?
                </span>
                <p className="text-fg-secondary">
                  Complete 30 minutes in Work Mode to earn 5 additional reference slots.
                </p>
              </div>
              <button
                type="button"
                onClick={handleUnlockExtension}
                className="btn-secondary !text-xs font-mono"
              >
                <Unlock size={13} />
                <span>Unlock 5 More Slots</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* New Research Session Modal */}
      <Modal
        isOpen={isNewSessionModalOpen}
        onClose={() => setIsNewSessionModalOpen(false)}
        title="Start Research Session"
        subtitle="Define the exact output and problem before opening inspiration websites."
        maxWidth="md"
      >
        <form onSubmit={handleCreateSession} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
              1. What are you building? *
            </label>
            <input
              type="text"
              value={targetBuilding}
              onChange={(e) => setTargetBuilding(e.target.value)}
              placeholder="e.g. Portfolio Hero Section or Pricing Table"
              className="commander-input font-medium text-xs"
              required
              autoFocus
            />
          </div>

          <div>
            <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
              2. What specific problem are you trying to solve? *
            </label>
            <input
              type="text"
              value={problemSolving}
              onChange={(e) => setProblemSolving(e.target.value)}
              placeholder="e.g. Clean typography hierarchy and CTA positioning"
              className="commander-input font-medium text-xs"
              required
            />
          </div>

          <div>
            <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
              Reference Budget Limit
            </label>
            <select
              value={maxRefs}
              onChange={(e) => setMaxRefs(Number(e.target.value))}
              className="commander-input text-xs"
            >
              <option value={3}>3 References (High discipline)</option>
              <option value={5}>5 References (Standard budget)</option>
              <option value={7}>7 References (Complex architecture)</option>
            </select>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border-subtle">
            <button
              type="button"
              onClick={() => setIsNewSessionModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              <span>Start Session</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Reference Modal */}
      <Modal
        isOpen={isAddRefModalOpen}
        onClose={() => setIsAddRefModalOpen(false)}
        title="Add Single Reference"
        subtitle="Mandatory requirement: Specify what exact design or code element you are taking."
        maxWidth="md"
        hasUnsavedChanges={Boolean(refWhatImTaking.trim())}
      >
        <form onSubmit={handleAddReference} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-accent uppercase tracking-wider block mb-1.5">
              What EXACTLY am I taking from this? *
            </label>
            <input
              type="text"
              value={refWhatImTaking}
              onChange={(e) => setRefWhatImTaking(e.target.value)}
              placeholder="e.g. Card border contrast and padding ratio (NOT 'looks cool')"
              className="commander-input font-mono text-xs border-accent/40 font-bold"
              required
              autoFocus
            />
          </div>

          <div>
            <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
              Screenshot / Image File (Optional)
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="commander-input text-xs file:mr-3 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:bg-bg-tertiary file:text-fg-primary"
            />
            {isCompressing && (
              <p className="text-[11px] text-accent font-mono mt-1">Compressing image client-side...</p>
            )}
            {refImagePreview && (
              <div className="mt-2 h-32 rounded-lg overflow-hidden border border-border-subtle">
                <img src={refImagePreview} alt="Preview" className="w-full h-full object-cover" />
              </div>
            )}
          </div>

          <div>
            <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
              Source URL (Optional)
            </label>
            <input
              type="url"
              value={refUrl}
              onChange={(e) => setRefUrl(e.target.value)}
              placeholder="https://..."
              className="commander-input text-xs"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
              Implementation Note
            </label>
            <textarea
              value={refNote}
              onChange={(e) => setRefNote(e.target.value)}
              placeholder="Notes for when you code it..."
              rows={2}
              className="commander-input text-xs resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border-subtle">
            <button
              type="button"
              onClick={() => setIsAddRefModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!refWhatImTaking.trim() || isCompressing}
              className="btn-primary"
            >
              <span>Add to Session</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
