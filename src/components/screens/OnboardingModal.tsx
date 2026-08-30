import React, { useState } from 'react';
import { Modal } from '@/components/common/Modal';
import { db } from '@/db/db';
import { broadcastSync } from '@/db/syncChannel';
import { showToast } from '@/hooks/useToast';
import { ArrowRight, Flame, Sparkles } from 'lucide-react';
import type { UserSettings, Mission } from '@/types';

interface OnboardingModalProps {
  isOpen: boolean;
  onComplete: () => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({ isOpen, onComplete }) => {
  const [step, setStep] = useState(1);

  // Field values
  const [commanderName, setCommanderName] = useState('Commander');
  const [workHoursStart, setWorkHoursStart] = useState('09:00');
  const [workHoursEnd, setWorkHoursEnd] = useState('18:00');
  const [labelWork, setLabelWork] = useState('Deep Work');
  const [labelLearning, setLabelLearning] = useState('Daily Lesson Output');
  const [labelBody, setLabelBody] = useState('Physical Training');
  const [labelMindfulness, setLabelMindfulness] = useState('Prayer / Stillness');
  const [labelPersonal, setLabelPersonal] = useState('Personal Logistics');

  // First mission
  const [firstMissionTitle, setFirstMissionTitle] = useState('');
  const [firstMissionAction, setFirstMissionAction] = useState('');

  if (!isOpen) return null;

  const handleFinish = async (e: React.FormEvent) => {
    e.preventDefault();

    const now = new Date().toISOString();
    const todayStr = now.split('T')[0];

    // Update settings
    const currentSettings = await db.settings.get('commander_settings');
    const updatedSettings: UserSettings = {
      ...(currentSettings || ({} as UserSettings)),
      id: 'commander_settings',
      commanderName: commanderName.trim() || 'Commander',
      workHoursStart,
      workHoursEnd,
      defaultSessionDuration: 25,
      maxDailyMissions: 3,
      referenceLimit: 5,
      referenceUnlockWorkMinutes: 30,
      accentColor: '#F59E0B',
      themeMode: 'dark',
      weekStartsOnMonday: true,
      dailyMinimumLabels: {
        work: labelWork.trim() || 'Deep Work',
        learning: labelLearning.trim() || 'Daily Lesson Output',
        body: labelBody.trim() || 'Physical Training',
        mindfulness: labelMindfulness.trim() || 'Prayer / Stillness',
        personal: labelPersonal.trim() || 'Personal Logistics',
      },
      keyboardShortcutsEnabled: true,
      hasCompletedOnboarding: true,
      createdAt: now,
      updatedAt: now,
    };

    await db.settings.put(updatedSettings);

    // If first mission was entered, save it
    if (firstMissionTitle.trim() && firstMissionAction.trim()) {
      const mission: Mission = {
        id: `mission_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        dateStr: todayStr,
        title: firstMissionTitle.trim(),
        desiredOutcome: firstMissionTitle.trim(),
        nextPhysicalAction: firstMissionAction.trim(),
        estimatedMinutes: 25,
        status: 'not_started',
        order: 0,
        createdAt: now,
        updatedAt: now,
      };
      await db.missions.put(mission);
    }

    broadcastSync('DB_MUTATION', 'settings');
    showToast('Setup complete. Welcome, Commander!', 'success');
    onComplete();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {}}
      title="COMMANDER OS: Initialization"
      subtitle="Rapid 60-second setup. No fluff. Immediate execution."
      maxWidth="md"
    >
      <form onSubmit={handleFinish} className="space-y-5">
        {step === 1 && (
          <div className="space-y-4 animate-in fade-in">
            <div className="flex items-center gap-2 text-xs font-mono text-accent font-bold uppercase">
              <Flame size={14} />
              <span>Step 1 of 3: Identity & Schedule</span>
            </div>

            <div>
              <label htmlFor="onboard-commander-name" className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1">
                What should COMMANDER call you? *
              </label>
              <input
                id="onboard-commander-name"
                type="text"
                value={commanderName}
                onChange={(e) => setCommanderName(e.target.value)}
                placeholder="e.g. Commander / Alex"
                className="commander-input font-bold text-xs"
                autoFocus
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1">
                  Work Day Start
                </label>
                <input
                  type="time"
                  value={workHoursStart}
                  onChange={(e) => setWorkHoursStart(e.target.value)}
                  className="commander-input text-xs font-mono"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1">
                  Work Day End
                </label>
                <input
                  type="time"
                  value={workHoursEnd}
                  onChange={(e) => setWorkHoursEnd(e.target.value)}
                  className="commander-input text-xs font-mono"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="btn-primary"
              >
                <span>Next Step</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4 animate-in fade-in">
            <div className="flex items-center gap-2 text-xs font-mono text-accent font-bold uppercase">
              <Flame size={14} />
              <span>Step 2 of 3: Daily Minimum Categories</span>
            </div>

            <p className="text-xs text-fg-secondary">
              5 essential daily categories to maintain baseline discipline:
            </p>

            <div className="space-y-2 text-xs">
              <input
                type="text"
                value={labelWork}
                onChange={(e) => setLabelWork(e.target.value)}
                className="commander-input text-xs"
                placeholder="Work Category..."
              />
              <input
                type="text"
                value={labelLearning}
                onChange={(e) => setLabelLearning(e.target.value)}
                className="commander-input text-xs"
                placeholder="Learning Category..."
              />
              <input
                type="text"
                value={labelBody}
                onChange={(e) => setLabelBody(e.target.value)}
                className="commander-input text-xs"
                placeholder="Body Category..."
              />
              <input
                type="text"
                value={labelMindfulness}
                onChange={(e) => setLabelMindfulness(e.target.value)}
                className="commander-input text-xs"
                placeholder="Mindfulness Category..."
              />
              <input
                type="text"
                value={labelPersonal}
                onChange={(e) => setLabelPersonal(e.target.value)}
                className="commander-input text-xs"
                placeholder="Personal Category..."
              />
            </div>

            <div className="flex justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="btn-secondary"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="btn-primary"
              >
                <span>Next: Mission 01</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4 animate-in fade-in">
            <div className="flex items-center gap-2 text-xs font-mono text-accent font-bold uppercase">
              <Flame size={14} />
              <span>Step 3 of 3: Today's First Mission</span>
            </div>

            <div>
              <label htmlFor="onboard-first-mission" className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1">
                What is today's #1 non-negotiable mission? *
              </label>
              <input
                id="onboard-first-mission"
                type="text"
                value={firstMissionTitle}
                onChange={(e) => setFirstMissionTitle(e.target.value)}
                placeholder="e.g. Finish portfolio hero section"
                className="commander-input font-bold text-xs"
                autoFocus
                required
              />
            </div>

            <div>
              <label htmlFor="onboard-first-action" className="text-xs font-bold text-accent uppercase tracking-wider block mb-1 flex items-center gap-1">
                <Sparkles size={12} />
                <span>Next Physical Action *</span>
              </label>
              <input
                id="onboard-first-action"
                type="text"
                value={firstMissionAction}
                onChange={(e) => setFirstMissionAction(e.target.value)}
                placeholder="e.g. Open hero.tsx and replace placeholder section"
                className="commander-input font-mono text-xs border-accent/40"
                required
              />
            </div>

            <div className="flex justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="btn-secondary"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={!firstMissionTitle.trim() || !firstMissionAction.trim()}
                className="btn-primary"
              >
                <span>Enter Execution OS</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        )}
      </form>
    </Modal>
  );
};
