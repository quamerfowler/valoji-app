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
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  interpolate,
} from "react-native-reanimated";
import {
  DemandQuestion,
  DemandOption,
  SignalType,
  SIGNAL_TYPE_LABELS,
  MEANING_DISPLAY_LABELS,
  DemandCheckConfig,
} from "../types/demandCheck";
import {
  createDefaultDemandQuestions,
  getDefaultQuestionById,
} from "../utils/demandCheckDefaults";
import { v4 as uuidv4 } from "uuid";
import { VALIDATION_THRESHOLDS } from "../state/validationStore";

interface DemandCheckEditorProps {
  demandCheckConfig: DemandCheckConfig | undefined;
  onConfigChange: (config: DemandCheckConfig) => void;
}

// Signal descriptions for the info modal
const SIGNAL_DESCRIPTIONS: Record<SignalType, string> = {
  AUDIENCE: "Identifies who your respondents are. This helps segment your analytics by user type.",
  REALITY_CHECK: "Determines if the problem is currently active in respondents' lives. People actively dealing with a problem are more likely to convert.",
  PAIN: "Measures how frustrating the problem is. High pain means stronger buying motivation.",
  URGENCY: "Identifies active solution seekers. People actively searching have the highest conversion rates.",
  ACTION: "Shows if they have tried solutions before. Prior attempts indicate they understand the problem value.",
  INTENT: "Reveals their engagement level. Early access seekers are your most engaged potential customers.",
  TRUTH: "The ultimate validation - willingness to pay indicates real demand.",
};

// Signal tag colors - matching the screenshot style
const SIGNAL_TAG_COLORS: Record<SignalType, { bg: string; text: string }> = {
  AUDIENCE: { bg: "#FEF3C7", text: "#92400E" },      // Yellow/amber
  REALITY_CHECK: { bg: "#D1FAE5", text: "#065F46" }, // Green
  PAIN: { bg: "#FEE2E2", text: "#991B1B" },          // Red
  URGENCY: { bg: "#FFEDD5", text: "#9A3412" },       // Orange
  ACTION: { bg: "#DBEAFE", text: "#1E40AF" },        // Blue
  INTENT: { bg: "#E0E7FF", text: "#3730A3" },        // Indigo
  TRUTH: { bg: "#D1FAE5", text: "#065F46" },         // Green
};

// Info Modal Component
interface InfoModalProps {
  visible: boolean;
  onClose: () => void;
  signalType: SignalType;
}

const InfoModal = ({ visible, onClose, signalType }: InfoModalProps) => {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable
        className="flex-1 bg-black/50 justify-center items-center px-6"
        onPress={onClose}
      >
        <Pressable
          className="bg-white rounded-2xl p-5 w-full max-w-sm"
          onPress={(e) => e.stopPropagation()}
        >
          <View className="flex-row items-center mb-3">
            <View className="w-8 h-8 rounded-full bg-neutral-100 items-center justify-center mr-3">
              <Ionicons name="information" size={18} color="#525252" />
            </View>
            <Text className="text-base font-semibold text-neutral-900 flex-1">
              {SIGNAL_TYPE_LABELS[signalType]}
            </Text>
          </View>
          <Text className="text-sm text-neutral-600 leading-relaxed mb-4">
            {SIGNAL_DESCRIPTIONS[signalType]}
          </Text>
          <Pressable
            onPress={onClose}
            className="py-3 bg-neutral-100 rounded-xl active:bg-neutral-200"
          >
            <Text className="text-sm font-medium text-neutral-700 text-center">
              Got it
            </Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

// Table Row Component - Two column layout
interface TableRowProps {
  option: DemandOption;
  isAudienceQuestion: boolean;
  onUpdateText: (id: string, text: string) => void;
  isLast: boolean;
}

const TableRow = ({
  option,
  isAudienceQuestion,
  onUpdateText,
  isLast,
}: TableRowProps) => {
  return (
    <View
      className={`flex-row ${!isLast ? "border-b border-neutral-200" : ""}`}
    >
      {/* Left column - Editable display text */}
      <View className="flex-1 border-r border-neutral-200 py-3 px-4">
        <TextInput
          className="text-base text-neutral-900"
          value={option.displayText}
          onChangeText={(text) => onUpdateText(option.id, text)}
          placeholder="Enter option text..."
          placeholderTextColor="#9CA3AF"
          maxLength={80}
          multiline
        />
      </View>

      {/* Right column - Locked meaning */}
      <View className="w-32 py-3 px-3 justify-center">
        <Text className="text-base text-neutral-500">
          {isAudienceQuestion ? "—" : MEANING_DISPLAY_LABELS[option.meaning]}
        </Text>
      </View>
    </View>
  );
};

// Collapsible Question Card
interface QuestionCardProps {
  question: DemandQuestion;
  questionNumber: number;
  onUpdateQuestion: (questionId: string, displayQuestion: string) => void;
  onUpdateOptionText: (questionId: string, optionId: string, text: string) => void;
  onAddOption: (questionId: string) => void;
  onRemoveOption: (questionId: string, optionId: string) => void;
  onResetQuestion: (questionId: string) => void;
}

const QuestionCard = ({
  question,
  questionNumber,
  onUpdateQuestion,
  onUpdateOptionText,
  onAddOption,
  onRemoveOption,
  onResetQuestion,
}: QuestionCardProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const rotateAnim = useSharedValue(0);

  const isAudienceQuestion = question.signalType === "AUDIENCE";
  const sortedOptions = [...question.options].sort((a, b) => a.order - b.order);
  const tagColors = SIGNAL_TAG_COLORS[question.signalType];

  const handleToggle = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsExpanded(!isExpanded);
    rotateAnim.value = withTiming(isExpanded ? 0 : 1, { duration: 200 });
  };

  const chevronStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${interpolate(rotateAnim.value, [0, 1], [0, 180])}deg` }],
  }));

  return (
    <View className="mb-3">
      {/* Collapsed Header - Always visible */}
      <Pressable
        onPress={handleToggle}
        className="flex-row items-center justify-between bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-4"
        style={isExpanded ? { borderBottomLeftRadius: 0, borderBottomRightRadius: 0, borderBottomWidth: 0 } : {}}
      >
        <View className="flex-row items-center flex-1">
          <Text className="text-base text-neutral-700 mr-3">
            Question {questionNumber}
          </Text>
          <View
            className="px-2.5 py-1 rounded-md"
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

      {/* Expanded Content */}
      {isExpanded && (
        <View className="bg-white border border-neutral-200 border-t-0 rounded-b-xl px-4 py-5">
          {/* Question Header with Info Icon */}
          <View className="flex-row items-start mb-4">
            <View className="flex-1 flex-row items-start">
              <TextInput
                className="text-xl font-bold text-neutral-900 flex-1"
                value={question.displayQuestion}
                onChangeText={(text) => onUpdateQuestion(question.id, text)}
                placeholder="Enter question..."
                placeholderTextColor="#9CA3AF"
                multiline
                style={{ minHeight: 28 }}
              />
              <Pressable
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setShowInfoModal(true);
                }}
                className="ml-2 mt-1"
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <View className="w-6 h-6 rounded-full bg-neutral-900 items-center justify-center">
                  <Ionicons name="information" size={14} color="#FFFFFF" />
                </View>
              </Pressable>
            </View>
          </View>

          {/* Options Table */}
          <View className="border border-neutral-200 rounded-xl overflow-hidden bg-white mb-4">
            {/* Table Header */}
            <View className="flex-row border-b border-neutral-200 bg-neutral-50">
              <View className="flex-1 border-r border-neutral-200 py-3 px-4">
                <Text className="text-base font-semibold text-neutral-900">
                  display text
                </Text>
                <Text className="text-sm text-neutral-500">(editable)</Text>
              </View>
              <View className="w-32 py-3 px-3 justify-center">
                <Text className="text-base font-semibold text-neutral-900">
                  Match Intent
                </Text>
              </View>
            </View>

            {/* Table Rows */}
            {sortedOptions.map((option, index) => (
              <TableRow
                key={option.id}
                option={option}
                isAudienceQuestion={isAudienceQuestion}
                onUpdateText={(id, text) => onUpdateOptionText(question.id, id, text)}
                isLast={index === sortedOptions.length - 1 && !(isAudienceQuestion && sortedOptions.length < 6)}
              />
            ))}

            {/* Add option row for audience question */}
            {isAudienceQuestion && sortedOptions.length < 6 && (
              <View className="flex-row border-t border-neutral-200">
                <Pressable
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    onAddOption(question.id);
                  }}
                  className="flex-1 py-3 px-4 active:bg-neutral-50"
                >
                  <View className="flex-row items-center">
                    <Ionicons name="add" size={18} color="#6366F1" />
                    <Text className="text-sm text-indigo-600 ml-1">
                      Add option
                    </Text>
                  </View>
                </Pressable>
                <View className="w-32" />
              </View>
            )}
          </View>

          {/* Remove option buttons for audience question */}
          {isAudienceQuestion && sortedOptions.length > 2 && (
            <View className="flex-row flex-wrap mb-3 gap-2">
              {sortedOptions.map((option) => (
                <Pressable
                  key={option.id}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    onRemoveOption(question.id, option.id);
                  }}
                  className="flex-row items-center px-2 py-1 bg-neutral-100 rounded-md active:bg-neutral-200"
                >
                  <Ionicons name="close" size={12} color="#EF4444" />
                  <Text className="text-xs text-neutral-600 ml-1" numberOfLines={1}>
                    Remove {option.displayText.slice(0, 15)}{option.displayText.length > 15 ? "..." : ""}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}

          {/* Reset to defaults link */}
          <Pressable
            onPress={() => {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              onResetQuestion(question.id);
            }}
          >
            <Text className="text-sm text-neutral-400 underline">
              Reset to defaults
            </Text>
          </Pressable>
        </View>
      )}

      {/* Info Modal */}
      <InfoModal
        visible={showInfoModal}
        onClose={() => setShowInfoModal(false)}
        signalType={question.signalType}
      />
    </View>
  );
};

// Scoring Rules Card Component
const ScoringRulesCard = () => {
  return (
    <View className="bg-neutral-900 rounded-2xl p-5 mt-4">
      <View className="flex-row items-center mb-4">
        <Ionicons name="trending-up" size={20} color="#818CF8" />
        <Text className="text-base font-semibold text-white ml-2">
          Validation Scoring Rules
        </Text>
      </View>

      <View>
        <View className="flex-row items-center mb-3">
          <View className="w-5 h-5 rounded-full bg-emerald-500/20 items-center justify-center mr-3">
            <Ionicons name="checkmark" size={12} color="#10B981" />
          </View>
          <Text className="text-sm text-white flex-1">
            {"\u2265"} {Math.round(VALIDATION_THRESHOLDS.activeProblem * 100)}% actively dealing with the problem
          </Text>
        </View>

        <View className="flex-row items-center mb-3">
          <View className="w-5 h-5 rounded-full bg-emerald-500/20 items-center justify-center mr-3">
            <Ionicons name="checkmark" size={12} color="#10B981" />
          </View>
          <Text className="text-sm text-white flex-1">
            {"\u2265"} {Math.round(VALIDATION_THRESHOLDS.highPain * 100)}% high pain / urgency
          </Text>
        </View>

        <View className="flex-row items-center">
          <View className="w-5 h-5 rounded-full bg-emerald-500/20 items-center justify-center mr-3">
            <Ionicons name="checkmark" size={12} color="#10B981" />
          </View>
          <Text className="text-sm text-white flex-1">
            {"\u2265"} {Math.round(VALIDATION_THRESHOLDS.willingToPay * 100)}% willing to pay
          </Text>
        </View>
      </View>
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
          These questions determine whether this idea is worth building. Edit display text freely - analytics tracking is locked.
        </Text>
      </View>

      {/* Collapsible Question Cards */}
      {questions.map((question, idx) => (
        <QuestionCard
          key={question.id}
          question={question}
          questionNumber={idx + 1}
          onUpdateQuestion={handleUpdateQuestion}
          onUpdateOptionText={handleUpdateOptionText}
          onAddOption={handleAddOption}
          onRemoveOption={handleRemoveOption}
          onResetQuestion={handleResetQuestion}
        />
      ))}

      {/* Reset All Button */}
      <Pressable
        onPress={() => setShowResetModal(true)}
        className="flex-row items-center justify-center py-3.5 border border-neutral-200 rounded-xl bg-neutral-50 active:bg-neutral-100"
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
