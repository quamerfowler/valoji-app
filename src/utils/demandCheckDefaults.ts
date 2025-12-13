// Default Demand Check Template - All 7 questions with default display text
// This provides the base configuration that can be customized per page

import {
  DemandQuestion,
  DemandCheckConfig,
  SignalType,
  OptionMeaning,
} from "../types/demandCheck";
import { v4 as uuidv4 } from "uuid";

// Helper to create option with auto-generated ID
const createOption = (
  displayText: string,
  meaning: OptionMeaning,
  order: number
) => ({
  id: uuidv4(),
  displayText,
  meaning,
  order,
});

// Create a fresh copy of default questions (regenerates IDs for each page)
export const createDefaultDemandQuestions = (): DemandQuestion[] => [
  // Q1: Audience (fully customizable options)
  {
    id: "q1",
    signalType: "AUDIENCE" as SignalType,
    systemLabel: "Audience",
    description: "Define who your target audience is. Edit options to match your specific user segments.",
    displayQuestion: "Which best describes you?",
    options: [
      createOption("Founder / Entrepreneur", "AUDIENCE_OPTION", 0),
      createOption("Creator / Content maker", "AUDIENCE_OPTION", 1),
      createOption("Professional / Employee", "AUDIENCE_OPTION", 2),
      createOption("Freelancer / Consultant", "AUDIENCE_OPTION", 3),
      createOption("Student", "AUDIENCE_OPTION", 4),
      createOption("Parent", "AUDIENCE_OPTION", 5),
    ],
  },

  // Q2: Reality Check
  {
    id: "q2",
    signalType: "REALITY_CHECK" as SignalType,
    systemLabel: "Reality Check",
    description: "Determines if the problem is currently active in respondents' lives.",
    displayQuestion: "Are you dealing with this problem right now?",
    options: [
      createOption("Yes, actively dealing with it", "ACTIVE_YES", 0),
      createOption("Sometimes, but not always", "ACTIVE_MAYBE", 1),
      createOption("No, not currently", "ACTIVE_NO", 2),
    ],
  },

  // Q3: Pain Signal
  {
    id: "q3",
    signalType: "PAIN" as SignalType,
    systemLabel: "Pain Signal",
    description: "Measures how frustrating the problem is - higher pain means stronger buying motivation.",
    displayQuestion: "How frustrating is this problem for you?",
    options: [
      createOption("Very frustrating / Urgent", "PAIN_HIGH", 0),
      createOption("Somewhat frustrating", "PAIN_MED", 1),
      createOption("Mild annoyance", "PAIN_LOW", 2),
    ],
  },

  // Q4: Urgency Signal
  {
    id: "q4",
    signalType: "URGENCY" as SignalType,
    systemLabel: "Urgency Signal",
    description: "Active seekers are more likely to convert to paying customers.",
    displayQuestion: "Are you actively looking for a solution?",
    options: [
      createOption("Yes, actively searching", "URGENT_YES", 0),
      createOption("No, just curious", "URGENT_NO", 1),
    ],
  },

  // Q5: Behavior Proof / Effort Signal
  {
    id: "q5",
    signalType: "ACTION" as SignalType,
    systemLabel: "Behavior Proof",
    description: "Measures effort level already spent trying to solve the problem. Supports 2-4 options with flexible display text.",
    displayQuestion: "How do you currently try to solve this problem?",
    options: [
      createOption("I use tools, systems, or structured methods", "EFFORT_HIGH", 0),
      createOption("I do some research or ask people informally", "EFFORT_MEDIUM", 1),
      createOption("I mostly guess or just try things", "EFFORT_LOW", 2),
      createOption("None", "EFFORT_NONE", 3),
    ],
  },

  // Q6: Intent Signal
  {
    id: "q6",
    signalType: "INTENT" as SignalType,
    systemLabel: "Intent Signal",
    description: "Early access seekers are your most engaged potential customers.",
    displayQuestion: "What would you want next?",
    options: [
      createOption("Early access - I want to use this first", "INTENT_EARLY", 0),
      createOption("Notify me when it launches", "INTENT_NOTIFY", 1),
      createOption("Just browsing", "INTENT_BROWSE", 2),
    ],
  },

  // Q7: Truth Signal
  {
    id: "q7",
    signalType: "TRUTH" as SignalType,
    systemLabel: "Truth Signal",
    description: "The ultimate validation - willingness to pay indicates real demand.",
    displayQuestion: "If this solved your problem, would you pay for it?",
    options: [
      createOption("Yes, I would pay", "PAY_YES", 0),
      createOption("Maybe, depends on price", "PAY_MAYBE", 1),
      createOption("No, only if free", "PAY_NO", 2),
    ],
  },
];

// Create default config
export const createDefaultDemandCheckConfig = (): DemandCheckConfig => ({
  questions: createDefaultDemandQuestions(),
  version: 1,
});

// Get a single question's default by ID
export const getDefaultQuestionById = (questionId: string): DemandQuestion | undefined => {
  const defaults = createDefaultDemandQuestions();
  return defaults.find(q => q.id === questionId);
};

// Reset a single question to defaults (preserves ID)
export const resetQuestionToDefault = (question: DemandQuestion): DemandQuestion => {
  const defaultQuestion = getDefaultQuestionById(question.id);
  if (!defaultQuestion) return question;

  return {
    ...question,
    displayQuestion: defaultQuestion.displayQuestion,
    options: defaultQuestion.options.map((opt, idx) => ({
      ...opt,
      id: uuidv4(), // Generate new IDs for options
      order: idx,
    })),
  };
};

// Reset all questions to defaults
export const resetAllQuestionsToDefaults = (): DemandQuestion[] => {
  return createDefaultDemandQuestions();
};
