import React, { useState, useCallback, useMemo } from "react";
import { View, Text, ScrollView, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import {
  MainStackParamList,
  AudienceType,
  PainLevel,
  IntentLevel,
  DemandQuestion,
  DemandOption,
  OptionMeaning,
  MEANING_TO_LEGACY_MAP,
} from "../../types/models";
import { createDefaultDemandQuestions } from "../../utils/demandCheckDefaults";
import useValidationStore from "../../state/validationStore";
import usePagesStore from "../../state/pagesStore";

type DemandCheckScreenProps = {
  navigation: NativeStackNavigationProp<MainStackParamList, "DemandCheck">;
  route: RouteProp<MainStackParamList, "DemandCheck">;
};

type QuestionStep = 1 | 2 | 3 | 4 | 5 | 6 | 7;

// Progress percentages for front-loaded feel
const PROGRESS_MAP: Record<QuestionStep, number> = {
  1: 50, // Start at 50%
  2: 60,
  3: 70,
  4: 78,
  5: 85,
  6: 92,
  7: 98, // Before final submit
};

interface OptionButtonProps {
  label: string;
  selected: boolean;
  onPress: () => void;
}

const OptionButton = ({ label, selected, onPress }: OptionButtonProps) => (
  <Pressable
    onPress={() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onPress();
    }}
    className={`py-3.5 px-4 rounded-xl mb-2 border-2 ${
      selected
        ? "bg-indigo-50 border-indigo-600"
        : "bg-white border-neutral-200"
    }`}
  >
    <Text
      className={`text-base text-center ${
        selected ? "text-indigo-700 font-semibold" : "text-neutral-700"
      }`}
    >
      {label}
    </Text>
  </Pressable>
);

// Response tracking type
interface QuestionResponse {
  questionId: string;
  optionId: string;
  meaning: OptionMeaning;
  displayText: string;
}

export default function DemandCheckScreen({
  navigation,
  route,
}: DemandCheckScreenProps) {
  const insets = useSafeAreaInsets();
  const { pageId, subscriberId, isTest } = route.params;

  // Get page-specific demand check config
  const getPageById = usePagesStore((s) => s.getPageById);
  const page = getPageById(pageId);

  // Get questions from config or use defaults
  const questions = useMemo(() => {
    if (page?.demandCheckConfig?.questions?.length) {
      return page.demandCheckConfig.questions;
    }
    return createDefaultDemandQuestions();
  }, [page]);

  // Validation store
  const addValidationResponse = useValidationStore(
    (s) => s.addValidationResponse
  );
  const incrementDemandCheckStarted = useValidationStore(
    (s) => s.incrementDemandCheckStarted
  );

  // Track if we already incremented started
  const [hasStarted, setHasStarted] = useState(false);

  // Current question step (1-7)
  const [step, setStep] = useState<QuestionStep>(1);

  // Store responses by question ID with meaning bucket
  const [responses, setResponses] = useState<Record<string, QuestionResponse>>({});

  // Start tracking when user begins
  const handleStart = useCallback(() => {
    if (!hasStarted && !isTest) {
      incrementDemandCheckStarted(pageId);
      setHasStarted(true);
    }
  }, [hasStarted, isTest, pageId, incrementDemandCheckStarted]);

  // Handle option selection
  const handleSelectOption = useCallback(
    (question: DemandQuestion, option: DemandOption, autoAdvance: boolean = true) => {
      setResponses((prev) => ({
        ...prev,
        [question.id]: {
          questionId: question.id,
          optionId: option.id,
          meaning: option.meaning,
          displayText: option.displayText,
        },
      }));

      // Start tracking on first interaction
      if (!hasStarted) {
        handleStart();
      }

      // Auto-advance to next question
      if (autoAdvance && step < 7) {
        setTimeout(() => {
          setStep((s) => (s + 1) as QuestionStep);
        }, 200);
      }
    },
    [hasStarted, handleStart, step]
  );

  // Convert meaning buckets to legacy format for analytics
  const convertToLegacyFormat = useCallback(() => {
    // Default values
    let audienceType: AudienceType = "other";
    let hasActiveProblem = false;
    let painLevel: PainLevel = "low";
    let isActivelyLooking = false;
    let hasTriedBefore = false;
    let intentLevel: IntentLevel = "browse";
    let willingToPay = false;

    // Map responses using meaning buckets
    Object.values(responses).forEach((response) => {
      const meaning = response.meaning;

      // Audience (Q1) - special case
      if (meaning === "AUDIENCE_OPTION") {
        // For audience, we map display text to legacy enum as best as possible
        const text = response.displayText.toLowerCase();
        if (text.includes("founder") || text.includes("entrepreneur")) {
          audienceType = "founder";
        } else if (text.includes("creator") || text.includes("content")) {
          audienceType = "creator";
        } else if (text.includes("professional") || text.includes("employee")) {
          audienceType = "professional";
        } else if (text.includes("freelancer") || text.includes("consultant")) {
          audienceType = "freelancer";
        } else if (text.includes("student")) {
          audienceType = "student";
        } else if (text.includes("parent")) {
          audienceType = "parent";
        } else {
          audienceType = "other";
        }
        return;
      }

      // Use the meaning to legacy mapping
      const mapping = MEANING_TO_LEGACY_MAP[meaning];
      if (mapping) {
        switch (mapping.field) {
          case "hasActiveProblem":
            hasActiveProblem = mapping.value as boolean;
            break;
          case "painLevel":
            painLevel = mapping.value as PainLevel;
            break;
          case "isActivelyLooking":
            isActivelyLooking = mapping.value as boolean;
            break;
          case "hasTriedBefore":
            hasTriedBefore = mapping.value as boolean;
            break;
          case "intentLevel":
            intentLevel = mapping.value as IntentLevel;
            break;
          case "willingToPay":
            willingToPay = mapping.value as boolean;
            break;
        }
      }
    });

    return {
      audienceType,
      hasActiveProblem,
      painLevel,
      isActivelyLooking,
      hasTriedBefore,
      intentLevel,
      willingToPay,
    };
  }, [responses]);

  // Handle final submission
  const handleSubmit = useCallback(() => {
    // Check all questions are answered
    if (Object.keys(responses).length < 7) {
      return;
    }

    // Convert to legacy format for analytics
    const legacyData = convertToLegacyFormat();

    // Only save if not test
    if (!isTest) {
      addValidationResponse(pageId, subscriberId, legacyData);
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    // Navigate to confirmation
    navigation.replace("ValidationConfirmation", { isTest });
  }, [
    responses,
    convertToLegacyFormat,
    isTest,
    pageId,
    subscriberId,
    addValidationResponse,
    navigation,
  ]);

  // Get current question
  const currentQuestion = questions[step - 1];
  const sortedOptions = currentQuestion
    ? [...currentQuestion.options].sort((a, b) => a.order - b.order)
    : [];
  const currentResponse = currentQuestion ? responses[currentQuestion.id] : null;

  // Calculate current progress
  const progress = PROGRESS_MAP[step];

  // Check if we're on the last question (Truth/Pay)
  const isLastQuestion = step === 7;
  const canSubmit = Object.keys(responses).length === 7;

  // Render current question
  const renderQuestion = () => {
    if (!currentQuestion) return null;

    // For questions 6 (Intent) and 7 (Truth), show them together on step 6
    if (step === 6) {
      const intentQuestion = questions[5]; // Q6 - Intent
      const truthQuestion = questions[6]; // Q7 - Truth
      const intentOptions = [...intentQuestion.options].sort((a, b) => a.order - b.order);
      const truthOptions = [...truthQuestion.options].sort((a, b) => a.order - b.order);
      const intentResponse = responses[intentQuestion.id];
      const truthResponse = responses[truthQuestion.id];

      return (
        <View>
          <Text className="text-lg font-semibold text-neutral-900 mb-2">
            {intentQuestion.displayQuestion}
          </Text>
          <Text className="text-sm text-neutral-500 mb-4">
            Select your level of interest
          </Text>
          {intentOptions.map((option) => (
            <OptionButton
              key={option.id}
              label={option.displayText}
              selected={intentResponse?.optionId === option.id}
              onPress={() => handleSelectOption(intentQuestion, option, false)}
            />
          ))}

          {intentResponse && (
            <View className="mt-6">
              <Text className="text-lg font-semibold text-neutral-900 mb-4">
                {truthQuestion.displayQuestion}
              </Text>
              {truthOptions.map((option) => (
                <OptionButton
                  key={option.id}
                  label={option.displayText}
                  selected={truthResponse?.optionId === option.id}
                  onPress={() => handleSelectOption(truthQuestion, option, false)}
                />
              ))}
            </View>
          )}

          {intentResponse && truthResponse && (
            <Pressable
              onPress={handleSubmit}
              className="bg-indigo-600 py-4 rounded-xl mt-6 active:bg-indigo-700"
            >
              <Text className="text-white font-semibold text-base text-center">
                Submit
              </Text>
            </Pressable>
          )}
        </View>
      );
    }

    // Skip step 7 as it's combined with 6
    if (step === 7) {
      return null;
    }

    // Regular question rendering
    return (
      <View>
        <Text className="text-lg font-semibold text-neutral-900 mb-4">
          {currentQuestion.displayQuestion}
        </Text>
        {sortedOptions.map((option) => (
          <OptionButton
            key={option.id}
            label={option.displayText}
            selected={currentResponse?.optionId === option.id}
            onPress={() => handleSelectOption(currentQuestion, option)}
          />
        ))}
      </View>
    );
  };

  return (
    <View className="flex-1 bg-white">
      {/* Header with progress */}
      <View
        className="bg-white border-b border-neutral-100 px-5"
        style={{ paddingTop: insets.top + 12, paddingBottom: 16 }}
      >
        {/* Test Mode Badge */}
        {isTest && (
          <View className="bg-amber-100 rounded-full px-3 py-1 self-center mb-3">
            <Text className="text-amber-700 text-xs font-semibold">
              TEST MODE
            </Text>
          </View>
        )}

        <Text className="text-2xl font-bold text-neutral-900 text-center mb-1">
          {"You're halfway done"}
        </Text>
        <Text className="text-sm text-neutral-500 text-center mb-4">
          Quick question — help shape this?
        </Text>

        {/* Progress bar */}
        <View className="h-2 bg-neutral-100 rounded-full overflow-hidden">
          <View
            className="h-full bg-indigo-600 rounded-full"
            style={{ width: `${progress}%` }}
          />
        </View>
        <Text className="text-xs text-neutral-400 text-center mt-2">
          Step 2 of 2 • Takes 60 seconds
        </Text>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 24,
          paddingBottom: insets.bottom + 40,
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text className="text-sm text-neutral-500 text-center mb-6">
          Your answers decide if this gets built.
        </Text>

        {renderQuestion()}
      </ScrollView>
    </View>
  );
}
