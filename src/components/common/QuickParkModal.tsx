import React, { useState } from 'react';
import { Modal } from './Modal';
import { db } from '@/db/db';
import { broadcastSync } from '@/db/syncChannel';
import { showToast } from '@/hooks/useToast';
import { Lightbulb, ArrowRight } from 'lucide-react';
import type { ParkedIdea } from '@/types';

interface QuickParkModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentContext?: string;
}

export const QuickParkModal: React.FC<QuickParkModalProps> = ({
  isOpen,
  onClose,
  currentContext = 'General work',
}) => {
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const now = new Date().toISOString();
      const newIdea: ParkedIdea = {
        id: `idea_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        title: title.trim(),
        note: note.trim() || undefined,
        sourceContext: currentContext,
        status: 'parked',
        createdAt: now,
        updatedAt: now,
      };

      await db.ideas.put(newIdea);
      broadcastSync('DB_MUTATION', 'ideas');
      showToast('Idea parked. Back to execution!', 'success');
      setTitle('');
      setNote('');
      onClose();
    } catch (err) {
      showToast('Failed to save idea.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Park Stray Idea"
      subtitle="Capture the thought immediately so it stops hijacking your focus."
      maxWidth="md"
      hasUnsavedChanges={Boolean(title.trim())}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-mono">
          <Lightbulb size={14} className="shrink-0" />
          <span>This will be saved to Park. You will return to your work immediately.</span>
        </div>

        <div>
          <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
            What is the idea? *
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Build an automatic SVG compressor CLI..."
            className="commander-input font-medium"
            autoFocus
            required
          />
        </div>

        <div>
          <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
            Quick Note / Context (Optional)
          </label>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Key detail so you don't forget it later..."
            rows={2}
            className="commander-input resize-none"
          />
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-border-subtle">
          <span className="text-[11px] font-mono text-fg-muted">
            Context: {currentContext}
          </span>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button
              type="submit"
              disabled={!title.trim() || isSubmitting}
              className="btn-primary"
            >
              <span>Park & Resume Work</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
};
