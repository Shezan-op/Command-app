import React, { useState, useEffect } from 'react';
import {
  Compass,
  Lightbulb,
  Search,
  Zap,
  WifiOff,
  Keyboard,
  Wrench,
} from 'lucide-react';
import type { ScreenId } from '@/types';
import { useActiveWorkSession } from '@/hooks/useDb';

interface HeaderProps {
  currentScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  onOpenQuickPark: () => void;
  onOpenCommandMenu: () => void;
  onOpenShortcuts: () => void;
  onOpenDevTools?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onNavigate,
  onOpenQuickPark,
  onOpenCommandMenu,
  onOpenShortcuts,
  onOpenDevTools,
}) => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const activeSession = useActiveWorkSession();

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const today = new Date();
  const dateFormatted = today.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between px-3 sm:px-6 py-2.5 bg-bg-secondary/90 backdrop-blur-md border-b border-border-subtle shrink-0">
      {/* Brand & Date */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => onNavigate('now')}
          className="flex items-center gap-2.5 text-left group"
          title="COMMANDER - Personal Execution OS"
        >
          {/* Favicon-style square C block */}
          <div className="w-7 h-7 rounded-md bg-bg-primary border border-border-strong flex items-center justify-center font-mono font-black text-sm text-fg-primary group-hover:border-accent transition-colors shadow-xs">
            C
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono font-black tracking-wider text-xs sm:text-sm text-fg-primary uppercase group-hover:text-accent transition-colors">
                COMMANDER
              </span>
              <span className="hidden sm:inline-block text-[10px] font-mono bg-bg-tertiary px-1.5 py-0.2 rounded text-fg-muted font-bold">
                OS
              </span>
            </div>
            <div className="text-[11px] font-mono text-fg-muted -mt-0.5">
              {dateFormatted}
            </div>
          </div>
        </button>
      </div>

      {/* Center - Active session indicator pill */}
      {activeSession && (
        <button
          onClick={() => onNavigate('work')}
          className="flex items-center gap-2 px-3 py-1 rounded-full bg-accent/15 border border-accent/30 text-accent hover:bg-accent/25 transition-all text-xs font-mono font-semibold animate-pulse"
        >
          <Zap size={13} className="fill-accent" />
          <span className="hidden xs:inline truncate max-w-[140px] sm:max-w-[200px]">
            {activeSession.taskTitle}
          </span>
          <span className="text-[10px] uppercase font-bold tracking-wider">
            {activeSession.isPaused ? 'PAUSED' : 'FOCUSING'}
          </span>
        </button>
      )}

      {/* Right Action buttons */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        {/* Offline indicator */}
        {!isOnline && (
          <div
            className="flex items-center gap-1 px-2 py-1 rounded bg-amber-500/20 text-amber-400 text-[11px] font-mono font-medium border border-amber-500/30"
            title="You are currently offline. All changes are saved locally to IndexedDB."
          >
            <WifiOff size={12} />
            <span className="hidden sm:inline">Offline</span>
          </div>
        )}

        {/* Global Search / Command palette */}
        <button
          onClick={onOpenCommandMenu}
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-fg-secondary hover:text-fg-primary bg-bg-tertiary hover:bg-bg-hover rounded-md border border-border-subtle transition-colors"
          title="Search & Commands (Cmd+K)"
        >
          <Search size={14} />
          <span className="hidden md:inline font-medium">Search</span>
          <kbd className="hidden md:inline-block font-mono text-[10px] bg-bg-primary px-1.5 py-0.2 rounded border border-border-subtle text-fg-muted font-bold ml-1">
            ⌘K
          </kbd>
        </button>

        {/* Global Instant Park Button */}
        <button
          onClick={onOpenQuickPark}
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold bg-bg-tertiary hover:bg-bg-hover text-amber-300 hover:text-amber-200 rounded-md border border-amber-500/30 transition-colors"
          title="Park Idea / Distraction (P)"
        >
          <Lightbulb size={14} className="text-amber-400" />
          <span className="hidden sm:inline">Park</span>
        </button>

        {/* What Now direct jump */}
        <button
          onClick={() => onNavigate('now')}
          className="btn-primary !px-3 !py-1.5 !text-xs"
          title="What should I do right now? (W)"
        >
          <Compass size={14} />
          <span className="hidden xs:inline">What Now?</span>
        </button>

        {/* Keyboard Help */}
        <button
          onClick={onOpenShortcuts}
          className="hidden sm:flex p-1.5 text-fg-muted hover:text-fg-primary hover:bg-bg-tertiary rounded-md transition-colors"
          title="Keyboard Shortcuts (?)"
          aria-label="Keyboard Shortcuts"
        >
          <Keyboard size={16} />
        </button>

        {/* Optional Dev Tools */}
        {onOpenDevTools && (
          <button
            onClick={onOpenDevTools}
            className="p-1.5 text-fg-muted hover:text-fg-primary hover:bg-bg-tertiary rounded-md transition-colors"
            title="Developer / Demo Tools"
            aria-label="Developer Tools"
          >
            <Wrench size={16} />
          </button>
        )}
      </div>
    </header>
  );
};
