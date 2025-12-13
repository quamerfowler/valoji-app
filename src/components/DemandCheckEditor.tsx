import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  ScrollView,
  Modal,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import {
  AudienceOption,
  AudienceType,
  DEFAULT_AUDIENCE_OPTIONS,
  DemandOption,
  EffortSignal,
  EFFORT_SIGNAL_LABELS,
} from "../types/models";
import { VALIDATION_THRESHOLDS } from "../state/validationStore";
import { v4 as uuidv4 } from "uuid";

// Q5 Option interface for behavior proof
export interface Q5Option {
  id: string;
  displayText: string;
  signal: EffortSignal;
  order: number;
}

// Default Q5 options for backward compatibility
export const DEFAULT_Q5_OPTIONS: Q5Option[] = [
  { id: uuidv4(), displayText: "Yes, I have tried other solutions", signal: "EFFORT_MEDIUM", order: 0 },
  { id: uuidv4(), displayText: "No, this would be my first attempt", signal: "EFFORT_NONE", order: 1 },
];

interface DemandCheckEditorProps {
  audienceOptions: AudienceOption[];
  onAudienceOptionsChange: (options: AudienceOption[]) => void;
  q5QuestionText?: string;
  onQ5QuestionTextChange?: (text: string) => void;
  q5Options?: Q5Option[];
  onQ5OptionsChange?: (options: Q5Option[]) => void;
}

// Locked question data structure
interface LockedQuestion {
  id: string;
  question: string;
  options: string[];
  signalLabel: string;
}

const LOCKED_QUESTIONS: LockedQuestion[] = [
  {
    id: "q2",
    question: "Are you dealing with this problem right now?",
    options: ["Yes, actively dealing with it", "No, not currently"],
    signalLabel: "Reality check",
  },
  {
    id: "q3",
    question: "How frustrating is this problem for you?",
    options: ["Very frustrating / Urgent", "Somewhat frustrating", "Mild annoyance"],
    signalLabel: "Pain signal",
  },
  {
    id: "q4",
    question: "Are you actively looking for a solution?",
    options: ["Yes, actively searching", "No, just curious"],
    signalLabel: "Urgency signal",
  },
  {
    id: "q6",
    question: "What would you want next?",
    options: ["Early access - I want to use this first", "Notify me when it launches", "Just browsing"],
    signalLabel: "Intent signal",
  },
];

const WILLINGNESS_TO_PAY_QUESTION: LockedQuestion = {
  id: "q7",
  question: "If this solved your problem, would you pay for it?",
  options: ["Yes, I would pay", "No, only if free"],
  signalLabel: "Truth signal",
};

// Audience type options for dropdown
const AUDIENCE_TYPE_OPTIONS: { value: AudienceType; label: string }[] = [
  { value: "founder", label: "Founder / Entrepreneur" },
  { value: "creator", label: "Creator / Content maker" },
  { value: "professional", label: "Professional / Employee" },
  { value: "freelancer", label: "Freelancer / Consultant" },
  { value: "student", label: "Student" },
  { value: "parent", label: "Parent" },
  { value: "other", label: "Other" },
];

// Editable Option Row Component
interface EditableOptionProps {
  option: AudienceOption;
  index: number;
  onUpdate: (id: string, label: string) => void;
  onRemove: (id: string) => void;
  onMoveUp: (id: string) => void;
  onMoveDown: (id: string) => void;
  isFirst: boolean;
  isLast: boolean;
  canRemove: boolean;
}

const EditableOptionRow = ({
  option,
  index,
  onUpdate,
  onRemove,
  onMoveUp,
  onMoveDown,
  isFirst,
  isLast,
  canRemove,
}: EditableOptionProps) => {
  return (
    <View className="flex-row items-center bg-white border border-neutral-200 rounded-xl mb-2 overflow-hidden">
      {/* Reorder buttons */}
      <View className="flex-col border-r border-neutral-100">
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onMoveUp(option.id);
          }}
          disabled={isFirst}
          className="px-2 py-1.5"
          style={{ opacity: isFirst ? 0.3 : 1 }}
        >
          <Ionicons name="chevron-up" size={16} color="#525252" />
        </Pressable>
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onMoveDown(option.id);
          }}
          disabled={isLast}
          className="px-2 py-1.5"
          style={{ opacity: isLast ? 0.3 : 1 }}
        >
          <Ionicons name="chevron-down" size={16} color="#525252" />
        </Pressable>
      </View>

      {/* Option number */}
      <View className="px-3">
        <Text className="text-sm text-neutral-400 font-medium">{index + 1}</Text>
      </View>

      {/* Text input */}
      <TextInput
        className="flex-1 py-3 pr-2 text-base text-neutral-900"
        value={option.label}
        onChangeText={(text) => onUpdate(option.id, text)}
        placeholder="Option label"
        placeholderTextColor="#9CA3AF"
        maxLength={50}
      />

      {/* Remove button */}
      <Pressable
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onRemove(option.id);
        }}
        disabled={!canRemove}
        className="px-3 py-3"
        style={{ opacity: canRemove ? 1 : 0.3 }}
      >
        <Ionicons name="close-circle" size={20} color="#EF4444" />
      </Pressable>
    </View>
  );
};

// Q5 Option Row Component with Signal Dropdown
interface Q5OptionRowProps {
  option: Q5Option;
  index: number;
  onUpdateText: (id: string, text: string) => void;
  onUpdateSignal: (id: string, signal: EffortSignal) => void;
  onRemove: (id: string) => void;
  canRemove: boolean;
  onOpenSignalPicker: (id: string) => void;
}

const Q5OptionRow = ({
  option,
  index,
  onUpdateText,
  onRemove,
  canRemove,
  onOpenSignalPicker,
}: Q5OptionRowProps) => {
  return (
    <View className="bg-white border border-neutral-200 rounded-xl mb-2 overflow-hidden">
      <View className="flex-row items-center">
        {/* Option number */}
        <View className="px-3 py-3">
          <Text className="text-sm text-neutral-400 font-medium">{index + 1}</Text>
        </View>

        {/* Text input */}
        <TextInput
          className="flex-1 py-3 pr-2 text-base text-neutral-900"
          value={option.displayText}
          onChangeText={(text) => onUpdateText(option.id, text)}
          placeholder="Option text"
          placeholderTextColor="#9CA3AF"
          maxLength={80}
        />

        {/* Remove button */}
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onRemove(option.id);
          }}
          disabled={!canRemove}
          className="px-3 py-3"
          style={{ opacity: canRemove ? 1 : 0.3 }}
        >
          <Ionicons name="close-circle" size={20} color="#EF4444" />
        </Pressable>
      </View>

      {/* Signal selector row */}
      <Pressable
        onPress={() => onOpenSignalPicker(option.id)}
        className="flex-row items-center justify-between px-3 py-2.5 bg-neutral-50 border-t border-neutral-100"
      >
        <Text className="text-xs text-neutral-500">System Signal:</Text>
        <View className="flex-row items-center">
          <View className="bg-indigo-100 px-2.5 py-1 rounded-full mr-1">
            <Text className="text-xs font-medium text-indigo-700">
              {EFFORT_SIGNAL_LABELS[option.signal]}
            </Text>
          </View>
          <Ionicons name="chevron-down" size={14} color="#6366F1" />
        </View>
      </Pressable>
    </View>
  );
};

// Locked Question Display Component
interface LockedQuestionCardProps {
  question: LockedQuestion;
  questionNumber: number;
}

const LockedQuestionCard = ({ question, questionNumber }: LockedQuestionCardProps) => {
  return (
    <View className="bg-neutral-50 border border-neutral-200 rounded-xl p-4 mb-3">
      {/* Header with lock icon */}
      <View className="flex-row items-center justify-between mb-2">
        <Text className="text-sm font-medium text-neutral-500">
          Question {questionNumber}
        </Text>
        <View className="flex-row items-center">
          <Ionicons name="lock-closed" size={14} color="#9CA3AF" />
          <Text className="text-xs text-neutral-400 ml-1">Locked</Text>
        </View>
      </View>

      {/* Question text */}
      <Text className="text-base font-semibold text-neutral-800 mb-3">
        {question.question}
      </Text>

      {/* Options preview */}
      <View className="mb-3">
        {question.options.map((opt, idx) => (
          <View
            key={idx}
            className="flex-row items-center py-2 px-3 bg-white border border-neutral-100 rounded-lg mb-1.5"
          >
            <View className="w-4 h-4 rounded-full border-2 border-neutral-300 mr-3" />
            <Text className="text-sm text-neutral-600">{opt}</Text>
          </View>
        ))}
      </View>

      {/* Signal label */}
      <View className="flex-row items-center">
        <View className="w-2 h-2 rounded-full bg-indigo-500 mr-2" />
        <Text className="text-xs font-medium text-indigo-600 uppercase tracking-wide">
          {question.signalLabel}
        </Text>
      </View>
    </View>
  );
};

// Scoring Rules Card Component
const ScoringRulesCard = () => {
  return (
    <View className="bg-neutral-900 rounded-2xl p-5 mt-4">
      <View className="flex-row items-center mb-4">
        <Ionicons name="analytics" size={20} color="#A5B4FC" />
        <Text className="text-base font-semibold text-white ml-2">
          Validation Scoring Rules
        </Text>
      </View>

      <View className="space-y-3">
        <View className="flex-row items-start">
          <View className="w-5 h-5 rounded-full bg-emerald-500/20 items-center justify-center mr-3 mt-0.5">
            <Ionicons name="checkmark" size={12} color="#10B981" />
          </View>
          <View className="flex-1">
            <Text className="text-sm text-white">
              ≥ {Math.round(VALIDATION_THRESHOLDS.activeProblem * 100)}% actively dealing with the problem
            </Text>
          </View>
        </View>

        <View className="flex-row items-start mt-2">
          <View className="w-5 h-5 rounded-full bg-emerald-500/20 items-center justify-center mr-3 mt-0.5">
            <Ionicons name="checkmark" size={12} color="#10B981" />
          </View>
          <View className="flex-1">
            <Text className="text-sm text-white">
              ≥ {Math.round(VALIDATION_THRESHOLDS.highPain * 100)}% high pain / urgency
            </Text>
          </View>
        </View>

        <View className="flex-row items-start mt-2">
          <View className="w-5 h-5 rounded-full bg-emerald-500/20 items-center justify-center mr-3 mt-0.5">
            <Ionicons name="checkmark" size={12} color="#10B981" />
          </View>
          <View className="flex-1">
            <Text className="text-sm text-white">
              ≥ {Math.round(VALIDATION_THRESHOLDS.willingToPay * 100)}% willing to pay
            </Text>
          </View>
        </View>
      </View>

      <View className="h-px bg-neutral-700 my-4" />

      <Text className="text-xs text-neutral-400 leading-relaxed">
        All percentages calculated from total signups. These thresholds determine your validation verdict: Low Risk, Medium Risk, or High Risk to Build.
      </Text>
    </View>
  );
};

export default function DemandCheckEditor({
  audienceOptions,
  onAudienceOptionsChange,
  q5QuestionText = "How have you tried to solve this so far?",
  onQ5QuestionTextChange,
  q5Options,
  onQ5OptionsChange,
}: DemandCheckEditorProps) {
  // Use provided options or defaults
  const options = audienceOptions.length > 0 ? audienceOptions : DEFAULT_AUDIENCE_OPTIONS;

  // Q5 options with defaults
  const q5Opts = q5Options && q5Options.length > 0 ? q5Options : DEFAULT_Q5_OPTIONS;

  // Signal picker modal state
  const [signalPickerVisible, setSignalPickerVisible] = useState(false);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);

  // Add new option
  const handleAddOption = useCallback(() => {
    if (options.length >= 6) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const newOption: AudienceOption = {
      id: uuidv4(),
      label: "",
      value: "other",
    };
    onAudienceOptionsChange([...options, newOption]);
  }, [options, onAudienceOptionsChange]);

  // Update option label
  const handleUpdateOption = useCallback(
    (id: string, label: string) => {
      const updated = options.map((opt) =>
        opt.id === id ? { ...opt, label } : opt
      );
      onAudienceOptionsChange(updated);
    },
    [options, onAudienceOptionsChange]
  );

  // Remove option
  const handleRemoveOption = useCallback(
    (id: string) => {
      if (options.length <= 2) return; // Minimum 2 options
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      const filtered = options.filter((opt) => opt.id !== id);
      onAudienceOptionsChange(filtered);
    },
    [options, onAudienceOptionsChange]
  );

  // Move option up
  const handleMoveUp = useCallback(
    (id: string) => {
      const idx = options.findIndex((opt) => opt.id === id);
      if (idx <= 0) return;

      const newOptions = [...options];
      [newOptions[idx - 1], newOptions[idx]] = [newOptions[idx], newOptions[idx - 1]];
      onAudienceOptionsChange(newOptions);
    },
    [options, onAudienceOptionsChange]
  );

  // Move option down
  const handleMoveDown = useCallback(
    (id: string) => {
      const idx = options.findIndex((opt) => opt.id === id);
      if (idx < 0 || idx >= options.length - 1) return;

      const newOptions = [...options];
      [newOptions[idx], newOptions[idx + 1]] = [newOptions[idx + 1], newOptions[idx]];
      onAudienceOptionsChange(newOptions);
    },
    [options, onAudienceOptionsChange]
  );

  // Reset to defaults
  const handleResetToDefaults = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onAudienceOptionsChange([...DEFAULT_AUDIENCE_OPTIONS]);
  }, [onAudienceOptionsChange]);

  // ===== Q5 Handlers =====

  // Add new Q5 option
  const handleAddQ5Option = useCallback(() => {
    if (q5Opts.length >= 4) return; // Max 4 options
    if (!onQ5OptionsChange) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const newOption: Q5Option = {
      id: uuidv4(),
      displayText: "",
      signal: "EFFORT_LOW", // Default to low effort for new options
      order: q5Opts.length,
    };
    onQ5OptionsChange([...q5Opts, newOption]);
  }, [q5Opts, onQ5OptionsChange]);

  // Update Q5 option text
  const handleUpdateQ5Text = useCallback(
    (id: string, text: string) => {
      if (!onQ5OptionsChange) return;
      const updated = q5Opts.map((opt) =>
        opt.id === id ? { ...opt, displayText: text } : opt
      );
      onQ5OptionsChange(updated);
    },
    [q5Opts, onQ5OptionsChange]
  );

  // Update Q5 option signal
  const handleUpdateQ5Signal = useCallback(
    (id: string, signal: EffortSignal) => {
      if (!onQ5OptionsChange) return;
      const updated = q5Opts.map((opt) =>
        opt.id === id ? { ...opt, signal } : opt
      );
      onQ5OptionsChange(updated);
      setSignalPickerVisible(false);
      setSelectedOptionId(null);
    },
    [q5Opts, onQ5OptionsChange]
  );

  // Remove Q5 option
  const handleRemoveQ5Option = useCallback(
    (id: string) => {
      if (q5Opts.length <= 2) return; // Minimum 2 options
      if (!onQ5OptionsChange) return;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      const filtered = q5Opts.filter((opt) => opt.id !== id);
      // Reorder remaining options
      const reordered = filtered.map((opt, idx) => ({ ...opt, order: idx }));
      onQ5OptionsChange(reordered);
    },
    [q5Opts, onQ5OptionsChange]
  );

  // Open signal picker
  const handleOpenSignalPicker = useCallback((id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedOptionId(id);
    setSignalPickerVisible(true);
  }, []);

  // Reset Q5 to defaults
  const handleResetQ5ToDefaults = useCallback(() => {
    if (!onQ5OptionsChange || !onQ5QuestionTextChange) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onQ5QuestionTextChange("How have you tried to solve this so far?");
    onQ5OptionsChange([
      { id: uuidv4(), displayText: "Yes, I have tried other solutions", signal: "EFFORT_MEDIUM", order: 0 },
      { id: uuidv4(), displayText: "No, this would be my first attempt", signal: "EFFORT_NONE", order: 1 },
    ]);
  }, [onQ5OptionsChange, onQ5QuestionTextChange]);

  // Get selected option for signal picker
  const selectedOption = selectedOptionId ? q5Opts.find(opt => opt.id === selectedOptionId) : null;

  return (
    <View className="flex-1">
      {/* Header */}
      <View className="mb-6">
        <Text className="text-2xl font-bold text-neutral-900 mb-1">
          Demand Check
        </Text>
        <Text className="text-sm text-neutral-500 leading-relaxed">
          These questions determine whether this idea is worth building.
        </Text>
      </View>

      {/* Question 1 - Editable Audience Definition */}
      <View className="mb-6">
        <View className="flex-row items-center justify-between mb-2">
          <View className="flex-row items-center">
            <Text className="text-sm font-medium text-neutral-500 mr-2">
              Question 1
            </Text>
            <View className="bg-emerald-100 px-2 py-0.5 rounded-full">
              <Text className="text-xs font-medium text-emerald-700">Editable</Text>
            </View>
          </View>
        </View>

        {/* Locked question text */}
        <View className="flex-row items-center mb-3">
          <Ionicons name="lock-closed" size={14} color="#9CA3AF" />
          <Text className="text-base font-semibold text-neutral-800 ml-2">
            Which best describes you?
          </Text>
        </View>

        {/* Helper text */}
        <View className="bg-indigo-50 border border-indigo-100 rounded-lg p-3 mb-4">
          <Text className="text-sm text-indigo-700 leading-relaxed">
            This defines who your idea is for. All other questions measure demand.
          </Text>
        </View>

        {/* Editable options */}
        <View className="mb-3">
          {options.map((option, index) => (
            <EditableOptionRow
              key={option.id}
              option={option}
              index={index}
              onUpdate={handleUpdateOption}
              onRemove={handleRemoveOption}
              onMoveUp={handleMoveUp}
              onMoveDown={handleMoveDown}
              isFirst={index === 0}
              isLast={index === options.length - 1}
              canRemove={options.length > 2}
            />
          ))}
        </View>

        {/* Add option button */}
        {options.length < 6 && (
          <Pressable
            onPress={handleAddOption}
            className="flex-row items-center justify-center py-3 border-2 border-dashed border-neutral-300 rounded-xl mb-3 active:bg-neutral-50"
          >
            <Ionicons name="add-circle-outline" size={20} color="#6366F1" />
            <Text className="text-sm font-medium text-indigo-600 ml-2">
              Add Option ({options.length}/6)
            </Text>
          </Pressable>
        )}

        {/* Reset to defaults link */}
        <Pressable onPress={handleResetToDefaults} className="self-start">
          <Text className="text-sm text-neutral-500 underline">
            Reset to defaults
          </Text>
        </Pressable>
      </View>

      {/* Divider */}
      <View className="h-px bg-neutral-200 my-4" />

      {/* Questions 2-4 - Locked */}
      <View className="mb-4">
        <View className="flex-row items-center mb-4">
          <Ionicons name="shield-checkmark" size={18} color="#6366F1" />
          <Text className="text-base font-semibold text-neutral-900 ml-2">
            Core Demand Signals
          </Text>
        </View>
        <Text className="text-sm text-neutral-500 mb-4">
          Questions 2-4 and 6 cannot be edited. They measure real demand signals.
        </Text>

        {/* Q2, Q3, Q4 only */}
        {LOCKED_QUESTIONS.filter(q => q.id !== "q6").map((q, idx) => (
          <LockedQuestionCard key={q.id} question={q} questionNumber={idx + 2} />
        ))}
      </View>

      {/* Divider */}
      <View className="h-px bg-neutral-200 my-4" />

      {/* Question 5 - Behavior Proof (Editable) */}
      <View className="mb-6">
        <View className="flex-row items-center justify-between mb-2">
          <View className="flex-row items-center">
            <Text className="text-sm font-medium text-neutral-500 mr-2">
              Question 5
            </Text>
            <View className="bg-emerald-100 px-2 py-0.5 rounded-full">
              <Text className="text-xs font-medium text-emerald-700">Editable</Text>
            </View>
          </View>
        </View>

        {/* Question text input */}
        <View className="mb-3">
          <Text className="text-xs text-neutral-400 mb-1">Question Text</Text>
          <TextInput
            className="bg-white border border-neutral-200 rounded-xl px-4 py-3 text-base text-neutral-900"
            value={q5QuestionText}
            onChangeText={(text) => onQ5QuestionTextChange?.(text)}
            placeholder="Enter question text"
            placeholderTextColor="#9CA3AF"
            maxLength={100}
          />
        </View>

        {/* Helper text */}
        <View className="bg-indigo-50 border border-indigo-100 rounded-lg p-3 mb-4">
          <Text className="text-sm text-indigo-700 leading-relaxed">
            Measures effort level already spent trying to solve the problem. Map each option to a system signal for consistent analytics.
          </Text>
        </View>

        {/* Table header */}
        <View className="flex-row items-center px-3 mb-2">
          <Text className="flex-1 text-xs font-medium text-neutral-500 uppercase tracking-wide">
            Display Text
          </Text>
          <Text className="text-xs font-medium text-neutral-500 uppercase tracking-wide w-28 text-right">
            System Signal
          </Text>
        </View>

        {/* Editable options */}
        <View className="mb-3">
          {q5Opts.map((option, index) => (
            <Q5OptionRow
              key={option.id}
              option={option}
              index={index}
              onUpdateText={handleUpdateQ5Text}
              onUpdateSignal={handleUpdateQ5Signal}
              onRemove={handleRemoveQ5Option}
              canRemove={q5Opts.length > 2}
              onOpenSignalPicker={handleOpenSignalPicker}
            />
          ))}
        </View>

        {/* Add option button */}
        {q5Opts.length < 4 && (
          <Pressable
            onPress={handleAddQ5Option}
            className="flex-row items-center justify-center py-3 border-2 border-dashed border-neutral-300 rounded-xl mb-3 active:bg-neutral-50"
          >
            <Ionicons name="add-circle-outline" size={20} color="#6366F1" />
            <Text className="text-sm font-medium text-indigo-600 ml-2">
              Add Option ({q5Opts.length}/4)
            </Text>
          </Pressable>
        )}

        {/* Reset to defaults link */}
        {onQ5OptionsChange && onQ5QuestionTextChange && (
          <Pressable onPress={handleResetQ5ToDefaults} className="self-start">
            <Text className="text-sm text-neutral-500 underline">
              Reset to defaults
            </Text>
          </Pressable>
        )}

        {/* Signal label */}
        <View className="flex-row items-center mt-3">
          <View className="w-2 h-2 rounded-full bg-indigo-500 mr-2" />
          <Text className="text-xs font-medium text-indigo-600 uppercase tracking-wide">
            Behavior proof
          </Text>
        </View>
      </View>

      {/* Divider */}
      <View className="h-px bg-neutral-200 my-4" />

      {/* Question 6 - Locked */}
      <View className="mb-4">
        {LOCKED_QUESTIONS.filter(q => q.id === "q6").map((q) => (
          <LockedQuestionCard key={q.id} question={q} questionNumber={6} />
        ))}
      </View>

      {/* Divider */}
      <View className="h-px bg-neutral-200 my-4" />

      {/* Question 7 - Willingness to Pay (Optional Insight) */}
      <View className="mb-4">
        <View className="flex-row items-center mb-3">
          <Ionicons name="information-circle" size={18} color="#9CA3AF" />
          <Text className="text-sm font-medium text-neutral-500 ml-2">
            Final Question — does not affect validation score
          </Text>
        </View>

        <LockedQuestionCard question={WILLINGNESS_TO_PAY_QUESTION} questionNumber={7} />
      </View>

      {/* Scoring Transparency Card */}
      <ScoringRulesCard />

      {/* Signal Picker Modal */}
      <Modal
        visible={signalPickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setSignalPickerVisible(false)}
      >
        <Pressable
          className="flex-1 bg-black/50 justify-end"
          onPress={() => setSignalPickerVisible(false)}
        >
          <Pressable
            className="bg-white rounded-t-3xl"
            onPress={(e) => e.stopPropagation()}
          >
            <View className="p-6">
              <Text className="text-lg font-bold text-neutral-900 mb-1">
                Select System Signal
              </Text>
              <Text className="text-sm text-neutral-500 mb-4">
                Choose the effort level this option represents for analytics.
              </Text>

              {(["EFFORT_HIGH", "EFFORT_MEDIUM", "EFFORT_LOW", "EFFORT_NONE"] as EffortSignal[]).map((signal) => (
                <Pressable
                  key={signal}
                  onPress={() => {
                    if (selectedOptionId) {
                      handleUpdateQ5Signal(selectedOptionId, signal);
                    }
                  }}
                  className={`flex-row items-center justify-between py-4 px-4 rounded-xl mb-2 ${
                    selectedOption?.signal === signal
                      ? "bg-indigo-50 border-2 border-indigo-500"
                      : "bg-neutral-50 border border-neutral-200"
                  }`}
                >
                  <View>
                    <Text className={`text-base font-medium ${
                      selectedOption?.signal === signal ? "text-indigo-700" : "text-neutral-900"
                    }`}>
                      {EFFORT_SIGNAL_LABELS[signal]}
                    </Text>
                    <Text className="text-xs text-neutral-500 mt-0.5">
                      {signal === "EFFORT_HIGH" && "Significant prior investment"}
                      {signal === "EFFORT_MEDIUM" && "Some attempts made"}
                      {signal === "EFFORT_LOW" && "Minimal effort so far"}
                      {signal === "EFFORT_NONE" && "No prior attempts"}
                    </Text>
                  </View>
                  {selectedOption?.signal === signal && (
                    <Ionicons name="checkmark-circle" size={24} color="#6366F1" />
                  )}
                </Pressable>
              ))}

              <Pressable
                onPress={() => setSignalPickerVisible(false)}
                className="py-4 mt-2"
              >
                <Text className="text-center text-neutral-500 font-medium">
                  Cancel
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

