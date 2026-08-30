import { useEffect } from 'react';

interface KeyboardShortcutOptions {
  onNewMission?: () => void;
  onWhatNow?: () => void;
  onParkIdea?: () => void;
  onShip?: () => void;
  onThinkFirst?: () => void;
  onToggleTimer?: () => void;
  onCommandPalette?: () => void;
  onHelp?: () => void;
  onEscape?: () => void;
  enabled?: boolean;
}

export function useKeyboardShortcuts({
  onNewMission,
  onWhatNow,
  onParkIdea,
  onShip,
  onThinkFirst,
  onToggleTimer,
  onCommandPalette,
  onHelp,
  onEscape,
  enabled = true,
}: KeyboardShortcutOptions) {
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Check if focus is in an editable element
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      // Handle Escape anywhere (even if in an input to close modal)
      if (e.key === 'Escape') {
        onEscape?.();
        return;
      }

      // Handle Cmd/Ctrl + K palette
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        onCommandPalette?.();
        return;
      }

      // If user is typing inside an input/textarea, DO NOT trigger single-key shortcuts
      if (isInput) {
        return;
      }

      // If meta/ctrl/alt key is pressed, ignore single character hotkeys
      if (e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }

      switch (e.key.toLowerCase()) {
        case 'n':
          e.preventDefault();
          onNewMission?.();
          break;
        case 'w':
          e.preventDefault();
          onWhatNow?.();
          break;
        case 'p':
          e.preventDefault();
          onParkIdea?.();
          break;
        case 's':
          e.preventDefault();
          onShip?.();
          break;
        case 't':
          e.preventDefault();
          onThinkFirst?.();
          break;
        case ' ':
          e.preventDefault();
          onToggleTimer?.();
          break;
        case '?':
          e.preventDefault();
          onHelp?.();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    enabled,
    onNewMission,
    onWhatNow,
    onParkIdea,
    onShip,
    onThinkFirst,
    onToggleTimer,
    onCommandPalette,
    onHelp,
    onEscape,
  ]);
}
