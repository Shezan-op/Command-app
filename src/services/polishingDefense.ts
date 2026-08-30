// Polishing Defense Service
// Defends against the common psychological trap: "It could be better"

const VAGUE_PATTERNS = [
  /could\s+(be|look)\s+better/i,
  /doesn'?t\s+feel/i,
  /not\s+perfect/i,
  /improve/i,
  /tweak/i,
  /polish/i,
  /vibes?/i,
  /prettier/i,
  /nicer/i,
  /cooler/i,
  /want\s+(it\s+)?to/i,
  /i\s+don'?t\s+like/i,
  /not\s+ready/i,
  /just\s+because/i,
];

const VALID_PROBLEM_KEYWORDS = [
  'broken',
  'bug',
  'crash',
  'error',
  'fail',
  'defect',
  'missing',
  'unresponsive',
  'overflow',
  'typo',
  'incorrect',
  'wrong',
  'security',
  'accessibility',
  'contrast',
  'alignment',
  'cannot',
  "doesn't work",
  'unusable',
  'mobile',
  'layout',
  'submit',
  'button',
  'export',
  'database',
  'save',
];

export interface PolishValidation {
  isValid: boolean;
  feedback: string;
}

export function validatePolishReason(reason: string): PolishValidation {
  const trimmed = reason.trim();

  if (trimmed.length < 8) {
    return {
      isValid: false,
      feedback: 'Please state the specific, measurable defect. Short vague entries are rejected.',
    };
  }

  // 1. Check for known vague excuses
  for (const pattern of VAGUE_PATTERNS) {
    if (pattern.test(trimmed)) {
      return {
        isValid: false,
        feedback: 'VAGUE PERFECTIONISM DETECTED: "Could be better" or "doesn\'t feel premium" is not a blocker. Ship what works or specify an objective bug.',
      };
    }
  }

  // 2. Require at least one objective concrete technical signal
  const lower = trimmed.toLowerCase();
  const hasConcreteSignal = VALID_PROBLEM_KEYWORDS.some((keyword) => lower.includes(keyword));

  if (!hasConcreteSignal) {
    return {
      isValid: false,
      feedback: 'Specify an objective technical defect (e.g. "Mobile navigation button does not close on tap" or "Broken layout").',
    };
  }

  return {
    isValid: true,
    feedback: 'Objective defect verified.',
  };
}
