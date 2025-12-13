// Demand Check Types - Full data model for editable Demand Check questions
// Each question has editable display text but locked system meaning for analytics

// Signal types for analytics (locked - cannot be changed)
export type SignalType =
  | "AUDIENCE"
  | "REALITY_CHECK"
  | "PAIN"
  | "URGENCY"
  | "ACTION"
  | "INTENT"
  | "TRUTH";

// Option meaning buckets (locked - determines analytics mapping)
export type OptionMeaning =
  // Audience (freeform bucket for Q1)
  | "AUDIENCE_OPTION"
  // Reality Check (Q2)
  | "ACTIVE_YES"
  | "ACTIVE_MAYBE"
  | "ACTIVE_NO"
  // Pain (Q3)
  | "PAIN_HIGH"
  | "PAIN_MED"
  | "PAIN_LOW"
  // Urgency (Q4)
  | "URGENT_YES"
  | "URGENT_NO"
  // Behavior Proof / Effort (Q5) - New flexible signals
  | "EFFORT_HIGH"
  | "EFFORT_MEDIUM"
  | "EFFORT_LOW"
  | "EFFORT_NONE"
  // Legacy Action (Q5) - kept for backward compatibility
  | "TRIED_YES"
  | "TRIED_NO"
  // Intent (Q6)
  | "INTENT_EARLY"
  | "INTENT_NOTIFY"
  | "INTENT_BROWSE"
  // Truth (Q7)
  | "PAY_YES"
  | "PAY_MAYBE"
  | "PAY_NO";

// Effort level signals for Question 5 (locked - cannot be changed)
export type EffortSignal = "EFFORT_HIGH" | "EFFORT_MEDIUM" | "EFFORT_LOW" | "EFFORT_NONE";

// Effort signal display labels for editor dropdown
export const EFFORT_SIGNAL_LABELS: Record<EffortSignal, string> = {
  EFFORT_HIGH: "High Effort",
  EFFORT_MEDIUM: "Medium Effort",
  EFFORT_LOW: "Low Effort",
  EFFORT_NONE: "No System",
};

// Option for a Demand Check question
export interface DemandOption {
  id: string;
  displayText: string; // Editable - what respondents see
  meaning: OptionMeaning; // Locked - the bucket for analytics
  order: number; // Reorderable - changes visual order only
}

// A single Demand Check question
export interface DemandQuestion {
  id: string; // q1..q7 stable IDs
  signalType: SignalType; // Locked
  systemLabel: string; // Locked e.g. "Reality Check"
  description: string; // Locked helper text shown in editor
  displayQuestion: string; // Editable - what respondents see
  options: DemandOption[];
}

// Full Demand Check configuration for a page
export interface DemandCheckConfig {
  questions: DemandQuestion[];
  version: number; // For future migrations
}

// Response data structure for analytics (stores both display and meaning)
export interface DemandCheckResponse {
  questionId: string;
  signalType: SignalType;
  selectedOptionId: string;
  selectedMeaning: OptionMeaning;
  selectedDisplayText: string;
}

// Mapping from OptionMeaning to legacy analytics fields
export const MEANING_TO_LEGACY_MAP: Record<string, { field: string; value: unknown }> = {
  // Reality Check
  ACTIVE_YES: { field: "hasActiveProblem", value: true },
  ACTIVE_MAYBE: { field: "hasActiveProblem", value: true }, // Counts as active
  ACTIVE_NO: { field: "hasActiveProblem", value: false },
  // Pain
  PAIN_HIGH: { field: "painLevel", value: "high" },
  PAIN_MED: { field: "painLevel", value: "medium" },
  PAIN_LOW: { field: "painLevel", value: "low" },
  // Urgency
  URGENT_YES: { field: "isActivelyLooking", value: true },
  URGENT_NO: { field: "isActivelyLooking", value: false },
  // Action (legacy)
  TRIED_YES: { field: "hasTriedBefore", value: true },
  TRIED_NO: { field: "hasTriedBefore", value: false },
  // Effort (new Q5 signals) - maps to hasTriedBefore for backward compatibility
  EFFORT_HIGH: { field: "hasTriedBefore", value: true },
  EFFORT_MEDIUM: { field: "hasTriedBefore", value: true },
  EFFORT_LOW: { field: "hasTriedBefore", value: true },
  EFFORT_NONE: { field: "hasTriedBefore", value: false },
  // Intent
  INTENT_EARLY: { field: "intentLevel", value: "early_access" },
  INTENT_NOTIFY: { field: "intentLevel", value: "notify" },
  INTENT_BROWSE: { field: "intentLevel", value: "browse" },
  // Truth
  PAY_YES: { field: "willingToPay", value: true },
  PAY_MAYBE: { field: "willingToPay", value: true }, // Counts as willing
  PAY_NO: { field: "willingToPay", value: false },
};

// Default display text labels for meanings (used in editor UI)
export const MEANING_DISPLAY_LABELS: Record<OptionMeaning, string> = {
  AUDIENCE_OPTION: "Audience",
  ACTIVE_YES: "Active Yes",
  ACTIVE_MAYBE: "Active Maybe",
  ACTIVE_NO: "Active No",
  PAIN_HIGH: "High Pain",
  PAIN_MED: "Medium Pain",
  PAIN_LOW: "Low Pain",
  URGENT_YES: "Urgent Yes",
  URGENT_NO: "Urgent No",
  TRIED_YES: "Tried Yes",
  TRIED_NO: "Tried No",
  EFFORT_HIGH: "High Effort",
  EFFORT_MEDIUM: "Medium Effort",
  EFFORT_LOW: "Low Effort",
  EFFORT_NONE: "No System",
  INTENT_EARLY: "Early Access",
  INTENT_NOTIFY: "Notify Me",
  INTENT_BROWSE: "Just Browsing",
  PAY_YES: "Would Pay",
  PAY_MAYBE: "Maybe Pay",
  PAY_NO: "Free Only",
};

// Signal type display labels
export const SIGNAL_TYPE_LABELS: Record<SignalType, string> = {
  AUDIENCE: "Audience",
  REALITY_CHECK: "Reality Check",
  PAIN: "Pain Signal",
  URGENCY: "Urgency Signal",
  ACTION: "Action Signal",
  INTENT: "Intent Signal",
  TRUTH: "Truth Signal",
};
