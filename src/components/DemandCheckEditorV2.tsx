import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  Modal,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  interpolate,
  Extrapolation,
} from "react-native-reanimated";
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
import { v4 as uuidv4 } from "uuid";

interface DemandCheckEditorProps {
  demandCheckConfig: DemandCheckConfig | undefined;
  onConfigChange: (config: DemandCheckConfig) => void;
}

// Signal descriptions for the expandable info cards
const SIGNAL_DESCRIPTIONS: Record<SignalType, { summary: string; detail: string }> = {
  AUDIENCE: {
    summary: "Identifies who your respondents are",
    detail: "This helps segment your analytics by user type. Each option represents a different audience persona you want to track.",
  },
  REALITY_CHECK: {
    summary: "Determines if the problem is currently active",
    detail: "People actively dealing with a problem are more likely to convert. This signal separates tire-kickers from real prospects.",
  },
  PAIN: {
    summary: "Measures how frustrating the problem is",
    detail: "High pain means stronger buying motivation. People in pain actively seek solutions and are willing to pay for relief.",
  },
  URGENCY: {
    summary: "Identifies active solution seekers",
    detail: "People actively searching for solutions have the highest conversion rates. They are ready to act now.",
  },
  ACTION: {
    summary: "Shows if they have tried before",
    detail: "Prior attempts indicate they understand the problem value and are more likely to pay for a better solution.",
  },
  INTENT: {
    summary: "Reveals their engagement level",
    detail: "Early access seekers are your most engaged potential customers. They want to be first and are willing to pay premium prices.",
  },
  TRUTH: {
    summary: "The ultimate validation - willingness to pay",
    detail: "This is the truth signal. Willingness to pay indicates real demand and separates interest from commitment.",
  },
};

// Signal tag colors
const SIGNAL_TAG_COLORS: Record<SignalType, { bg: string; text: string }> = {
  AUDIENCE: { bg: "#DCFCE7", text: "#166534" },
  REALITY_CHECK: { bg: "#FEF3C7", text: "#92400E" },
  PAIN: { bg: "#FEE2E2", text: "#991B1B" },
  URGENCY: { bg: "#FFEDD5", text: "#9A3412" },
  ACTION: { bg: "#E0E7FF", text: "#3730A3" },
  INTENT: { bg: "#F3E8FF", text: "#6B21A8" },
  TRUTH: { bg: "#ECFDF5", text: "#065F46" },
};

// Animated Pressable for micro-interactions
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// Collapsible Info Card Component
interface InfoCardProps {
  signalType: SignalType;
}

const InfoCard = ({ signalType }: InfoCardProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const expandAnim = useSharedValue(0);

  const handleToggle = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsExpanded(!isExpanded);
    expandAnim.value = withTiming(isExpanded ? 0 : 1, { duration: 200 });
  };

  const contentStyle = useAnimatedStyle(() => ({
    height: interpolate(expandAnim.value, [0, 1], [0, 80], Extrapolation.CLAMP),
    opacity: expandAnim.value,
    overflow: "hidden" as const,
  }));

  const chevronStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${interpolate(expandAnim.value, [0, 1], [0, 180])}deg` }],
  }));

  const description = SIGNAL_DESCRIPTIONS[signalType];

  return (
    <View className="mb-4">
      <Pressable
        onPress={handleToggle}
        className="flex-row items-center bg-neutral-50 rounded-xl px-4 py-3 border border-neutral-100"
      >
        <Ionicons name="information-circle-outline" size={18} color="#6B7280" />
        <Text className="flex-1 text-sm text-neutral-600 ml-2 font-medium">
          What this measures
        </Text>
        <Animated.View style={chevronStyle}>
          <Ionicons name="chevron-down" size={16} color="#9CA3AF" />
        </Animated.View>
      </Pressable>

      <Animated.View style={contentStyle}>
        <View className="px-4 pt-3">
          <Text className="text-sm text-neutral-700 leading-relaxed mb-2">
            {description.detail}
          </Text>
          <View className="flex-row items-center">
            <Ionicons name="pulse-outline" size={12} color="#9CA3AF" />
            <Text className="text-xs text-neutral-400 ml-1">
              System signal: {SIGNAL_TYPE_LABELS[signalType]}
            </Text>
          </View>
        </View>
      </Animated.View>
    </View>
  );
};

// Draggable Option Row Component
interface OptionRowProps {
  option: DemandOption;
  index: number;
  isAudienceQuestion: boolean;
  onUpdateText: (id: string, text: string) => void;
  onMoveUp: (id: string) => void;
  onMoveDown: (id: string) => void;
  onRemove?: (id: string) => void;
  isFirst: boolean;
  isLast: boolean;
  canRemove: boolean;
}

const OptionRow = ({
  option,
  index,
  isAudienceQuestion,
  onUpdateText,
  onMoveUp,
  onMoveDown,
  onRemove,
  isFirst,
  isLast,
  canRemove,
}: OptionRowProps) => {
  const scaleAnim = useSharedValue(1);

  const handlePressIn = () => {
    scaleAnim.value = withSpring(0.98);
  };

  const handlePressOut = () => {
    scaleAnim.value = withSpring(1);
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scaleAnim.value }],
  }));

  return (
    <Animated.View style={animatedStyle} className="mb-3">
      <View className="flex-row items-stretch bg-white rounded-xl border border-neutral-200 overflow-hidden">
        {/* Drag handle area with up/down controls */}
        <View className="bg-neutral-50 border-r border-neutral-100 justify-center">
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onMoveUp(option.id);
            }}
            disabled={isFirst}
            className="px-3 py-2"
            style={{ opacity: isFirst ? 0.3 : 1 }}
          >
            <Ionicons name="chevron-up" size={16} color="#525252" />
          </Pressable>
          <View className="h-px bg-neutral-200 mx-2" />
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onMoveDown(option.id);
            }}
            disabled={isLast}
            className="px-3 py-2"
            style={{ opacity: isLast ? 0.3 : 1 }}
          >
            <Ionicons name="chevron-down" size={16} color="#525252" />
          </Pressable>
        </View>

        {/* Text input area */}
        <View className="flex-1 flex-row items-center">
          <TextInput
            className="flex-1 px-4 py-4 text-base text-neutral-900"
            value={option.displayText}
            onChangeText={(text) => onUpdateText(option.id, text)}
            placeholder="Enter option text..."
            placeholderTextColor="#9CA3AF"
            maxLength={80}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
          />
        </View>

        {/* Locked meaning pill OR remove button for audience */}
        {isAudienceQuestion ? (
          canRemove && onRemove ? (
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                onRemove(option.id);
              }}
              className="px-3 justify-center bg-neutral-50 border-l border-neutral-100"
            >
              <Ionicons name="trash-outline" size={18} color="#EF4444" />
            </Pressable>
          ) : (
            <View className="px-3 justify-center bg-neutral-50 border-l border-neutral-100">
              <View className="flex-row items-center px-2 py-1 bg-green-50 rounded-md">
                <Text className="text-xs text-green-700 font-medium">Audience</Text>
              </View>
            </View>
          )
        ) : (
          <View className="px-3 justify-center bg-neutral-50 border-l border-neutral-100">
            <View className="flex-row items-center">
              <Ionicons name="lock-closed" size={10} color="#9CA3AF" />
              <Text className="text-xs text-neutral-500 ml-1 font-medium">
                {MEANING_DISPLAY_LABELS[option.meaning]}
              </Text>
            </View>
          </View>
        )}
      </View>
    </Animated.View>
  );
};

// Question Card Component - Clean, uncluttered design
interface QuestionCardProps {
  question: DemandQuestion;
  questionNumber: number;
  isFirstQuestion: boolean;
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
  isFirstQuestion,
  onUpdateQuestion,
  onUpdateOptionText,
  onMoveOptionUp,
  onMoveOptionDown,
  onAddOption,
  onRemoveOption,
  onResetQuestion,
}: QuestionCardProps) => {
  // First question (Q2) starts expanded, others collapsed
  const [isExpanded, setIsExpanded] = useState(isFirstQuestion || questionNumber === 2);
  const expandAnim = useSharedValue(isFirstQuestion || questionNumber === 2 ? 1 : 0);

  const isAudienceQuestion = question.signalType === "AUDIENCE";
  const sortedOptions = [...question.options].sort((a, b) => a.order - b.order);
  const tagColors = SIGNAL_TAG_COLORS[question.signalType];

  const handleToggle = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsExpanded(!isExpanded);
    expandAnim.value = withTiming(isExpanded ? 0 : 1, { duration: 250 });
  };

  const chevronStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${interpolate(expandAnim.value, [0, 1], [0, 180])}deg` }],
  }));

  return (
    <View className="bg-white rounded-2xl mb-5 overflow-hidden" style={{
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.04,
      shadowRadius: 8,
      elevation: 2,
    }}>
      {/* Header Row */}
      <Pressable
        onPress={handleToggle}
        className="flex-row items-center justify-between px-5 py-4 border-b border-neutral-100"
      >
        <View className="flex-row items-center flex-1">
          <Text className="text-base font-semibold text-neutral-800 mr-3">
            Question {questionNumber}
          </Text>
          <View
            className="px-2.5 py-1 rounded-full"
            style={{ backgroundColor: tagColors.bg }}
          >
            <Text
              className="text-xs font-semibold"
              style={{ color: tagColors.text }}
            >
              {SIGNAL_TYPE_LABELS[question.signalType]}
            </Text>
          </View>
        </View>
        <Animated.View style={chevronStyle}>
          <Ionicons name="chevron-down" size={20} color="#9CA3AF" />
        </Animated.View>
      </Pressable>

      {/* Expandable Content */}
      {isExpanded && (
        <View className="px-5 py-5">
          {/* Question Text Input */}
          <View className="mb-5">
            <Text className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-2">
              Question text
            </Text>
            <TextInput
              className="bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-3.5 text-base text-neutral-900"
              value={question.displayQuestion}
              onChangeText={(text) => onUpdateQuestion(question.id, text)}
              placeholder="Enter your question..."
              placeholderTextColor="#9CA3AF"
              multiline
              maxLength={200}
              style={{ minHeight: 56 }}
            />
          </View>

          {/* Info Card */}
          <InfoCard signalType={question.signalType} />

          {/* Answer Options */}
          <View className="mb-4">
            <Text className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-3">
              Answer options
            </Text>
            {sortedOptions.map((option, index) => (
              <OptionRow
                key={option.id}
                option={option}
                index={index}
                isAudienceQuestion={isAudienceQuestion}
                onUpdateText={(id, text) => onUpdateOptionText(question.id, id, text)}
                onMoveUp={(id) => onMoveOptionUp(question.id, id)}
                onMoveDown={(id) => onMoveOptionDown(question.id, id)}
                onRemove={isAudienceQuestion ? (id) => onRemoveOption(question.id, id) : undefined}
                isFirst={index === 0}
                isLast={index === sortedOptions.length - 1}
                canRemove={isAudienceQuestion && sortedOptions.length > 2}
              />
            ))}

            {/* Add option button for audience question */}
            {isAudienceQuestion && sortedOptions.length < 6 && (
              <Pressable
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  onAddOption(question.id);
                }}
                className="flex-row items-center justify-center py-3.5 border-2 border-dashed border-neutral-200 rounded-xl mt-1 active:bg-neutral-50"
              >
                <Ionicons name="add" size={18} color="#6366F1" />
                <Text className="text-sm font-medium text-indigo-600 ml-1.5">
                  Add option ({sortedOptions.length}/6)
                </Text>
              </Pressable>
            )}
          </View>

          {/* Reset Link */}
          <Pressable
            onPress={() => {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              onResetQuestion(question.id);
            }}
            className="self-start py-1"
          >
            <Text className="text-sm text-neutral-400 underline">
              Reset to defaults
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
};

// Main Editor Component
export default function DemandCheckEditorV2({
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

  // Move option up (swap order values)
  const handleMoveOptionUp = useCallback(
    (questionId: string, optionId: string) => {
      const updatedQuestions = questions.map((q) => {
        if (q.id !== questionId) return q;
        const sortedOptions = [...q.options].sort((a, b) => a.order - b.order);
        const idx = sortedOptions.findIndex((opt) => opt.id === optionId);
        if (idx <= 0) return q;

        // Swap order values - meaning stays with the option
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

  // Move option down (swap order values)
  const handleMoveOptionDown = useCallback(
    (questionId: string, optionId: string) => {
      const updatedQuestions = questions.map((q) => {
        if (q.id !== questionId) return q;
        const sortedOptions = [...q.options].sort((a, b) => a.order - b.order);
        const idx = sortedOptions.findIndex((opt) => opt.id === optionId);
        if (idx < 0 || idx >= sortedOptions.length - 1) return q;

        // Swap order values - meaning stays with the option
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
        <Text className="text-2xl font-bold text-neutral-900 mb-2">
          Demand Check
        </Text>
        <Text className="text-base text-neutral-500 leading-relaxed">
          Customize your validation questions. Edit display text freely — analytics tracking is locked to system meanings.
        </Text>
      </View>

      {/* Questions */}
      {questions.map((question, idx) => (
        <QuestionCard
          key={question.id}
          question={question}
          questionNumber={idx + 1}
          isFirstQuestion={idx === 0}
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
        className="flex-row items-center justify-center py-3.5 border border-neutral-200 rounded-xl mb-6 bg-white active:bg-neutral-50"
      >
        <Ionicons name="refresh-outline" size={18} color="#525252" />
        <Text className="text-sm font-medium text-neutral-600 ml-2">
          Reset All to Defaults
        </Text>
      </Pressable>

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
            className="bg-white rounded-2xl p-6 w-full max-w-sm"
            onPress={(e) => e.stopPropagation()}
          >
            <View className="items-center mb-4">
              <View className="w-12 h-12 rounded-full bg-amber-100 items-center justify-center mb-3">
                <Ionicons name="warning-outline" size={24} color="#F59E0B" />
              </View>
              <Text className="text-lg font-semibold text-neutral-900 text-center">
                Reset All Questions?
              </Text>
            </View>
            <Text className="text-sm text-neutral-600 mb-6 text-center leading-relaxed">
              This will restore all question text and options to their default values. Your existing analytics data will not be affected.
            </Text>
            <View className="flex-row gap-3">
              <Pressable
                onPress={() => setShowResetModal(false)}
                className="flex-1 py-3.5 border border-neutral-300 rounded-xl active:bg-neutral-50"
              >
                <Text className="text-sm font-semibold text-neutral-600 text-center">
                  Cancel
                </Text>
              </Pressable>
              <Pressable
                onPress={handleResetAll}
                className="flex-1 py-3.5 bg-red-500 rounded-xl active:bg-red-600"
              >
                <Text className="text-sm font-semibold text-white text-center">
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
