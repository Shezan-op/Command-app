import React, { useState } from 'react';
import { Modal } from './Modal';
import { AlertTriangle } from 'lucide-react';

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  isDestructive?: boolean;
  requiredPhrase?: string; // If provided, user must type this exact text to confirm
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  isDestructive = true,
  requiredPhrase,
}) => {
  const [typedPhrase, setTypedPhrase] = useState('');

  if (!isOpen) return null;

  const isPhraseValid = !requiredPhrase || typedPhrase.trim() === requiredPhrase.trim();

  const handleConfirm = () => {
    if (!isPhraseValid) return;
    onConfirm();
    setTypedPhrase('');
    onClose();
  };

  const handleClose = () => {
    setTypedPhrase('');
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={title} maxWidth="md">
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-lg bg-amber-500/10 text-amber-400 shrink-0 mt-0.5">
            <AlertTriangle size={22} />
          </div>
          <div className="text-sm text-fg-secondary leading-relaxed">
            {message}
          </div>
        </div>

        {requiredPhrase && (
          <div className="space-y-2 pt-2 border-t border-border-subtle">
            <label className="text-xs font-semibold text-fg-primary block">
              Type <span className="font-mono text-red-400 font-bold">{requiredPhrase}</span> to confirm:
            </label>
            <input
              type="text"
              value={typedPhrase}
              onChange={(e) => setTypedPhrase(e.target.value)}
              placeholder={requiredPhrase}
              className="commander-input font-mono text-xs"
              autoFocus
            />
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-border-subtle">
          <button type="button" onClick={handleClose} className="btn-secondary">
            {cancelText}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!isPhraseValid}
            className={isDestructive ? 'btn-danger' : 'btn-primary'}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </Modal>
  );
};
