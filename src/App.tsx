import React, { useState, useEffect } from 'react';
import { Shell } from '@/components/layout/Shell';
import { TodayScreen } from '@/components/screens/TodayScreen';
import { WhatNowScreen } from '@/components/screens/WhatNowScreen';
import { WorkScreen } from '@/components/screens/WorkScreen';
import { ParkScreen } from '@/components/screens/ParkScreen';
import { ThinkFirstScreen } from '@/components/screens/ThinkFirstScreen';
import { ProjectsScreen } from '@/components/screens/ProjectsScreen';
import { ProjectDetailScreen } from '@/components/screens/ProjectDetailScreen';
import { ShipScreen } from '@/components/screens/ShipScreen';
import { ReferencesScreen } from '@/components/screens/ReferencesScreen';
import { LearningScreen } from '@/components/screens/LearningScreen';
import { HistoryScreen } from '@/components/screens/HistoryScreen';
import { SettingsScreen } from '@/components/screens/SettingsScreen';
import { ensureSettings } from '@/db/db';
import { OnboardingModal } from '@/components/screens/OnboardingModal';
import { useWorkSession } from '@/hooks/useWorkSession';
import { useSettings } from '@/hooks/useDb';
import type { ScreenId } from '@/types';

export const App: React.FC = () => {
  const { settings } = useSettings();
  const [currentScreen, setCurrentScreen] = useState<ScreenId>('now');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [isFullscreenFocus, setIsFullscreenFocus] = useState(false);
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);

  const {
    activeSession,
    startSession,
    pauseSession,
    resumeSession,
  } = useWorkSession();

  // Initialize singleton settings if missing
  useEffect(() => {
    ensureSettings();
  }, []);

  // Check onboarding
  useEffect(() => {
    if (settings && !settings.hasCompletedOnboarding) {
      setIsOnboardingOpen(true);
    }
  }, [settings]);

  // Apply theme classes and accent color variable
  useEffect(() => {
    if (settings) {
      document.documentElement.classList.remove('theme-oled', 'theme-slate');
      if (settings.themeMode === 'oled') document.documentElement.classList.add('theme-oled');
      if (settings.themeMode === 'slate') document.documentElement.classList.add('theme-slate');
      if (settings.accentColor) {
        document.documentElement.style.setProperty('--color-accent', settings.accentColor);
      }
    }
  }, [settings]);

  const handleNavigate = (screen: ScreenId) => {
    setCurrentScreen(screen);
    // If navigating away from work screen, exit fullscreen if active
    if (screen !== 'work') {
      setIsFullscreenFocus(false);
    }
  };

  const handleSelectProject = (projId: string) => {
    setSelectedProjectId(projId);
    setCurrentScreen('project-detail');
  };

  const handleStartSession = (params: {
    taskTitle: string;
    nextPhysicalAction: string;
    targetDurationMinutes?: number;
    taskId?: string;
    missionId?: string;
    projectId?: string;
    projectName?: string;
  }) => {
    startSession(params);
    setCurrentScreen('work');
  };

  const handleToggleTimer = () => {
    if (activeSession) {
      if (activeSession.isPaused) {
        resumeSession();
      } else {
        pauseSession();
      }
    }
  };

  return (
    <>
      <Shell
        currentScreen={currentScreen}
        onNavigate={handleNavigate}
        isFullscreenFocus={isFullscreenFocus}
        onOpenNewMission={() => setCurrentScreen('today')}
        onToggleTimer={handleToggleTimer}
      >
        {currentScreen === 'today' && (
          <TodayScreen
            onNavigate={handleNavigate}
            onStartSession={handleStartSession}
            onOpenQuickPark={() => {}}
          />
        )}

        {currentScreen === 'now' && (
          <WhatNowScreen
            onNavigate={handleNavigate}
            onStartSession={handleStartSession}
            onOpenQuickPark={() => {}}
          />
        )}

        {currentScreen === 'work' && (
          <WorkScreen
            onNavigate={handleNavigate}
            onOpenQuickPark={() => {}}
            isFullscreen={isFullscreenFocus}
            onToggleFullscreen={() => setIsFullscreenFocus(!isFullscreenFocus)}
          />
        )}

        {currentScreen === 'park' && (
          <ParkScreen
            onNavigate={handleNavigate}
            onSelectProject={handleSelectProject}
          />
        )}

        {currentScreen === 'think' && (
          <ThinkFirstScreen onNavigate={handleNavigate} />
        )}

        {currentScreen === 'projects' && (
          <ProjectsScreen
            onNavigate={handleNavigate}
            onSelectProject={handleSelectProject}
            onStartSession={handleStartSession}
          />
        )}

        {currentScreen === 'project-detail' && selectedProjectId && (
          <ProjectDetailScreen
            projectId={selectedProjectId}
            onNavigate={handleNavigate}
            onBack={() => setCurrentScreen('projects')}
            onStartSession={handleStartSession}
          />
        )}

        {currentScreen === 'ship' && (
          <ShipScreen
            onNavigate={handleNavigate}
            onSelectProject={handleSelectProject}
          />
        )}

        {currentScreen === 'references' && (
          <ReferencesScreen
            onNavigate={handleNavigate}
            onStartSession={handleStartSession}
          />
        )}

        {currentScreen === 'learning' && (
          <LearningScreen
            onNavigate={handleNavigate}
            onStartSession={handleStartSession}
          />
        )}

        {currentScreen === 'history' && (
          <HistoryScreen onNavigate={handleNavigate} />
        )}

        {currentScreen === 'settings' && (
          <SettingsScreen onNavigate={handleNavigate} />
        )}
      </Shell>

      {/* Onboarding Dialog */}
      <OnboardingModal
        isOpen={isOnboardingOpen}
        onComplete={() => setIsOnboardingOpen(false)}
      />
    </>
  );
};
