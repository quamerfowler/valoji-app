import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import {
  AudienceOption,
  AudienceType,
  DEFAULT_AUDIENCE_OPTIONS,
} from "../types/models";
import { VALIDATION_THRESHOLDS } from "../state/validationStore";
import { v4 as uuidv4 } from "uuid";

interface DemandCheckEditorProps {
  audienceOptions: AudienceOption[];
  onAudienceOptionsChange: (options: AudienceOption[]) => void;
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
    id: "q5",
    question: "Have you tried to solve this before?",
    options: ["Yes, I have tried other solutions", "No, this would be my first attempt"],
    signalLabel: "Action signal",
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
}: DemandCheckEditorProps) {
  // Use provided options or defaults
  const options = audienceOptions.length > 0 ? audienceOptions : DEFAULT_AUDIENCE_OPTIONS;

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

      {/* Questions 2-6 - Locked */}
      <View className="mb-4">
        <View className="flex-row items-center mb-4">
          <Ionicons name="shield-checkmark" size={18} color="#6366F1" />
          <Text className="text-base font-semibold text-neutral-900 ml-2">
            Core Demand Signals
          </Text>
        </View>
        <Text className="text-sm text-neutral-500 mb-4">
          These questions cannot be edited. They measure real demand signals.
        </Text>

        {LOCKED_QUESTIONS.map((q, idx) => (
          <LockedQuestionCard key={q.id} question={q} questionNumber={idx + 2} />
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
    </View>
  );
}

