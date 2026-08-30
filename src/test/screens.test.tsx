import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { App } from '@/App';
import { db, ensureSettings } from '@/db/db';
import { resetDatabase } from '@/db/exportImport';

describe('COMMANDER OS: UI Component Integration Tests', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('renders onboarding modal on first run and completes setup', async () => {
    render(<App />);

    // Wait for Onboarding Modal to appear
    await waitFor(() => {
      expect(screen.getByText(/COMMANDER OS: Initialization/i)).toBeInTheDocument();
    });

    // Step 1: Identity & Schedule
    const nameInput = screen.getByLabelText(/What should COMMANDER call you/i);
    fireEvent.change(nameInput, { target: { value: 'Commander Alpha' } });

    const nextBtn = screen.getByRole('button', { name: /Next Step/i });
    fireEvent.click(nextBtn);

    // Step 2: Daily Minimum Categories
    await waitFor(() => {
      expect(screen.getByText(/Step 2 of 3/i)).toBeInTheDocument();
    });
    const nextStep2Btn = screen.getByRole('button', { name: /Next: Mission 01/i });
    fireEvent.click(nextStep2Btn);

    // Step 3: First Mission
    await waitFor(() => {
      expect(screen.getByText(/Step 3 of 3/i)).toBeInTheDocument();
    });

    const missionInput = screen.getByLabelText(/What is today's #1 non-negotiable mission/i);
    const actionInput = screen.getByLabelText(/Next Physical Action/i);

    fireEvent.change(missionInput, { target: { value: 'Launch Production App' } });
    fireEvent.change(actionInput, { target: { value: 'Run test suite and verify build' } });

    const enterBtn = screen.getByRole('button', { name: /Enter Execution OS/i });
    fireEvent.click(enterBtn);

    // Should arrive on What Now screen showing the dominant action
    await waitFor(() => {
      expect(screen.getByText(/WHAT SHOULD I DO RIGHT NOW/i)).toBeInTheDocument();
    });
  });

  it('allows navigation between primary screens via sidebar and header', async () => {
    // Complete settings in DB so onboarding doesn't block
    const settings = await ensureSettings();
    await db.settings.put({
      ...settings,
      hasCompletedOnboarding: true,
    });

    render(<App />);

    // Check header branding
    await waitFor(() => {
      expect(screen.getAllByText(/COMMANDER/i).length).toBeGreaterThan(0);
    });

    // Navigate to Today
    const todayBtn = screen.getAllByText(/^Today$/i)[0].closest('button')!;
    fireEvent.click(todayBtn);

    await waitFor(() => {
      expect(screen.getAllByText(/Today's Missions/i).length).toBeGreaterThan(0);
    });

    // Navigate to Park & Review
    const parkBtn = screen.getByText(/Park & Review/i).closest('button')!;
    fireEvent.click(parkBtn);

    await waitFor(() => {
      expect(screen.getAllByText(/Parked Ideas/i).length).toBeGreaterThan(0);
    });

    // Navigate to Think First
    const thinkBtn = screen.getByText(/Think First/i).closest('button')!;
    fireEvent.click(thinkBtn);

    await waitFor(() => {
      expect(screen.getAllByText(/Independent Thinking Gate/i).length).toBeGreaterThan(0);
    });

    // Navigate to Inspiration Budget (References)
    const refBtn = screen.getByText(/Inspiration Budget/i).closest('button')!;
    fireEvent.click(refBtn);

    await waitFor(() => {
      expect(screen.getAllByText(/Inspiration Budget/i).length).toBeGreaterThan(0);
    });

    // Navigate to Ship System
    const shipBtn = screen.getByText(/Ship System/i).closest('button')!;
    fireEvent.click(shipBtn);

    await waitFor(() => {
      expect(screen.getAllByText(/Ship It\./i).length).toBeGreaterThan(0);
    });

    // Navigate to Settings & Data
    const settingsBtn = screen.getByText(/Settings & Data/i).closest('button')!;
    fireEvent.click(settingsBtn);

    await waitFor(() => {
      expect(screen.getAllByText(/Settings & Data/i).length).toBeGreaterThan(0);
    });
  });
});
