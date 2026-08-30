import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Brain,
  Lock,
  Unlock,
  Copy,
  Check,
  Plus,
  Trash2,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { db } from '@/db/db';
import { broadcastSync } from '@/db/syncChannel';
import { showToast } from '@/hooks/useToast';
import { Modal } from '@/components/common/Modal';
import { Badge } from '@/components/common/Badge';
import { EmptyState } from '@/components/common/EmptyState';
import type { DecisionLog, DecisionAgreement, ScreenId } from '@/types';

interface ThinkFirstScreenProps {
  onNavigate: (screen: ScreenId) => void;
}

export const ThinkFirstScreen: React.FC<ThinkFirstScreenProps> = () => {
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  // Step 1: Thinking Form fields
  const [question, setQuestion] = useState('');
  const [initialBelief, setInitialBelief] = useState('');
  const [reasoning, setReasoning] = useState('');
  const [uncertainties, setUncertainties] = useState('');

  // Step 2: AI Review fields (revealed after Step 1 is filled)
  const [aiResponse, setAiResponse] = useState('');
  const [aiAgreement, setAiAgreement] = useState<DecisionAgreement>('partially');
  const [finalDecision, setFinalDecision] = useState('');
  const [lockFor24h, setLockFor24h] = useState(true);

  // Decision Lock Override Modal
  const [unlockingDecision, setUnlockingDecision] = useState<DecisionLog | null>(null);
  const [overrideReason, setOverrideReason] = useState('');

  const decisions = useLiveQuery(async () => {
    return await db.decisions.reverse().sortBy('createdAt');
  }, []);

  const isStep1Complete =
    question.trim().length > 5 &&
    initialBelief.trim().length > 5 &&
    reasoning.trim().length > 5 &&
    uncertainties.trim().length > 5;

  const generatedPrompt = `I am making a technical/product decision about:
"${question}"

My current hypothesis/answer:
"${initialBelief}"

My reasoning for this:
"${reasoning}"

What I am specifically uncertain about:
"${uncertainties}"

Please act as a critical sounding board. Critique my reasoning, point out any hidden edge cases or flawed assumptions, and suggest concrete trade-offs. Do not make the decision for me; help me pressure-test my own thinking.`;

  const handleCopyAiPrompt = async () => {
    try {
      await navigator.clipboard.writeText(generatedPrompt);
      setCopiedPrompt(true);
      showToast('Structured prompt copied to clipboard! Paste into your AI tool.', 'success');
      setTimeout(() => setCopiedPrompt(false), 3000);
    } catch {
      showToast('Clipboard access denied. Please copy manually.', 'warning');
    }
  };

  const handleSaveDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || !finalDecision.trim()) {
      showToast('Question and Final Decision are required.', 'warning');
      return;
    }

    const now = new Date();
    const lockedUntil = lockFor24h
      ? new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString()
      : undefined;

    const newDecision: DecisionLog = {
      id: `dec_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      question: question.trim(),
      initialBelief: initialBelief.trim(),
      reasoning: reasoning.trim(),
      uncertainties: uncertainties.trim(),
      aiPromptGenerated: generatedPrompt,
      aiResponse: aiResponse.trim() || undefined,
      aiAgreement,
      finalDecision: finalDecision.trim(),
      isLocked: lockFor24h,
      lockedUntil,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    await db.decisions.put(newDecision);
    broadcastSync('DB_MUTATION', 'decisions');
    showToast('Decision committed and logged!', 'success');

    // Reset wizard
    setQuestion('');
    setInitialBelief('');
    setReasoning('');
    setUncertainties('');
    setAiResponse('');
    setFinalDecision('');
    setIsWizardOpen(false);
  };

  const handleUnlockDecisionSubmit = async () => {
    if (!unlockingDecision || !overrideReason.trim()) return;

    const now = new Date().toISOString();
    await db.decisions.update(unlockingDecision.id, {
      isLocked: false,
      overrideReason: overrideReason.trim(),
      updatedAt: now,
    });

    broadcastSync('DB_MUTATION', 'decisions');
    showToast('Decision lock overridden with recorded rationale.', 'warning');
    setUnlockingDecision(null);
    setOverrideReason('');
  };

  const handleDeleteDecision = async (id: string) => {
    await db.decisions.delete(id);
    broadcastSync('DB_MUTATION', 'decisions');
    showToast('Decision removed.', 'info');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-150">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-bg-secondary border border-border-subtle p-5 rounded-xl">
        <div>
          <div className="flex items-center gap-2 text-accent font-mono text-xs font-bold uppercase tracking-wider mb-1">
            <Brain size={14} />
            <span>THINK FIRST PROTOCOL</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-fg-primary tracking-tight">
            Independent Thinking Gate
          </h1>
          <p className="text-xs sm:text-sm text-fg-secondary mt-1">
            Rebuild independent reasoning before consulting AI. Force yourself to formulate a hypothesis, reason through trade-offs, and own the final call.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsWizardOpen(true)}
          className="btn-primary shrink-0"
        >
          <Plus size={16} />
          <span>New Decision Flow</span>
        </button>
      </div>

      {/* Decision Log History */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-fg-muted">
            Committed Decisions Log
          </span>
          <span className="text-xs font-mono text-fg-muted">
            {decisions?.length || 0} Decisions Logged
          </span>
        </div>

        {!decisions || decisions.length === 0 ? (
          <EmptyState
            icon={Brain}
            title="No Decisions Logged Yet"
            description="Whenever you catch yourself about to ask an AI a decision question, run this workflow first to articulate your own reasoning."
            actionLabel="Start Think First Flow"
            onAction={() => setIsWizardOpen(true)}
          />
        ) : (
          <div className="space-y-4">
            {decisions.map((dec) => {
              const isLocked = dec.isLocked && dec.lockedUntil && new Date(dec.lockedUntil) > new Date();

              return (
                <div
                  key={dec.id}
                  className="commander-card space-y-4 border-border-subtle hover:border-border-strong transition-all"
                >
                  <div className="flex items-start justify-between gap-3 border-b border-border-subtle/70 pb-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        {isLocked ? (
                          <Badge variant="warning">
                            <Lock size={11} className="inline mr-1" />
                            Locked (24h Defense)
                          </Badge>
                        ) : (
                          <Badge variant="success">
                            <ShieldCheck size={11} className="inline mr-1" />
                            Committed
                          </Badge>
                        )}
                        <span className="text-[11px] font-mono text-fg-muted">
                          {new Date(dec.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-fg-primary tracking-tight">
                        {dec.question}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {isLocked ? (
                        <button
                          type="button"
                          onClick={() => setUnlockingDecision(dec)}
                          className="btn-secondary !px-2.5 !py-1 !text-xs text-amber-400"
                          title="Override 24h Lock"
                        >
                          <Unlock size={13} />
                          <span>Override</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => handleDeleteDecision(dec.id)}
                          className="p-1 text-fg-muted hover:text-red-400 rounded transition-colors"
                          aria-label="Delete decision"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Decision Details Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-lg bg-bg-primary border border-border-subtle space-y-1">
                      <span className="text-[10px] font-mono uppercase text-fg-muted font-bold block">
                        My Initial Hypothesis
                      </span>
                      <p className="text-fg-secondary leading-relaxed font-sans">{dec.initialBelief}</p>
                    </div>

                    <div className="p-3 rounded-lg bg-bg-primary border border-border-subtle space-y-1">
                      <span className="text-[10px] font-mono uppercase text-fg-muted font-bold block">
                        Why I Believed It
                      </span>
                      <p className="text-fg-secondary leading-relaxed font-sans">{dec.reasoning}</p>
                    </div>
                  </div>

                  {/* Final Decision Box */}
                  <div className="p-4 rounded-xl bg-accent/10 border border-accent/30 space-y-1">
                    <span className="text-[10px] font-mono uppercase font-bold text-accent tracking-wider block">
                      MY FINAL COMMITTED DECISION
                    </span>
                    <p className="text-sm font-bold text-fg-primary font-mono leading-relaxed">
                      {dec.finalDecision}
                    </p>
                  </div>

                  {dec.overrideReason && (
                    <div className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-300 text-xs font-mono">
                      <strong>Lock Overridden:</strong> {dec.overrideReason}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Think First Workflow Modal */}
      <Modal
        isOpen={isWizardOpen}
        onClose={() => setIsWizardOpen(false)}
        title="Think First: Deliberate Reasoning Gate"
        subtitle="Formulate your own thought first before asking AI."
        maxWidth="2xl"
        hasUnsavedChanges={Boolean(question.trim())}
      >
        <form onSubmit={handleSaveDecision} className="space-y-6">
          {/* STEP 1: Independent Thinking Gate */}
          <div className="space-y-4 p-4 rounded-xl bg-bg-primary border border-border-subtle">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-accent text-bg-primary">
                STEP 1
              </span>
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-fg-primary">
                Articulate Your Own Reasoning
              </span>
            </div>

            <div>
              <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1">
                1. What is the question or decision? *
              </label>
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="e.g. What database architecture should I use for this PWA?"
                className="commander-input font-medium text-xs"
                required
                autoFocus
              />
            </div>

            <div>
              <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1">
                2. What do you currently think? (Your initial answer) *
              </label>
              <textarea
                value={initialBelief}
                onChange={(e) => setInitialBelief(e.target.value)}
                placeholder="e.g. I think IndexedDB with Dexie is best because it is 100% offline..."
                rows={2}
                className="commander-input text-xs resize-none"
                required
              />
            </div>

            <div>
              <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1">
                3. Why do you believe that? (Your reasoning & evidence) *
              </label>
              <textarea
                value={reasoning}
                onChange={(e) => setReasoning(e.target.value)}
                placeholder="e.g. Zero network latency, privacy by default, zero hosting costs..."
                rows={2}
                className="commander-input text-xs resize-none"
                required
              />
            </div>

            <div>
              <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1">
                4. What exactly are you uncertain about? *
              </label>
              <input
                type="text"
                value={uncertainties}
                onChange={(e) => setUncertainties(e.target.value)}
                placeholder="e.g. How to prevent local storage quota exhaustion with image uploads"
                className="commander-input text-xs"
                required
              />
            </div>
          </div>

          {/* STEP 2: Revealing External AI Helper only after Step 1 is filled */}
          {isStep1Complete ? (
            <div className="space-y-4 p-4 rounded-xl bg-bg-primary border border-accent/40 animate-in fade-in duration-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-accent text-bg-primary">
                    STEP 2
                  </span>
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-fg-primary">
                    External AI Sounding Board (Optional)
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleCopyAiPrompt}
                  className="btn-secondary !py-1 !px-2.5 !text-xs text-accent font-mono"
                >
                  {copiedPrompt ? <Check size={13} /> : <Copy size={13} />}
                  <span>{copiedPrompt ? 'Copied!' : 'Copy Formatted Prompt'}</span>
                </button>
              </div>

              <div>
                <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1">
                  Paste AI Response (If you consulted external AI):
                </label>
                <textarea
                  value={aiResponse}
                  onChange={(e) => setAiResponse(e.target.value)}
                  placeholder="Paste what ChatGPT / Claude replied..."
                  rows={3}
                  className="commander-input text-xs resize-none"
                />
              </div>

              {aiResponse.trim() && (
                <div>
                  <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
                    Do you agree with the AI's advice?
                  </label>
                  <div className="flex gap-2 text-xs">
                    {(['yes', 'partially', 'no'] as DecisionAgreement[]).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setAiAgreement(opt)}
                        className={`flex-1 py-1.5 rounded-lg border font-mono uppercase font-bold transition-colors ${
                          aiAgreement === opt
                            ? 'bg-accent text-bg-primary border-accent'
                            : 'bg-bg-secondary text-fg-secondary border-border-subtle hover:text-fg-primary'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-4 rounded-xl border border-dashed border-border-subtle text-center text-xs text-fg-muted font-mono">
              Complete all 4 fields above to unlock the external AI prompt formatter.
            </div>
          )}

          {/* STEP 3: Final Decision Ownership */}
          <div className="space-y-4 p-4 rounded-xl bg-bg-primary border border-border-subtle">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-emerald-500 text-bg-primary">
                STEP 3
              </span>
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-fg-primary">
                Your Final Decision (Required)
              </span>
            </div>

            <div>
              <label className="text-xs font-bold text-fg-primary uppercase tracking-wider block mb-1">
                What is your definitive decision? *
              </label>
              <textarea
                value={finalDecision}
                onChange={(e) => setFinalDecision(e.target.value)}
                placeholder="State your exact chosen approach and move immediately into implementation..."
                rows={2}
                className="commander-input font-bold text-xs resize-none border-emerald-500/40"
                required
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="lock24"
                checked={lockFor24h}
                onChange={(e) => setLockFor24h(e.target.checked)}
                className="w-4 h-4 rounded bg-bg-secondary border-border-strong text-accent focus:ring-accent"
              />
              <label htmlFor="lock24" className="text-xs text-fg-secondary select-none font-medium">
                <strong>Lock decision for 24 hours</strong> (prevents endless second-guessing and backtracking)
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border-subtle">
            <button
              type="button"
              onClick={() => setIsWizardOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!question.trim() || !finalDecision.trim()}
              className="btn-primary"
            >
              <span>Commit Decision</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </form>
      </Modal>

      {/* Override 24h Lock Modal */}
      <Modal
        isOpen={Boolean(unlockingDecision)}
        onClose={() => setUnlockingDecision(null)}
        title="Override 24-Hour Decision Lock"
        subtitle="Second-guessing is the enemy of execution. What objective new facts justify changing your decision?"
        maxWidth="md"
      >
        <div className="space-y-4">
          <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs leading-relaxed">
            <AlertTriangle size={16} className="inline mr-1.5 text-amber-400" />
            Changing decisions without new facts is almost always avoidance behavior.
          </div>

          <div>
            <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
              What objective information changed? *
            </label>
            <textarea
              value={overrideReason}
              onChange={(e) => setOverrideReason(e.target.value)}
              placeholder="e.g. Browser storage API limits verified at 50MB, making cloud storage necessary..."
              rows={3}
              className="commander-input text-xs resize-none"
              autoFocus
              required
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border-subtle">
            <button
              type="button"
              onClick={() => setUnlockingDecision(null)}
              className="btn-secondary"
            >
              Keep Locked
            </button>
            <button
              type="button"
              onClick={handleUnlockDecisionSubmit}
              disabled={!overrideReason.trim()}
              className="btn-danger"
            >
              <span>Override Lock</span>
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
