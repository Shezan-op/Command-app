import React, { useState } from 'react';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { BottomNav } from './BottomNav';
import { CommandMenu } from '@/components/common/CommandMenu';
import { QuickParkModal } from '@/components/common/QuickParkModal';
import { ShortcutsModal } from '@/components/common/ShortcutsModal';
import { ToastContainer } from '@/components/common/ToastContainer';
import { DevToolsModal } from '@/components/screens/DevToolsModal';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { useSettings } from '@/hooks/useDb';
import type { ScreenId } from '@/types';

interface ShellProps {
  currentScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  children: React.ReactNode;
  isFullscreenFocus: boolean;
  onOpenNewMission: () => void;
  onToggleTimer: () => void;
}

export const Shell: React.FC<ShellProps> = ({
  currentScreen,
  onNavigate,
  children,
  isFullscreenFocus,
  onOpenNewMission,
  onToggleTimer,
}) => {
  const { settings } = useSettings();

  // Modals state
  const [isCommandMenuOpen, setIsCommandMenuOpen] = useState(false);
  const [isQuickParkOpen, setIsQuickParkOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isDevToolsOpen, setIsDevToolsOpen] = useState(false);

  // Global Keyboard Shortcuts
  useKeyboardShortcuts({
    onNewMission: onOpenNewMission,
    onWhatNow: () => onNavigate('now'),
    onParkIdea: () => setIsQuickParkOpen(true),
    onShip: () => onNavigate('ship'),
    onThinkFirst: () => onNavigate('think'),
    onToggleTimer,
    onCommandPalette: () => setIsCommandMenuOpen(true),
    onHelp: () => setIsShortcutsOpen(true),
    onEscape: () => {
      setIsCommandMenuOpen(false);
      setIsQuickParkOpen(false);
      setIsShortcutsOpen(false);
      setIsDevToolsOpen(false);
    },
    enabled: settings?.keyboardShortcutsEnabled ?? true,
  });

  return (
    <div className="flex flex-col min-h-screen bg-bg-primary text-fg-primary antialiased font-sans">
      {/* Top Header - hidden in Fullscreen Focus Mode */}
      {!isFullscreenFocus && (
        <Header
          currentScreen={currentScreen}
          onNavigate={onNavigate}
          onOpenQuickPark={() => setIsQuickParkOpen(true)}
          onOpenCommandMenu={() => setIsCommandMenuOpen(true)}
          onOpenShortcuts={() => setIsShortcutsOpen(true)}
          onOpenDevTools={() => setIsDevToolsOpen(true)}
        />
      )}

      {/* Main Body Area */}
      <div className="flex flex-1 overflow-hidden">
        {/* Desktop Sidebar - hidden in Fullscreen Focus Mode */}
        {!isFullscreenFocus && (
          <Sidebar currentScreen={currentScreen} onNavigate={onNavigate} />
        )}

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto p-3 sm:p-6 pb-24 md:pb-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation - hidden in Fullscreen Focus Mode */}
      {!isFullscreenFocus && (
        <BottomNav currentScreen={currentScreen} onNavigate={onNavigate} />
      )}

      {/* Global Modals & Dialogs */}
      <CommandMenu
        isOpen={isCommandMenuOpen}
        onClose={() => setIsCommandMenuOpen(false)}
        onNavigate={onNavigate}
        onOpenNewMission={onOpenNewMission}
        onOpenQuickPark={() => setIsQuickParkOpen(true)}
      />

      <QuickParkModal
        isOpen={isQuickParkOpen}
        onClose={() => setIsQuickParkOpen(false)}
        currentContext={`Screen: ${currentScreen}`}
      />

      <ShortcutsModal
        isOpen={isShortcutsOpen}
        onClose={() => setIsShortcutsOpen(false)}
      />

      <DevToolsModal
        isOpen={isDevToolsOpen}
        onClose={() => setIsDevToolsOpen(false)}
      />

      {/* Toast Notification Container */}
      <ToastContainer />
    </div>
  );
};
