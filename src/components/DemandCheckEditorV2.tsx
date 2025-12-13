import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  Modal,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import {
  DemandQuestion,
  DemandOption,
  SignalType,
  OptionMeaning,
  SIGNAL_TYPE_LABELS,
  MEANING_DISPLAY_LABELS,
  DemandCheckConfig,
} from "../types/demandCheck";
import {
  createDefaultDemandQuestions,
  getDefaultQuestionById,
} from "../utils/demandCheckDefaults";
import { VALIDATION_THRESHOLDS } from "../state/validationStore";
import { v4 as uuidv4 } from "uuid";

interface DemandCheckEditorProps {
  demandCheckConfig: DemandCheckConfig | undefined;
  onConfigChange: (config: DemandCheckConfig) => void;
}

// Draggable Option Row Component
interface DraggableOptionRowProps {
  option: DemandOption;
  index: number;
  isAudienceQuestion: boolean;
  onUpdateText: (id: string, text: string) => void;
  onMoveUp: (id: string) => void;
  onMoveDown: (id: string) => void;
  isFirst: boolean;
  isLast: boolean;
}

const DraggableOptionRow = ({
  option,
  index,
  isAudienceQuestion,
  onUpdateText,
  onMoveUp,
  onMoveDown,
  isFirst,
  isLast,
}: DraggableOptionRowProps) => {
  return (
    <View className="flex-row items-center bg-white border border-neutral-200 rounded-xl mb-2 overflow-hidden">
      {/* Drag handle / reorder buttons */}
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
        value={option.displayText}
        onChangeText={(text) => onUpdateText(option.id, text)}
        placeholder="Option label"
        placeholderTextColor="#9CA3AF"
        maxLength={80}
      />

      {/* Locked meaning badge */}
      {!isAudienceQuestion && (
        <View className="flex-row items-center px-3 py-2 bg-neutral-50 border-l border-neutral-100">
          <Ionicons name="lock-closed" size={10} color="#9CA3AF" />
          <Text className="text-xs text-neutral-500 ml-1 font-medium">
            {MEANING_DISPLAY_LABELS[option.meaning]}
          </Text>
        </View>
      )}
    </View>
  );
};

// Question Card Component
interface QuestionCardProps {
  question: DemandQuestion;
  questionNumber: number;
  onUpdateQuestion: (questionId: string, displayQuestion: string) => void;
  onUpdateOptionText: (questionId: string, optionId: string, text: string) => void;
  onMoveOptionUp: (questionId: string, optionId: string) => void;
  onMoveOptionDown: (questionId: string, optionId: string) => void;
  onAddOption: (questionId: string) => void;
  onRemoveOption: (questionId: string, optionId: string) => void;
  onResetQuestion: (questionId: string) => void;
}

const QuestionCard = ({
  question,
  questionNumber,
  onUpdateQuestion,
  onUpdateOptionText,
  onMoveOptionUp,
  onMoveOptionDown,
  onAddOption,
  onRemoveOption,
  onResetQuestion,
}: QuestionCardProps) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const isAudienceQuestion = question.signalType === "AUDIENCE";
  const sortedOptions = [...question.options].sort((a, b) => a.order - b.order);

  return (
    <View className="bg-white border border-neutral-200 rounded-2xl mb-4 overflow-hidden">
      {/* Header */}
      <Pressable
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          setIsExpanded(!isExpanded);
        }}
        className="flex-row items-center justify-between p-4 bg-neutral-50 border-b border-neutral-100"
      >
        <View className="flex-row items-center flex-1">
          <Text className="text-sm font-medium text-neutral-500 mr-2">
            Question {questionNumber}
          </Text>
          <View
            className="px-2 py-0.5 rounded-full"
            style={{
              backgroundColor: isAudienceQuestion ? "#DCFCE7" : "#EEF2FF",
            }}
          >
            <Text
              className="text-xs font-semibold"
              style={{
                color: isAudienceQuestion ? "#166534" : "#4338CA",
              }}
            >
              {SIGNAL_TYPE_LABELS[question.signalType]}
            </Text>
          </View>
        </View>
        <Ionicons
          name={isExpanded ? "chevron-up" : "chevron-down"}
          size={20}
          color="#9CA3AF"
        />
      </Pressable>

      {isExpanded && (
        <View className="p-4">
          {/* Description */}
          <View className="bg-indigo-50 border border-indigo-100 rounded-lg p-3 mb-4">
            <Text className="text-sm text-indigo-700 leading-relaxed">
              {question.description}
            </Text>
          </View>

          {/* Question Text Input */}
          <View className="mb-4">
            <Text className="text-xs font-medium text-neutral-500 uppercase tracking-wide mb-2">
              Question Text
            </Text>
            <TextInput
              className="bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-3 text-base text-neutral-900"
              value={question.displayQuestion}
              onChangeText={(text) => onUpdateQuestion(question.id, text)}
              placeholder="Enter question text"
              placeholderTextColor="#9CA3AF"
              multiline
              maxLength={200}
            />
          </View>

          {/* Options */}
          <View className="mb-3">
            <Text className="text-xs font-medium text-neutral-500 uppercase tracking-wide mb-2">
              Answer Options
            </Text>
            {sortedOptions.map((option, index) => (
              <View key={option.id} className="flex-row items-center">
                <View className="flex-1">
                  <DraggableOptionRow
                    option={option}
                    index={index}
                    isAudienceQuestion={isAudienceQuestion}
                    onUpdateText={(id, text) => onUpdateOptionText(question.id, id, text)}
                    onMoveUp={(id) => onMoveOptionUp(question.id, id)}
                    onMoveDown={(id) => onMoveOptionDown(question.id, id)}
                    isFirst={index === 0}
                    isLast={index === sortedOptions.length - 1}
                  />
                </View>
                {/* Remove button for audience question only */}
                {isAudienceQuestion && sortedOptions.length > 2 && (
                  <Pressable
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      onRemoveOption(question.id, option.id);
                    }}
                    className="ml-2 p-2"
                  >
                    <Ionicons name="close-circle" size={20} color="#EF4444" />
                  </Pressable>
                )}
              </View>
            ))}
          </View>

          {/* Add option button for audience question */}
          {isAudienceQuestion && sortedOptions.length < 6 && (
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                onAddOption(question.id);
              }}
              className="flex-row items-center justify-center py-3 border-2 border-dashed border-neutral-300 rounded-xl mb-3 active:bg-neutral-50"
            >
              <Ionicons name="add-circle-outline" size={20} color="#6366F1" />
              <Text className="text-sm font-medium text-indigo-600 ml-2">
                Add Option ({sortedOptions.length}/6)
              </Text>
            </Pressable>
          )}

          {/* Helper text for reordering */}
          <View className="flex-row items-center mt-2">
            <Ionicons name="information-circle-outline" size={14} color="#9CA3AF" />
            <Text className="text-xs text-neutral-400 ml-1">
              Reordering changes presentation only. Analytics use locked system meaning.
            </Text>
          </View>

          {/* Reset to defaults link */}
          <Pressable
            onPress={() => {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              onResetQuestion(question.id);
            }}
            className="self-start mt-3"
          >
            <Text className="text-sm text-neutral-500 underline">
              Reset to defaults
            </Text>
          </Pressable>
        </View>
      )}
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
              {"\u2265"} {Math.round(VALIDATION_THRESHOLDS.activeProblem * 100)}% actively dealing with the problem
            </Text>
          </View>
        </View>

        <View className="flex-row items-start mt-2">
          <View className="w-5 h-5 rounded-full bg-emerald-500/20 items-center justify-center mr-3 mt-0.5">
            <Ionicons name="checkmark" size={12} color="#10B981" />
          </View>
          <View className="flex-1">
            <Text className="text-sm text-white">
              {"\u2265"} {Math.round(VALIDATION_THRESHOLDS.highPain * 100)}% high pain / urgency
            </Text>
          </View>
        </View>

        <View className="flex-row items-start mt-2">
          <View className="w-5 h-5 rounded-full bg-emerald-500/20 items-center justify-center mr-3 mt-0.5">
            <Ionicons name="checkmark" size={12} color="#10B981" />
          </View>
          <View className="flex-1">
            <Text className="text-sm text-white">
              {"\u2265"} {Math.round(VALIDATION_THRESHOLDS.willingToPay * 100)}% willing to pay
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
  demandCheckConfig,
  onConfigChange,
}: DemandCheckEditorProps) {
  // Initialize with provided config or defaults
  const questions = demandCheckConfig?.questions?.length
    ? demandCheckConfig.questions
    : createDefaultDemandQuestions();

  const [showResetModal, setShowResetModal] = useState(false);

  // Update question display text
  const handleUpdateQuestion = useCallback(
    (questionId: string, displayQuestion: string) => {
      const updatedQuestions = questions.map((q) =>
        q.id === questionId ? { ...q, displayQuestion } : q
      );
      onConfigChange({
        questions: updatedQuestions,
        version: demandCheckConfig?.version || 1,
      });
    },
    [questions, onConfigChange, demandCheckConfig]
  );

  // Update option display text
  const handleUpdateOptionText = useCallback(
    (questionId: string, optionId: string, text: string) => {
      const updatedQuestions = questions.map((q) => {
        if (q.id !== questionId) return q;
        return {
          ...q,
          options: q.options.map((opt) =>
            opt.id === optionId ? { ...opt, displayText: text } : opt
          ),
        };
      });
      onConfigChange({
        questions: updatedQuestions,
        version: demandCheckConfig?.version || 1,
      });
    },
    [questions, onConfigChange, demandCheckConfig]
  );

  // Move option up
  const handleMoveOptionUp = useCallback(
    (questionId: string, optionId: string) => {
      const updatedQuestions = questions.map((q) => {
        if (q.id !== questionId) return q;
        const sortedOptions = [...q.options].sort((a, b) => a.order - b.order);
        const idx = sortedOptions.findIndex((opt) => opt.id === optionId);
        if (idx <= 0) return q;

        // Swap order values
        const newOptions = sortedOptions.map((opt, i) => {
          if (i === idx - 1) return { ...opt, order: idx };
          if (i === idx) return { ...opt, order: idx - 1 };
          return opt;
        });

        return { ...q, options: newOptions };
      });
      onConfigChange({
        questions: updatedQuestions,
        version: demandCheckConfig?.version || 1,
      });
    },
    [questions, onConfigChange, demandCheckConfig]
  );

  // Move option down
  const handleMoveOptionDown = useCallback(
    (questionId: string, optionId: string) => {
      const updatedQuestions = questions.map((q) => {
        if (q.id !== questionId) return q;
        const sortedOptions = [...q.options].sort((a, b) => a.order - b.order);
        const idx = sortedOptions.findIndex((opt) => opt.id === optionId);
        if (idx < 0 || idx >= sortedOptions.length - 1) return q;

        // Swap order values
        const newOptions = sortedOptions.map((opt, i) => {
          if (i === idx) return { ...opt, order: idx + 1 };
          if (i === idx + 1) return { ...opt, order: idx };
          return opt;
        });

        return { ...q, options: newOptions };
      });
      onConfigChange({
        questions: updatedQuestions,
        version: demandCheckConfig?.version || 1,
      });
    },
    [questions, onConfigChange, demandCheckConfig]
  );

  // Add option (audience question only)
  const handleAddOption = useCallback(
    (questionId: string) => {
      const updatedQuestions = questions.map((q) => {
        if (q.id !== questionId || q.signalType !== "AUDIENCE") return q;
        if (q.options.length >= 6) return q;

        const newOption: DemandOption = {
          id: uuidv4(),
          displayText: "",
          meaning: "AUDIENCE_OPTION",
          order: q.options.length,
        };

        return { ...q, options: [...q.options, newOption] };
      });
      onConfigChange({
        questions: updatedQuestions,
        version: demandCheckConfig?.version || 1,
      });
    },
    [questions, onConfigChange, demandCheckConfig]
  );

  // Remove option (audience question only)
  const handleRemoveOption = useCallback(
    (questionId: string, optionId: string) => {
      const updatedQuestions = questions.map((q) => {
        if (q.id !== questionId || q.signalType !== "AUDIENCE") return q;
        if (q.options.length <= 2) return q;

        const filtered = q.options.filter((opt) => opt.id !== optionId);
        // Reindex order values
        const reindexed = filtered
          .sort((a, b) => a.order - b.order)
          .map((opt, idx) => ({ ...opt, order: idx }));

        return { ...q, options: reindexed };
      });
      onConfigChange({
        questions: updatedQuestions,
        version: demandCheckConfig?.version || 1,
      });
    },
    [questions, onConfigChange, demandCheckConfig]
  );

  // Reset single question to defaults
  const handleResetQuestion = useCallback(
    (questionId: string) => {
      const defaultQuestion = getDefaultQuestionById(questionId);
      if (!defaultQuestion) return;

      const updatedQuestions = questions.map((q) =>
        q.id === questionId
          ? {
              ...defaultQuestion,
              options: defaultQuestion.options.map((opt, idx) => ({
                ...opt,
                id: uuidv4(),
                order: idx,
              })),
            }
          : q
      );
      onConfigChange({
        questions: updatedQuestions,
        version: demandCheckConfig?.version || 1,
      });
    },
    [questions, onConfigChange, demandCheckConfig]
  );

  // Reset all questions to defaults
  const handleResetAll = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onConfigChange({
      questions: createDefaultDemandQuestions(),
      version: 1,
    });
    setShowResetModal(false);
  }, [onConfigChange]);

  return (
    <View className="flex-1">
      {/* Header */}
      <View className="mb-6">
        <Text className="text-2xl font-bold text-neutral-900 mb-1">
          Demand Check
        </Text>
        <Text className="text-sm text-neutral-500 leading-relaxed">
          These questions determine whether this idea is worth building. Edit display text freely - analytics tracking is locked.
        </Text>
      </View>

      {/* Questions */}
      {questions.map((question, idx) => (
        <QuestionCard
          key={question.id}
          question={question}
          questionNumber={idx + 1}
          onUpdateQuestion={handleUpdateQuestion}
          onUpdateOptionText={handleUpdateOptionText}
          onMoveOptionUp={handleMoveOptionUp}
          onMoveOptionDown={handleMoveOptionDown}
          onAddOption={handleAddOption}
          onRemoveOption={handleRemoveOption}
          onResetQuestion={handleResetQuestion}
        />
      ))}

      {/* Reset All Button */}
      <Pressable
        onPress={() => setShowResetModal(true)}
        className="flex-row items-center justify-center py-3 border border-neutral-300 rounded-xl mb-4 active:bg-neutral-50"
      >
        <Ionicons name="refresh-outline" size={18} color="#525252" />
        <Text className="text-sm font-medium text-neutral-600 ml-2">
          Reset All to Defaults
        </Text>
      </Pressable>

      {/* Scoring Rules Card */}
      <ScoringRulesCard />

      {/* Reset Confirmation Modal */}
      <Modal
        visible={showResetModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowResetModal(false)}
      >
        <Pressable
          className="flex-1 bg-black/50 justify-center items-center px-6"
          onPress={() => setShowResetModal(false)}
        >
          <Pressable
            className="bg-white rounded-2xl p-5 w-full max-w-sm"
            onPress={(e) => e.stopPropagation()}
          >
            <Text className="text-lg font-semibold text-neutral-900 mb-2">
              Reset All Questions?
            </Text>
            <Text className="text-sm text-neutral-600 mb-6">
              This will restore all question text and options to their default values. Your analytics data will not be affected.
            </Text>
            <View className="flex-row gap-3">
              <Pressable
                onPress={() => setShowResetModal(false)}
                className="flex-1 py-3 border border-neutral-300 rounded-xl active:bg-neutral-50"
              >
                <Text className="text-sm font-medium text-neutral-600 text-center">
                  Cancel
                </Text>
              </Pressable>
              <Pressable
                onPress={handleResetAll}
                className="flex-1 py-3 bg-red-500 rounded-xl active:bg-red-600"
              >
                <Text className="text-sm font-medium text-white text-center">
                  Reset All
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
