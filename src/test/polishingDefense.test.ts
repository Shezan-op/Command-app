import { describe, it, expect } from 'vitest';
import { validatePolishReason } from '@/services/polishingDefense';

describe('Polishing Defense Validation', () => {
  it('rejects short or empty entries', () => {
    expect(validatePolishReason('').isValid).toBe(false);
    expect(validatePolishReason('fix it').isValid).toBe(false);
  });

  it('rejects common vague perfectionist excuses', () => {
    const vagueExcuses = [
      'It could be better',
      'It could look better',
      "Doesn't feel premium yet",
      'Not perfect yet',
      'Maybe improve design',
      'Just polishing the interface',
      'Needs vibes and extra style',
      'I want to make it nicer',
    ];

    for (const excuse of vagueExcuses) {
      const res = validatePolishReason(excuse);
      expect(res.isValid).toBe(false);
      expect(res.feedback).toContain('PERFECTIONISM');
    }
  });

  it('accepts objective measurable defects', () => {
    const validDefects = [
      'Mobile layout broken on 360px screen with overflowing text',
      'Submit button does not work when clicked',
      'Critical bug causing crash on export button',
      'Accessibility contrast error on dark surface buttons',
      'Security defect in input sanitization',
    ];

    for (const defect of validDefects) {
      const res = validatePolishReason(defect);
      expect(res.isValid).toBe(true);
    }
  });
});
