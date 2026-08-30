import React, { useState, useEffect } from 'react';
import { Modal } from '@/components/common/Modal';
import { db } from '@/db/db';
import { broadcastSync } from '@/db/syncChannel';
import { showToast } from '@/hooks/useToast';
import { loadDemoData } from '@/db/seedData';
import { Database, Trash2, Sparkles, RefreshCw } from 'lucide-react';

interface DevToolsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DevToolsModal: React.FC<DevToolsModalProps> = ({ isOpen, onClose }) => {
  const [counts, setCounts] = useState<Record<string, number>>({});

  const refreshCounts = async () => {
    const tableCounts: Record<string, number> = {
      settings: await db.settings.count(),
      dailyPlans: await db.dailyPlans.count(),
      missions: await db.missions.count(),
      projects: await db.projects.count(),
      tasks: await db.tasks.count(),
      workSessions: await db.workSessions.count(),
      interruptions: await db.interruptions.count(),
      ideas: await db.ideas.count(),
      decisions: await db.decisions.count(),
      referenceSessions: await db.referenceSessions.count(),
      references: await db.references.count(),
      contentItems: await db.contentItems.count(),
      shipRecords: await db.shipRecords.count(),
      learningItems: await db.learningItems.count(),
    };
    setCounts(tableCounts);
  };

  useEffect(() => {
    if (isOpen) {
      refreshCounts();
    }
  }, [isOpen]);

  const handleSeed = async () => {
    await loadDemoData();
    showToast('Demo data injected.', 'success');
    refreshCounts();
  };

  const handleClearAll = async () => {
    if (window.confirm('Clear all test data in IndexedDB?')) {
      await Promise.all([
        db.dailyPlans.clear(),
        db.missions.clear(),
        db.projects.clear(),
        db.tasks.clear(),
        db.workSessions.clear(),
        db.interruptions.clear(),
        db.ideas.clear(),
        db.decisions.clear(),
        db.referenceSessions.clear(),
        db.references.clear(),
        db.contentItems.clear(),
        db.shipRecords.clear(),
        db.learningItems.clear(),
        db.learningSessions.clear(),
      ]);
      broadcastSync('DB_MUTATION', 'ALL');
      showToast('Database wiped.', 'info');
      refreshCounts();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Developer & Diagnostic Tooling"
      subtitle="Inspect live IndexedDB tables and simulate lifecycle events."
      maxWidth="md"
    >
      <div className="space-y-4 text-xs">
        {/* Table summary */}
        <div className="space-y-2 p-3 rounded-lg bg-bg-primary border border-border-subtle">
          <div className="flex items-center justify-between font-mono font-bold text-fg-primary pb-1 border-b border-border-subtle">
            <span className="flex items-center gap-1.5">
              <Database size={13} className="text-accent" />
              <span>IndexedDB Live Counts</span>
            </span>
            <button onClick={refreshCounts} className="p-1 hover:text-accent">
              <RefreshCw size={12} />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-1 font-mono text-[11px]">
            {Object.entries(counts).map(([name, count]) => (
              <div key={name} className="flex justify-between py-0.5 border-b border-border-subtle/30">
                <span className="text-fg-muted capitalize">{name}:</span>
                <span className="font-bold text-fg-primary">{count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleSeed}
            className="btn-secondary flex-1 !py-2 !text-xs font-mono"
          >
            <Sparkles size={13} className="text-accent" />
            <span>Seed Demo Data</span>
          </button>

          <button
            type="button"
            onClick={handleClearAll}
            className="btn-danger flex-1 !py-2 !text-xs font-mono"
          >
            <Trash2 size={13} />
            <span>Clear DB Tables</span>
          </button>
        </div>

        <div className="flex justify-end pt-2">
          <button type="button" onClick={onClose} className="btn-secondary">
            Close
          </button>
        </div>
      </div>
    </Modal>
  );
};
