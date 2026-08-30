import React from 'react';
import { Modal } from './Modal';
import { Keyboard } from 'lucide-react';

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ isOpen, onClose }) => {
  const shortcuts = [
    { key: 'Cmd / Ctrl + K', description: 'Open Global Command Menu & Search' },
    { key: 'W', description: 'Jump to "What Now?" smart next-action selector' },
    { key: 'N', description: 'Create a new Mission for Today' },
    { key: 'P', description: 'Instant Park Idea (distraction capture)' },
    { key: 'Space', description: 'Start / Pause active work session timer' },
    { key: 'S', description: 'Jump to Ship screen & readiness checklist' },
    { key: 'T', description: 'Open Think First (anti-AI gate)' },
    { key: 'Esc', description: 'Close any open modal or dialog' },
    { key: '?', description: 'Open this Keyboard Shortcuts cheat-sheet' },
  ];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Keyboard Shortcuts" maxWidth="md">
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-xs text-fg-secondary">
          <Keyboard size={16} className="text-accent shrink-0" />
          <span>Shortcuts are automatically disabled when typing in text fields.</span>
        </div>

        <div className="divide-y divide-border-subtle/50 rounded-lg border border-border-subtle bg-bg-primary/40 overflow-hidden">
          {shortcuts.map((sc) => (
            <div key={sc.key} className="flex items-center justify-between px-3.5 py-2.5 text-xs">
              <span className="text-fg-secondary font-medium">{sc.description}</span>
              <kbd className="font-mono bg-bg-tertiary text-fg-primary px-2 py-0.5 rounded border border-border-subtle font-bold shadow-xs">
                {sc.key}
              </kbd>
            </div>
          ))}
        </div>

        <div className="flex justify-end pt-2">
          <button type="button" onClick={onClose} className="btn-secondary">
            Got it
          </button>
        </div>
      </div>
    </Modal>
  );
};
