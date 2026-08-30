import React, { useState, useEffect, useMemo } from 'react';
import {
  Compass,
  Zap,
  Lightbulb,
  PlusCircle,
  Ship,
  Brain,
  FolderGit2,
  BookOpen,
  Image as ImageIcon,
  History,
  Settings,
  Search,
  X,
} from 'lucide-react';
import type { ScreenId } from '@/types';
import { db } from '@/db/db';

interface CommandMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (screen: ScreenId) => void;
  onOpenNewMission: () => void;
  onOpenQuickPark: () => void;
}

interface SearchMatch {
  id: string;
  type: string;
  title: string;
  subtitle?: string;
  targetScreen: ScreenId;
}

export const CommandMenu: React.FC<CommandMenuProps> = ({
  isOpen,
  onClose,
  onNavigate,
  onOpenNewMission,
  onOpenQuickPark,
}) => {
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchMatch[]>([]);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setSearchResults([]);
    }
  }, [isOpen]);

  // Perform quick local entity search when query is typed
  useEffect(() => {
    if (!query.trim() || query.length < 2) {
      setSearchResults([]);
      return;
    }

    const term = query.toLowerCase();
    let isMounted = true;

    (async () => {
      const results: SearchMatch[] = [];

      // Search Projects
      const projects = await db.projects.toArray();
      projects.forEach((p) => {
        if (p.name.toLowerCase().includes(term) || p.description.toLowerCase().includes(term)) {
          results.push({
            id: p.id,
            type: 'PROJECT',
            title: p.name,
            subtitle: p.desiredOutcome || p.currentPhase,
            targetScreen: 'projects',
          });
        }
      });

      // Search Missions
      const missions = await db.missions.toArray();
      missions.forEach((m) => {
        if (m.title.toLowerCase().includes(term) || m.nextPhysicalAction.toLowerCase().includes(term)) {
          results.push({
            id: m.id,
            type: 'MISSION',
            title: m.title,
            subtitle: m.nextPhysicalAction,
            targetScreen: 'today',
          });
        }
      });

      // Search Ideas
      const ideas = await db.ideas.toArray();
      ideas.forEach((i) => {
        if (i.title.toLowerCase().includes(term) || (i.note && i.note.toLowerCase().includes(term))) {
          results.push({
            id: i.id,
            type: 'PARKED IDEA',
            title: i.title,
            subtitle: i.sourceContext,
            targetScreen: 'park',
          });
        }
      });

      // Search Learning
      const learning = await db.learningItems.toArray();
      learning.forEach((l) => {
        if (l.topic.toLowerCase().includes(term) || l.resourceTitle.toLowerCase().includes(term)) {
          results.push({
            id: l.id,
            type: 'LEARNING',
            title: l.topic,
            subtitle: l.currentLesson,
            targetScreen: 'learning',
          });
        }
      });

      if (isMounted) {
        setSearchResults(results.slice(0, 8));
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [query]);

  const defaultCommands = useMemo(() => [
    {
      id: 'now',
      title: 'What Should I Do Now?',
      subtitle: 'Smart next-action algorithm selector',
      icon: Compass,
      shortcut: 'W',
      action: () => {
        onNavigate('now');
        onClose();
      },
    },
    {
      id: 'work',
      title: 'Enter Work Mode',
      subtitle: 'Distraction-free focus timer',
      icon: Zap,
      shortcut: 'Space',
      action: () => {
        onNavigate('work');
        onClose();
      },
    },
    {
      id: 'new_mission',
      title: 'Create Today Mission',
      subtitle: 'Add to today max-3 execution list',
      icon: PlusCircle,
      shortcut: 'N',
      action: () => {
        onClose();
        onOpenNewMission();
      },
    },
    {
      id: 'park_idea',
      title: 'Park Stray Idea',
      subtitle: 'Instant distraction capture',
      icon: Lightbulb,
      shortcut: 'P',
      action: () => {
        onClose();
        onOpenQuickPark();
      },
    },
    {
      id: 'ship',
      title: 'Ready to Ship',
      subtitle: 'Checklist and anti-polish defense',
      icon: Ship,
      shortcut: 'S',
      action: () => {
        onNavigate('ship');
        onClose();
      },
    },
    {
      id: 'think',
      title: 'Think First (Anti-AI Gate)',
      subtitle: 'Rebuild independent reasoning',
      icon: Brain,
      shortcut: 'T',
      action: () => {
        onNavigate('think');
        onClose();
      },
    },
    {
      id: 'projects',
      title: 'Projects & Vision Control',
      subtitle: 'Must-have vs fantasy scope',
      icon: FolderGit2,
      action: () => {
        onNavigate('projects');
        onClose();
      },
    },
    {
      id: 'references',
      title: 'Inspiration Budget',
      subtitle: '5-reference limiter to stop doomscrolling',
      icon: ImageIcon,
      action: () => {
        onNavigate('references');
        onClose();
      },
    },
    {
      id: 'learning',
      title: 'Learning OS',
      subtitle: 'Watch → Recall → Build Proof',
      icon: BookOpen,
      action: () => {
        onNavigate('learning');
        onClose();
      },
    },
    {
      id: 'history',
      title: 'History & Weekly Review',
      subtitle: 'Truthful execution logs and metrics',
      icon: History,
      action: () => {
        onNavigate('history');
        onClose();
      },
    },
    {
      id: 'settings',
      title: 'Settings & Data Export',
      subtitle: 'Backup, restore, preferences',
      icon: Settings,
      action: () => {
        onNavigate('settings');
        onClose();
      },
    },
  ], [onNavigate, onClose, onOpenNewMission, onOpenQuickPark]);

  const filteredCommands = useMemo(() => {
    if (!query.trim()) return defaultCommands;
    const term = query.toLowerCase();
    return defaultCommands.filter(
      (c) => c.title.toLowerCase().includes(term) || c.subtitle.toLowerCase().includes(term)
    );
  }, [defaultCommands, query]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 p-3 bg-black/80 backdrop-blur-sm animate-in fade-in duration-100"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-bg-secondary border border-border-strong rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh] animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search input header */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-border-subtle bg-bg-secondary">
          <Search size={18} className="text-fg-muted shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command, project name, task, or search term..."
            className="w-full bg-transparent text-sm text-fg-primary placeholder-fg-muted outline-none font-medium"
            autoFocus
          />
          {query ? (
            <button onClick={() => setQuery('')} className="text-fg-muted hover:text-fg-primary p-1">
              <X size={16} />
            </button>
          ) : (
            <kbd className="hidden sm:inline-block font-mono text-[10px] bg-bg-tertiary px-1.5 py-0.5 rounded border border-border-subtle text-fg-muted">
              ESC
            </kbd>
          )}
        </div>

        {/* Results / Commands list */}
        <div className="overflow-y-auto p-2 space-y-1 divide-y divide-border-subtle/40">
          {searchResults.length > 0 && (
            <div className="pb-2">
              <span className="text-[10px] font-mono font-bold text-fg-muted uppercase tracking-wider px-2 py-1 block">
                Matching Records
              </span>
              {searchResults.map((item) => (
                <button
                  key={`${item.type}_${item.id}`}
                  onClick={() => {
                    onNavigate(item.targetScreen);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between p-2.5 rounded-lg hover:bg-bg-tertiary text-left transition-colors group"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono bg-accent/15 text-accent px-1.5 py-0.5 rounded font-semibold">
                        {item.type}
                      </span>
                      <span className="text-sm font-semibold text-fg-primary group-hover:text-accent transition-colors">
                        {item.title}
                      </span>
                    </div>
                    {item.subtitle && (
                      <p className="text-xs text-fg-secondary mt-0.5 line-clamp-1">{item.subtitle}</p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}

          <div className="pt-2">
            <span className="text-[10px] font-mono font-bold text-fg-muted uppercase tracking-wider px-2 py-1 block">
              Commands & Navigation
            </span>
            {filteredCommands.length === 0 && searchResults.length === 0 ? (
              <div className="p-6 text-center text-xs text-fg-muted">
                No commands or items found for "{query}"
              </div>
            ) : (
              filteredCommands.map((cmd) => {
                const Icon = cmd.icon;
                return (
                  <button
                    key={cmd.id}
                    onClick={cmd.action}
                    className="w-full flex items-center justify-between p-2.5 rounded-lg hover:bg-bg-tertiary text-left transition-colors group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-md bg-bg-tertiary text-fg-secondary group-hover:text-accent group-hover:bg-bg-hover transition-colors">
                        <Icon size={16} />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-fg-primary group-hover:text-fg-primary">
                          {cmd.title}
                        </div>
                        <div className="text-xs text-fg-muted">{cmd.subtitle}</div>
                      </div>
                    </div>
                    {cmd.shortcut && (
                      <kbd className="hidden sm:inline-block font-mono text-[11px] bg-bg-primary px-2 py-0.5 rounded border border-border-subtle text-fg-muted font-bold">
                        {cmd.shortcut}
                      </kbd>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
