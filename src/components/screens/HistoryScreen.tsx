import React, { useState, useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  History,
  Zap,
  Ship,
  Brain,
  AlertTriangle,
  Search,
  FileText,
} from 'lucide-react';
import { db } from '@/db/db';
import { Modal } from '@/components/common/Modal';
import { EmptyState } from '@/components/common/EmptyState';
import type { ScreenId } from '@/types';

interface HistoryScreenProps {
  onNavigate: (screen: ScreenId) => void;
}

export const HistoryScreen: React.FC<HistoryScreenProps> = () => {
  const [filterType, setFilterType] = useState<'all' | 'sessions' | 'ships' | 'decisions' | 'interruptions'>('all');
  const [timeRange, setTimeRange] = useState<'all' | '7d' | '30d'>('7d');
  const [searchQuery, setSearchQuery] = useState('');
  const [isWeeklyReviewModalOpen, setIsWeeklyReviewModalOpen] = useState(false);

  // Load records from all tables
  const workSessions = useLiveQuery(async () => db.workSessions.toArray(), []);
  const shipRecords = useLiveQuery(async () => db.shipRecords.toArray(), []);
  const decisions = useLiveQuery(async () => db.decisions.toArray(), []);
  const interruptions = useLiveQuery(async () => db.interruptions.toArray(), []);
  const missions = useLiveQuery(async () => db.missions.toArray(), []);

  // Time boundary calculation
  const cutoffTime = useMemo(() => {
    if (timeRange === '7d') return Date.now() - 7 * 86400000;
    if (timeRange === '30d') return Date.now() - 30 * 86400000;
    return 0;
  }, [timeRange]);

  // Aggregate metrics
  const metrics = useMemo(() => {
    const validSessions = (workSessions || []).filter(
      (s) => s.isCompleted && new Date(s.startedAt).getTime() >= cutoffTime
    );

    const totalActiveMs = validSessions.reduce((sum, s) => sum + (s.activeElapsedMs || 0), 0);
    const totalFocusMinutes = Math.round(totalActiveMs / 60000);

    const validShips = (shipRecords || []).filter(
      (s) => new Date(s.shippedAt).getTime() >= cutoffTime
    );

    const validDecisions = (decisions || []).filter(
      (d) => new Date(d.createdAt).getTime() >= cutoffTime
    );

    const validInterruptions = (interruptions || []).filter(
      (i) => new Date(i.timestamp).getTime() >= cutoffTime
    );

    // Group distractions by category
    const distractionTally: Record<string, number> = {};
    validInterruptions.forEach((i) => {
      distractionTally[i.reason] = (distractionTally[i.reason] || 0) + (i.durationMinutes || 5);
    });

    let topDistraction = 'None';
    let topDistractionMins = 0;
    Object.entries(distractionTally).forEach(([cat, mins]) => {
      if (mins > topDistractionMins) {
        topDistraction = cat.replace('_', ' ');
        topDistractionMins = mins;
      }
    });

    const completedMissions = (missions || []).filter(
      (m) => m.status === 'done' && new Date(m.createdAt).getTime() >= cutoffTime
    ).length;

    return {
      focusMinutes: totalFocusMinutes,
      sessionsCount: validSessions.length,
      shippedCount: validShips.length,
      decisionsCount: validDecisions.length,
      interruptionsCount: validInterruptions.length,
      topDistraction,
      topDistractionMins,
      completedMissions,
    };
  }, [workSessions, shipRecords, decisions, interruptions, missions, cutoffTime]);

  // Unified timeline stream
  interface TimelineItem {
    id: string;
    type: 'session' | 'ship' | 'decision' | 'interruption';
    title: string;
    subtitle?: string;
    timestamp: string;
    detail?: string;
  }

  const timelineItems: TimelineItem[] = useMemo(() => {
    const items: TimelineItem[] = [];

    if (filterType === 'all' || filterType === 'sessions') {
      (workSessions || []).forEach((s) => {
        if (s.isCompleted && new Date(s.startedAt).getTime() >= cutoffTime) {
          const mins = Math.round((s.activeElapsedMs || 0) / 60000);
          items.push({
            id: s.id,
            type: 'session',
            title: `Focused Session: ${s.taskTitle}`,
            subtitle: `${s.projectName || 'General'} • ${mins} minutes logged`,
            timestamp: s.startedAt,
            detail: s.nextPhysicalAction,
          });
        }
      });
    }

    if (filterType === 'all' || filterType === 'ships') {
      (shipRecords || []).forEach((sh) => {
        if (new Date(sh.shippedAt).getTime() >= cutoffTime) {
          items.push({
            id: sh.id,
            type: 'ship',
            title: `SHIPPED: ${sh.projectName}`,
            subtitle: `Shipped to ${sh.destination}`,
            timestamp: sh.shippedAt,
            detail: sh.whatWasShipped,
          });
        }
      });
    }

    if (filterType === 'all' || filterType === 'decisions') {
      (decisions || []).forEach((d) => {
        if (new Date(d.createdAt).getTime() >= cutoffTime) {
          items.push({
            id: d.id,
            type: 'decision',
            title: `Decision Committed: ${d.question}`,
            subtitle: `Hypothesis: ${d.initialBelief}`,
            timestamp: d.createdAt,
            detail: d.finalDecision,
          });
        }
      });
    }

    if (filterType === 'all' || filterType === 'interruptions') {
      (interruptions || []).forEach((i) => {
        if (new Date(i.timestamp).getTime() >= cutoffTime) {
          items.push({
            id: i.id,
            type: 'interruption',
            title: `Interruption: ${i.reason.replace('_', ' ')}`,
            subtitle: `${i.durationMinutes || 5} min distraction away from task`,
            timestamp: i.timestamp,
            detail: i.customReason,
          });
        }
      });
    }

    // Sort descending by timestamp
    items.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return items.filter(
        (it) =>
          it.title.toLowerCase().includes(q) ||
          (it.subtitle && it.subtitle.toLowerCase().includes(q)) ||
          (it.detail && it.detail.toLowerCase().includes(q))
      );
    }

    return items;
  }, [workSessions, shipRecords, decisions, interruptions, filterType, cutoffTime, searchQuery]);

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-150">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-bg-secondary border border-border-subtle p-5 rounded-xl">
        <div>
          <div className="flex items-center gap-2 text-accent font-mono text-xs font-bold uppercase tracking-wider mb-1">
            <History size={14} />
            <span>TRUTHFUL EXECUTION METRICS</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-fg-primary tracking-tight">
            History & Weekly Review
          </h1>
          <p className="text-xs sm:text-sm text-fg-secondary mt-1">
            Zero fake productivity percentages. Truthful calculations derived directly from your IndexedDB records.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsWeeklyReviewModalOpen(true)}
          className="btn-primary shrink-0"
        >
          <FileText size={16} />
          <span>Weekly Review Generator</span>
        </button>
      </div>

      {/* Time Range Selector & Metric Cards */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-fg-muted">
            Execution Performance
          </span>

          <div className="flex items-center gap-1 bg-bg-secondary p-1 rounded-lg border border-border-subtle text-xs font-mono">
            {[
              { id: '7d' as const, label: 'Last 7 Days' },
              { id: '30d' as const, label: 'Last 30 Days' },
              { id: 'all' as const, label: 'All Time' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTimeRange(t.id)}
                className={`px-2.5 py-1 rounded font-semibold transition-colors ${
                  timeRange === t.id
                    ? 'bg-accent text-bg-primary font-bold'
                    : 'text-fg-secondary hover:text-fg-primary'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="commander-card p-4 space-y-1 bg-bg-secondary">
            <span className="text-[10px] font-mono uppercase text-fg-muted font-bold block">
              Focused Work
            </span>
            <div className="text-2xl font-black text-fg-primary font-mono">
              {metrics.focusMinutes} <span className="text-xs font-normal text-fg-muted">min</span>
            </div>
            <span className="text-[10px] text-fg-secondary font-mono block">
              Across {metrics.sessionsCount} sessions
            </span>
          </div>

          <div className="commander-card p-4 space-y-1 bg-bg-secondary border-emerald-500/30">
            <span className="text-[10px] font-mono uppercase text-emerald-400 font-bold block">
              Projects Shipped
            </span>
            <div className="text-2xl font-black text-emerald-400 font-mono">
              {metrics.shippedCount}
            </div>
            <span className="text-[10px] text-fg-secondary font-mono block">
              {metrics.completedMissions} missions completed
            </span>
          </div>

          <div className="commander-card p-4 space-y-1 bg-bg-secondary">
            <span className="text-[10px] font-mono uppercase text-fg-muted font-bold block">
              Decisions Made
            </span>
            <div className="text-2xl font-black text-accent font-mono">
              {metrics.decisionsCount}
            </div>
            <span className="text-[10px] text-fg-secondary font-mono block">
              Committed locally
            </span>
          </div>

          <div className="commander-card p-4 space-y-1 bg-bg-secondary border-amber-500/30">
            <span className="text-[10px] font-mono uppercase text-amber-400 font-bold block">
              Top Distraction
            </span>
            <div className="text-lg font-black text-amber-400 font-mono capitalize truncate">
              {metrics.topDistraction}
            </div>
            <span className="text-[10px] text-fg-secondary font-mono block">
              {metrics.interruptionsCount} interruptions logged
            </span>
          </div>
        </div>
      </div>

      {/* Filter Tabs & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border-subtle pb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all' as const, label: 'All Events' },
            { id: 'sessions' as const, label: 'Focus Sessions' },
            { id: 'ships' as const, label: 'Ship Records' },
            { id: 'decisions' as const, label: 'Decisions' },
            { id: 'interruptions' as const, label: 'Interruptions' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterType(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-mono transition-colors ${
                filterType === tab.id
                  ? 'bg-accent text-bg-primary font-bold'
                  : 'bg-bg-secondary text-fg-secondary hover:text-fg-primary hover:bg-bg-tertiary'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-60">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-muted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search history stream..."
            className="commander-input !pl-8 !py-1.5 !text-xs"
          />
        </div>
      </div>

      {/* Unified Activity Stream */}
      {timelineItems.length === 0 ? (
        <EmptyState
          icon={History}
          title="No Activity Found"
          description="Complete work sessions, ship projects, or commit decisions to build your permanent execution timeline."
        />
      ) : (
        <div className="space-y-3">
          {timelineItems.map((item) => {
            const icon = {
              session: <Zap size={14} className="text-accent" />,
              ship: <Ship size={14} className="text-emerald-400" />,
              decision: <Brain size={14} className="text-purple-400" />,
              interruption: <AlertTriangle size={14} className="text-amber-400" />,
            }[item.type];

            return (
              <div
                key={`${item.type}_${item.id}`}
                className="commander-card space-y-2 border-border-subtle bg-bg-secondary p-4 flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-bg-primary border border-border-subtle shrink-0 mt-0.5">
                    {icon}
                  </div>
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-fg-primary tracking-tight">
                        {item.title}
                      </span>
                    </div>
                    {item.subtitle && (
                      <p className="text-xs text-fg-secondary font-mono">{item.subtitle}</p>
                    )}
                    {item.detail && (
                      <p className="text-xs text-fg-muted font-mono pt-1 line-clamp-2">
                        {item.detail}
                      </p>
                    )}
                  </div>
                </div>

                <span className="text-[11px] font-mono text-fg-muted shrink-0">
                  {new Date(item.timestamp).toLocaleString([], {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Weekly Review Modal */}
      <Modal
        isOpen={isWeeklyReviewModalOpen}
        onClose={() => setIsWeeklyReviewModalOpen(false)}
        title="Weekly Execution Review"
        subtitle="Tactical reflection based on actual stored data."
        maxWidth="lg"
      >
        <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1 text-xs">
          <div className="p-4 rounded-xl bg-bg-primary border border-border-subtle space-y-3">
            <div>
              <span className="font-mono font-bold text-accent uppercase block mb-1">
                1. What got shipped this week?
              </span>
              <p className="text-fg-primary font-bold">
                {metrics.shippedCount > 0
                  ? `${metrics.shippedCount} verified deliverables pushed to production.`
                  : 'Zero deliverables shipped. Prioritize finishing in-flight projects.'}
              </p>
            </div>

            <div>
              <span className="font-mono font-bold text-accent uppercase block mb-1">
                2. Where did execution time actually go?
              </span>
              <p className="text-fg-secondary">
                {metrics.focusMinutes} focused minutes logged across {metrics.sessionsCount} deep work sessions.
              </p>
            </div>

            <div>
              <span className="font-mono font-bold text-accent uppercase block mb-1">
                3. Which distraction appeared most frequently?
              </span>
              <p className="text-fg-secondary">
                Top interruption: <span className="font-bold text-amber-400 capitalize">{metrics.topDistraction}</span> ({metrics.topDistractionMins} min logged away from focus).
              </p>
            </div>

            <div>
              <span className="font-mono font-bold text-accent uppercase block mb-1">
                4. Stuck projects / What should be killed?
              </span>
              <p className="text-fg-secondary">
                Review any project in "Active" with zero sessions in 14 days and move it to Graveyard to eliminate cognitive drag.
              </p>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => setIsWeeklyReviewModalOpen(false)}
              className="btn-primary"
            >
              Done Reviewing
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
