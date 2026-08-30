import React, { useState } from 'react';
import {
  Calendar,
  Compass,
  Zap,
  Lightbulb,
  MoreHorizontal,
  Brain,
  FolderGit2,
  Ship,
  Image as ImageIcon,
  BookOpen,
  History,
  Settings,
  X,
} from 'lucide-react';
import type { ScreenId } from '@/types';

interface BottomNavProps {
  currentScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ currentScreen, onNavigate }) => {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const mainItems = [
    { id: 'today' as ScreenId, label: 'Today', icon: Calendar },
    { id: 'now' as ScreenId, label: 'Now', icon: Compass, isCentral: true },
    { id: 'work' as ScreenId, label: 'Work', icon: Zap },
    { id: 'park' as ScreenId, label: 'Park', icon: Lightbulb },
  ];

  const drawerItems = [
    { id: 'think' as ScreenId, label: 'Think First (Anti-AI)', icon: Brain },
    { id: 'projects' as ScreenId, label: 'Projects & Vision', icon: FolderGit2 },
    { id: 'ship' as ScreenId, label: 'Ship System', icon: Ship },
    { id: 'references' as ScreenId, label: 'Inspiration Budget', icon: ImageIcon },
    { id: 'learning' as ScreenId, label: 'Learning OS', icon: BookOpen },
    { id: 'history' as ScreenId, label: 'History & Review', icon: History },
    { id: 'settings' as ScreenId, label: 'Settings & Data', icon: Settings },
  ];

  const isDrawerActive = drawerItems.some((item) => item.id === currentScreen);

  return (
    <>
      {/* Drawer backdrop */}
      {isDrawerOpen && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-black/70 backdrop-blur-xs animate-in fade-in"
          onClick={() => setIsDrawerOpen(false)}
        />
      )}

      {/* Drawer content */}
      {isDrawerOpen && (
        <div className="md:hidden fixed bottom-16 left-0 right-0 z-40 bg-bg-secondary border-t border-border-strong rounded-t-2xl p-4 shadow-2xl animate-in slide-in-from-bottom duration-200">
          <div className="flex items-center justify-between pb-3 border-b border-border-subtle mb-3">
            <span className="text-xs font-mono font-bold text-fg-muted uppercase tracking-wider">
              More Workflows
            </span>
            <button
              onClick={() => setIsDrawerOpen(false)}
              className="p-1 text-fg-muted hover:text-fg-primary rounded-md"
              aria-label="Close menu"
            >
              <X size={16} />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {drawerItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentScreen === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onNavigate(item.id);
                    setIsDrawerOpen(false);
                  }}
                  className={`flex items-center gap-2.5 p-3 rounded-lg text-xs font-semibold text-left transition-colors ${
                    isActive
                      ? 'bg-accent/15 text-accent border border-accent/30 font-bold'
                      : 'bg-bg-tertiary/70 text-fg-secondary hover:text-fg-primary hover:bg-bg-hover'
                  }`}
                >
                  <Icon size={16} className={isActive ? 'text-accent' : 'text-fg-muted'} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Bottom Nav Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around bg-bg-secondary/95 backdrop-blur-md border-t border-border-subtle px-2 py-1.5 pb-safe">
        {mainItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentScreen === item.id;

          if (item.isCentral) {
            return (
              <button
                key={item.id}
                onClick={() => {
                  onNavigate(item.id);
                  setIsDrawerOpen(false);
                }}
                className={`flex flex-col items-center justify-center -mt-4 px-3 py-1.5 rounded-full ${
                  isActive
                    ? 'bg-accent text-bg-primary shadow-lg shadow-accent/20'
                    : 'bg-bg-tertiary text-fg-primary border border-border-strong'
                } min-w-[54px] min-h-[50px] transition-transform active:scale-95`}
              >
                <Icon size={20} className={isActive ? 'text-bg-primary' : 'text-accent'} />
                <span className="text-[10px] font-bold mt-0.5 font-mono uppercase">
                  {item.label}
                </span>
              </button>
            );
          }

          return (
            <button
              key={item.id}
              onClick={() => {
                onNavigate(item.id);
                setIsDrawerOpen(false);
              }}
              className={`flex flex-col items-center justify-center min-w-[50px] min-h-[44px] px-2 py-1 rounded-lg text-xs transition-colors ${
                isActive ? 'text-accent font-bold' : 'text-fg-muted hover:text-fg-secondary'
              }`}
            >
              <Icon size={18} />
              <span className="text-[10px] font-medium mt-0.5">{item.label}</span>
            </button>
          );
        })}

        {/* More drawer toggle */}
        <button
          onClick={() => setIsDrawerOpen(!isDrawerOpen)}
          className={`flex flex-col items-center justify-center min-w-[50px] min-h-[44px] px-2 py-1 rounded-lg text-xs transition-colors ${
            isDrawerActive || isDrawerOpen
              ? 'text-accent font-bold'
              : 'text-fg-muted hover:text-fg-secondary'
          }`}
          aria-label="More navigation options"
        >
          <MoreHorizontal size={18} />
          <span className="text-[10px] font-medium mt-0.5">More</span>
        </button>
      </nav>
    </>
  );
};
