import React, { useState, useEffect } from 'react';
import {
  Settings,
  Download,
  Upload,
  RotateCcw,
  HardDrive,
  Sparkles,
} from 'lucide-react';
import { useSettings } from '@/hooks/useDb';
import { showToast } from '@/hooks/useToast';
import {
  exportAllData,
  downloadJsonBackup,
  validateImportJson,
  executeImport,
  resetDatabase,
  type ImportStrategy,
} from '@/db/exportImport';
import { loadDemoData } from '@/db/seedData';
import { getStorageEstimate, type StorageEstimate } from '@/services/storageManager';
import { Modal } from '@/components/common/Modal';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import type { ScreenId } from '@/types';

interface SettingsScreenProps {
  onNavigate: (screen: ScreenId) => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ onNavigate }) => {
  const { settings, updateSettings } = useSettings();

  const [storageInfo, setStorageInfo] = useState<StorageEstimate | null>(null);

  // Form states
  const [commanderName, setCommanderName] = useState('');
  const [defaultDuration, setDefaultDuration] = useState(25);
  const [themeMode, setThemeMode] = useState<'dark' | 'oled' | 'slate'>('dark');
  const [accentColor, setAccentColor] = useState('#F59E0B');
  const [keyboardEnabled, setKeyboardEnabled] = useState(true);

  // Daily minimum labels
  const [labelWork, setLabelWork] = useState('');
  const [labelLearning, setLabelLearning] = useState('');
  const [labelBody, setLabelBody] = useState('');
  const [labelMindfulness, setLabelMindfulness] = useState('');
  const [labelPersonal, setLabelPersonal] = useState('');

  // Import modal states
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importFileContent, setImportFileContent] = useState('');
  const [importStrategy, setImportStrategy] = useState<ImportStrategy>('merge');
  const [importValidationMessage, setImportValidationMessage] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  // Reset modal state
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);

  // Seed demo data modal state
  const [isSeedConfirmOpen, setIsSeedConfirmOpen] = useState(false);

  useEffect(() => {
    if (settings) {
      setCommanderName(settings.commanderName || 'Commander');
      setDefaultDuration(settings.defaultSessionDuration || 25);
      setThemeMode(settings.themeMode || 'dark');
      setAccentColor(settings.accentColor || '#F59E0B');
      setKeyboardEnabled(settings.keyboardShortcutsEnabled ?? true);
      setLabelWork(settings.dailyMinimumLabels?.work || 'Deep Work Session');
      setLabelLearning(settings.dailyMinimumLabels?.learning || 'Daily Lesson Output');
      setLabelBody(settings.dailyMinimumLabels?.body || 'Physical Training');
      setLabelMindfulness(settings.dailyMinimumLabels?.mindfulness || 'Prayer / Stillness');
      setLabelPersonal(settings.dailyMinimumLabels?.personal || 'Personal Logistics');
    }
    getStorageEstimate().then(setStorageInfo);
  }, [settings]);

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings({
      commanderName: commanderName.trim() || 'Commander',
      defaultSessionDuration: Number(defaultDuration) || 25,
      themeMode,
      accentColor,
      keyboardShortcutsEnabled: keyboardEnabled,
      dailyMinimumLabels: {
        work: labelWork.trim() || 'Deep Work',
        learning: labelLearning.trim() || 'Daily Lesson Output',
        body: labelBody.trim() || 'Physical Training',
        mindfulness: labelMindfulness.trim() || 'Prayer / Stillness',
        personal: labelPersonal.trim() || 'Personal Logistics',
      },
    });

    // Update document theme class and root variable
    document.documentElement.classList.remove('theme-oled', 'theme-slate');
    if (themeMode === 'oled') document.documentElement.classList.add('theme-oled');
    if (themeMode === 'slate') document.documentElement.classList.add('theme-slate');
    document.documentElement.style.setProperty('--color-accent', accentColor);

    showToast('Preferences saved.', 'success');
  };

  const handleExportBackup = async () => {
    try {
      const data = await exportAllData();
      downloadJsonBackup(data);
      showToast('Export complete. Backup JSON saved locally.', 'success');
    } catch (err) {
      showToast('Failed to export data.', 'error');
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = ev.target?.result as string;
      setImportFileContent(content);
      const validation = validateImportJson(content);
      if (validation.valid) {
        setImportValidationMessage(
          `Valid backup recognized. Contains ${Object.values(validation.recordCounts || {}).reduce(
            (a, b) => a + b,
            0
          )} total records.`
        );
      } else {
        setImportValidationMessage(`Validation error: ${validation.error}`);
      }
    };
    reader.readAsText(file);
  };

  const handleExecuteImport = async () => {
    if (!importFileContent || isImporting) return;

    const validation = validateImportJson(importFileContent);
    if (!validation.valid || !validation.parsedData) {
      showToast(validation.error || 'Invalid file format.', 'error');
      return;
    }

    setIsImporting(true);
    try {
      const res = await executeImport(validation.parsedData, importStrategy);
      if (res.success) {
        showToast(res.message, 'success');
        setIsImportModalOpen(false);
        setImportFileContent('');
        getStorageEstimate().then(setStorageInfo);
      } else {
        showToast(res.message, 'error');
      }
    } finally {
      setIsImporting(false);
    }
  };

  const handleResetApp = async () => {
    await resetDatabase();
    showToast('All local data wiped. App reset to clean factory state.', 'info');
    getStorageEstimate().then(setStorageInfo);
    onNavigate('today');
  };

  const handleLoadDemoData = async () => {
    await loadDemoData();
    showToast('Demo data loaded successfully!', 'success');
    getStorageEstimate().then(setStorageInfo);
    onNavigate('today');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-150">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-bg-secondary border border-border-subtle p-5 rounded-xl">
        <div>
          <div className="flex items-center gap-2 text-accent font-mono text-xs font-bold uppercase tracking-wider mb-1">
            <Settings size={14} />
            <span>LOCAL OS CONFIGURATION</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-fg-primary tracking-tight">
            Settings & Data
          </h1>
          <p className="text-xs sm:text-sm text-fg-secondary mt-1">
            100% offline, zero cloud servers, zero external tracking. Your data is stored strictly in your browser's IndexedDB.
          </p>
        </div>
      </div>

      {/* Main Settings Form */}
      <form onSubmit={handleSavePreferences} className="space-y-6">
        {/* General Profile & Focus Parameters */}
        <div className="commander-card space-y-4">
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-fg-primary block border-b border-border-subtle pb-2">
            Execution Parameters
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
                Commander Name
              </label>
              <input
                type="text"
                value={commanderName}
                onChange={(e) => setCommanderName(e.target.value)}
                className="commander-input font-bold text-xs"
                required
              />
            </div>

            <div>
              <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
                Default Focus Session Duration
              </label>
              <select
                value={defaultDuration}
                onChange={(e) => setDefaultDuration(Number(e.target.value))}
                className="commander-input text-xs"
              >
                <option value={15}>15 minutes (Quick strike)</option>
                <option value={25}>25 minutes (Pomodoro / standard)</option>
                <option value={45}>45 minutes (Deep work)</option>
                <option value={60}>60 minutes (Power block)</option>
                <option value={0}>Open-ended (No target)</option>
              </select>
            </div>
          </div>

          {/* Theme & Accent styling */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
                Theme Style
              </label>
              <select
                value={themeMode}
                onChange={(e) => setThemeMode(e.target.value as 'dark' | 'oled' | 'slate')}
                className="commander-input text-xs"
              >
                <option value="dark">Tactical Dark (#1B1B1B)</option>
                <option value="oled">OLED Black (#000000)</option>
                <option value="slate">Slate Navy (#0F172A)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
                Accent Action Color
              </label>
              <div className="flex items-center gap-2">
                {[
                  { color: '#F59E0B', label: 'Tactical Amber' },
                  { color: '#10B981', label: 'Emerald' },
                  { color: '#3B82F6', label: 'Electric Blue' },
                  { color: '#EF4444', label: 'Crimson' },
                ].map((item) => (
                  <button
                    key={item.color}
                    type="button"
                    onClick={() => setAccentColor(item.color)}
                    style={{ backgroundColor: item.color }}
                    className={`w-8 h-8 rounded-lg border-2 transition-transform active:scale-95 ${
                      accentColor === item.color
                        ? 'border-fg-primary scale-110 shadow-md'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                    title={item.label}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="pt-2">
            <label className="flex items-center gap-2 text-xs text-fg-secondary select-none cursor-pointer">
              <input
                type="checkbox"
                checked={keyboardEnabled}
                onChange={(e) => setKeyboardEnabled(e.target.checked)}
                className="w-4 h-4 rounded bg-bg-primary border-border-strong text-accent focus:ring-accent"
              />
              <span>Enable Global Keyboard Shortcuts (N, W, P, S, T, Space, ?, Cmd+K)</span>
            </label>
          </div>
        </div>

        {/* Daily Minimum Labels Customizer */}
        <div className="commander-card space-y-4">
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-fg-primary block border-b border-border-subtle pb-2">
            Custom Daily Minimum Protocol Labels
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="text-fg-secondary uppercase font-bold text-[10px] block mb-1">
                Work Category
              </label>
              <input
                type="text"
                value={labelWork}
                onChange={(e) => setLabelWork(e.target.value)}
                className="commander-input text-xs"
              />
            </div>

            <div>
              <label className="text-fg-secondary uppercase font-bold text-[10px] block mb-1">
                Learning Category
              </label>
              <input
                type="text"
                value={labelLearning}
                onChange={(e) => setLabelLearning(e.target.value)}
                className="commander-input text-xs"
              />
            </div>

            <div>
              <label className="text-fg-secondary uppercase font-bold text-[10px] block mb-1">
                Body / Health Category
              </label>
              <input
                type="text"
                value={labelBody}
                onChange={(e) => setLabelBody(e.target.value)}
                className="commander-input text-xs"
              />
            </div>

            <div>
              <label className="text-fg-secondary uppercase font-bold text-[10px] block mb-1">
                Mindfulness / Prayer Category
              </label>
              <input
                type="text"
                value={labelMindfulness}
                onChange={(e) => setLabelMindfulness(e.target.value)}
                className="commander-input text-xs"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-fg-secondary uppercase font-bold text-[10px] block mb-1">
                Personal / Logistics Category
              </label>
              <input
                type="text"
                value={labelPersonal}
                onChange={(e) => setLabelPersonal(e.target.value)}
                className="commander-input text-xs"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" className="btn-primary">
            <span>Save Settings</span>
          </button>
        </div>
      </form>

      {/* Local Storage Quota Gauge */}
      {storageInfo && (
        <div className="commander-card space-y-3 bg-bg-secondary">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <HardDrive size={16} className="text-accent" />
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-fg-primary">
                IndexedDB Storage Quota
              </span>
            </div>
            <span className="text-xs font-mono text-fg-muted">
              {storageInfo.usageFormatted} used of {storageInfo.quotaFormatted}
            </span>
          </div>

          <div className="w-full h-2 bg-bg-primary rounded-full overflow-hidden border border-border-subtle">
            <div
              className="h-full bg-accent transition-all duration-300"
              style={{ width: `${Math.max(1, storageInfo.percentUsed)}%` }}
            />
          </div>
        </div>
      )}

      {/* Data Backup & Restore Operations */}
      <div className="commander-card space-y-4 border-border-subtle bg-bg-secondary">
        <span className="text-xs font-mono font-bold uppercase tracking-wider text-fg-primary block border-b border-border-subtle pb-2">
          Backup, Restore & Migration Safety
        </span>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleExportBackup}
            className="btn-secondary !p-4 flex items-center justify-between text-left group"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-bold text-xs text-fg-primary group-hover:text-accent">
                <Download size={15} />
                <span>Export JSON Backup</span>
              </div>
              <p className="text-[11px] text-fg-muted font-sans">
                Download a complete portable archive of all 14 tables.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setIsImportModalOpen(true)}
            className="btn-secondary !p-4 flex items-center justify-between text-left group"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-bold text-xs text-fg-primary group-hover:text-accent">
                <Upload size={15} />
                <span>Import / Restore Backup</span>
              </div>
              <p className="text-[11px] text-fg-muted font-sans">
                Restore data with schema validation and conflict resolution.
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* Developer & Demo Data Section */}
      <div className="commander-card space-y-4 border-border-subtle bg-bg-secondary">
        <span className="text-xs font-mono font-bold uppercase tracking-wider text-fg-primary block border-b border-border-subtle pb-2">
          Demo Data & Factory Reset
        </span>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="space-y-0.5 text-center sm:text-left">
            <span className="font-bold text-fg-primary font-mono">
              Optional Sample Demo Data
            </span>
            <p className="text-[11px] text-fg-muted font-sans">
              Populates realistic sample projects, missions, decisions, and sessions for testing.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsSeedConfirmOpen(true)}
            className="btn-secondary !text-xs font-mono shrink-0"
          >
            <Sparkles size={13} className="text-accent" />
            <span>Load Demo Data</span>
          </button>
        </div>

        <div className="pt-3 border-t border-border-subtle/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="space-y-0.5 text-center sm:text-left">
            <span className="font-bold text-red-400 font-mono">
              Factory Reset / Wipe All Data
            </span>
            <p className="text-[11px] text-fg-muted font-sans">
              Permanently clears IndexedDB. Requires explicit confirmation phrase.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsResetConfirmOpen(true)}
            className="btn-danger !text-xs font-mono shrink-0"
          >
            <RotateCcw size={13} />
            <span>Reset App</span>
          </button>
        </div>
      </div>

      {/* Import Backup Modal */}
      <Modal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        title="Import Data Backup"
        subtitle="Validate and restore from a previously exported COMMANDER JSON backup."
        maxWidth="md"
      >
        <div className="space-y-4">
          <div>
            <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
              Select JSON Backup File:
            </label>
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleFileSelect}
              className="commander-input text-xs file:mr-3 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:bg-bg-tertiary file:text-fg-primary"
            />
          </div>

          {importValidationMessage && (
            <div className="p-3 rounded-lg bg-bg-primary border border-border-subtle text-xs font-mono text-fg-secondary">
              {importValidationMessage}
            </div>
          )}

          <div>
            <label className="text-xs font-bold text-fg-secondary uppercase tracking-wider block mb-1.5">
              Import Strategy:
            </label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => setImportStrategy('merge')}
                className={`p-2.5 rounded-lg border text-left font-mono transition-colors ${
                  importStrategy === 'merge'
                    ? 'bg-accent/15 border-accent text-accent font-bold'
                    : 'bg-bg-primary border-border-subtle text-fg-secondary'
                }`}
              >
                <div className="font-bold">Merge</div>
                <div className="text-[10px] text-fg-muted">Combine with current items</div>
              </button>

              <button
                type="button"
                onClick={() => setImportStrategy('replace')}
                className={`p-2.5 rounded-lg border text-left font-mono transition-colors ${
                  importStrategy === 'replace'
                    ? 'bg-red-500/15 border-red-500 text-red-400 font-bold'
                    : 'bg-bg-primary border-border-subtle text-fg-secondary'
                }`}
              >
                <div className="font-bold">Replace All</div>
                <div className="text-[10px] text-fg-muted">Wipe current & overwrite</div>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border-subtle">
            <button
              type="button"
              onClick={() => setIsImportModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleExecuteImport}
              disabled={!importFileContent || isImporting}
              className="btn-primary"
            >
              <span>{isImporting ? 'Restoring...' : 'Confirm Import'}</span>
            </button>
          </div>
        </div>
      </Modal>

      {/* Factory Reset Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isResetConfirmOpen}
        onClose={() => setIsResetConfirmOpen(false)}
        onConfirm={handleResetApp}
        title="Factory Reset App Data"
        message="This is a permanent destructive action. All projects, missions, sessions, decisions, and history will be cleared from this browser."
        confirmText="Permanently Erase All Data"
        requiredPhrase="DELETE ALL MY DATA"
      />

      {/* Seed Demo Data Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isSeedConfirmOpen}
        onClose={() => setIsSeedConfirmOpen(false)}
        onConfirm={handleLoadDemoData}
        title="Load Sample Demo Data?"
        message="This will add sample portfolio projects, missions, decision logs, and inspiration records for testing and verification."
        confirmText="Load Sample Data"
        isDestructive={false}
      />
    </div>
  );
};
