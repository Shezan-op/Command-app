import React from 'react';
import {
  Calendar,
  Compass,
  Zap,
  Lightbulb,
  Brain,
  FolderGit2,
  Ship,
  Image as ImageIcon,
  BookOpen,
  History,
  Settings,
} from 'lucide-react';
import type { ScreenId } from '@/types';

interface SidebarProps {
  currentScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentScreen, onNavigate }) => {
  const primaryNav = [
    { id: 'today' as ScreenId, label: 'Today', icon: Calendar, badge: 'Max 3' },
    { id: 'now' as ScreenId, label: 'What Now?', icon: Compass, highlight: true },
    { id: 'work' as ScreenId, label: 'Work Mode', icon: Zap },
    { id: 'park' as ScreenId, label: 'Park & Review', icon: Lightbulb },
  ];

  const executionNav = [
    { id: 'think' as ScreenId, label: 'Think First', icon: Brain },
    { id: 'projects' as ScreenId, label: 'Projects & Vision', icon: FolderGit2 },
    { id: 'ship' as ScreenId, label: 'Ship System', icon: Ship },
  ];

  const supportNav = [
    { id: 'references' as ScreenId, label: 'Inspiration Budget', icon: ImageIcon },
    { id: 'learning' as ScreenId, label: 'Learning OS', icon: BookOpen },
    { id: 'history' as ScreenId, label: 'History & Review', icon: History },
    { id: 'settings' as ScreenId, label: 'Settings & Data', icon: Settings },
  ];

  return (
    <aside className="hidden md:flex flex-col w-60 lg:w-64 bg-bg-secondary/60 border-r border-border-subtle shrink-0 p-3 space-y-6 select-none overflow-y-auto">
      {/* Primary Execution Section */}
      <div>
        <span className="text-[10px] font-mono font-bold text-fg-muted uppercase tracking-wider px-3 mb-2 block">
          Execution Engine
        </span>
        <nav className="space-y-1">
          {primaryNav.map((item) => {
            const Icon = item.icon;
            const isActive = currentScreen === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-accent/15 text-accent border border-accent/30 font-bold'
                    : item.highlight
                    ? 'text-fg-primary bg-bg-tertiary/70 hover:bg-bg-hover hover:text-accent'
                    : 'text-fg-secondary hover:text-fg-primary hover:bg-bg-tertiary'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon size={16} className={isActive ? 'text-accent' : 'text-fg-muted'} />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span className="text-[10px] font-mono bg-bg-primary px-1.5 py-0.2 rounded border border-border-subtle text-fg-muted">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Structured Action Section */}
      <div>
        <span className="text-[10px] font-mono font-bold text-fg-muted uppercase tracking-wider px-3 mb-2 block">
          Project & Scope
        </span>
        <nav className="space-y-1">
          {executionNav.map((item) => {
            const Icon = item.icon;
            const isActive = currentScreen === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-accent/15 text-accent border border-accent/30 font-bold'
                    : 'text-fg-secondary hover:text-fg-primary hover:bg-bg-tertiary'
                }`}
              >
                <Icon size={16} className={isActive ? 'text-accent' : 'text-fg-muted'} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Support & Knowledge Section */}
      <div>
        <span className="text-[10px] font-mono font-bold text-fg-muted uppercase tracking-wider px-3 mb-2 block">
          Knowledge & Truth
        </span>
        <nav className="space-y-1">
          {supportNav.map((item) => {
            const Icon = item.icon;
            const isActive = currentScreen === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-accent/15 text-accent border border-accent/30 font-bold'
                    : 'text-fg-secondary hover:text-fg-primary hover:bg-bg-tertiary'
                }`}
              >
                <Icon size={16} className={isActive ? 'text-accent' : 'text-fg-muted'} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer Quote / Discipline Reminder */}
      <div className="mt-auto pt-4 border-t border-border-subtle/50 px-2">
        <div className="p-3 rounded-lg bg-bg-primary/60 border border-border-subtle">
          <p className="text-[11px] text-fg-muted leading-relaxed font-mono">
            &ldquo;Could be better&rdquo; is not a valid reason to avoid shipping.
          </p>
        </div>
      </div>
    </aside>
  );
};
