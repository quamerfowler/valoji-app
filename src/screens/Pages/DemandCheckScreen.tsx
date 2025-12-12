import React, { useState, useCallback } from "react";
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
} from "../../types/models";
import useValidationStore from "../../state/validationStore";

type DemandCheckScreenProps = {
  navigation: NativeStackNavigationProp<MainStackParamList, "DemandCheck">;
  route: RouteProp<MainStackParamList, "DemandCheck">;
};

type QuestionStep = 1 | 2 | 3 | 4 | 5 | 6;

// Progress percentages for front-loaded feel
const PROGRESS_MAP: Record<QuestionStep, number> = {
  1: 50, // Start at 50%
  2: 65,
  3: 75,
  4: 82,
  5: 90,
  6: 95, // Before pay question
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

export default function DemandCheckScreen({
  navigation,
  route,
}: DemandCheckScreenProps) {
  const insets = useSafeAreaInsets();
  const { pageId, subscriberId, isTest } = route.params;

  // Validation store
  const addValidationResponse = useValidationStore(
    (s) => s.addValidationResponse
  );
  const incrementDemandCheckStarted = useValidationStore(
    (s) => s.incrementDemandCheckStarted
  );

  // Track if we already incremented started
  const [hasStarted, setHasStarted] = useState(false);

  // Current question step
  const [step, setStep] = useState<QuestionStep>(1);

  // Answers
  const [audienceType, setAudienceType] = useState<AudienceType | null>(null);
  const [hasActiveProblem, setHasActiveProblem] = useState<boolean | null>(
    null
  );
  const [painLevel, setPainLevel] = useState<PainLevel | null>(null);
  const [isActivelyLooking, setIsActivelyLooking] = useState<boolean | null>(
    null
  );
  const [hasTriedBefore, setHasTriedBefore] = useState<boolean | null>(null);
  const [intentLevel, setIntentLevel] = useState<IntentLevel | null>(null);
  const [willingToPay, setWillingToPay] = useState<boolean | null>(null);

  // Start tracking when user begins
  const handleStart = useCallback(() => {
    if (!hasStarted && !isTest) {
      incrementDemandCheckStarted(pageId);
      setHasStarted(true);
    }
  }, [hasStarted, isTest, pageId, incrementDemandCheckStarted]);

  // Handle final submission
  const handleSubmit = useCallback(() => {
    if (
      audienceType === null ||
      hasActiveProblem === null ||
      painLevel === null ||
      isActivelyLooking === null ||
      hasTriedBefore === null ||
      intentLevel === null ||
      willingToPay === null
    ) {
      return;
    }

    // Only save if not test
    if (!isTest) {
      addValidationResponse(pageId, subscriberId, {
        audienceType,
        hasActiveProblem,
        painLevel,
        isActivelyLooking,
        hasTriedBefore,
        intentLevel,
        willingToPay,
      });
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    // Navigate to confirmation
    navigation.replace("ValidationConfirmation", { isTest });
  }, [
    audienceType,
    hasActiveProblem,
    painLevel,
    isActivelyLooking,
    hasTriedBefore,
    intentLevel,
    willingToPay,
    isTest,
    pageId,
    subscriberId,
    addValidationResponse,
    navigation,
  ]);

  // Advance to next question
  const nextStep = useCallback(() => {
    if (step < 6) {
      setStep((s) => (s + 1) as QuestionStep);
    }
  }, [step]);

  // Calculate current progress
  const progress = PROGRESS_MAP[step];

  // Render current question
  const renderQuestion = () => {
    switch (step) {
      case 1:
        return (
          <View>
            <Text className="text-lg font-semibold text-neutral-900 mb-4">
              Which best describes you?
            </Text>
            {(
              [
                ["founder", "Founder / Entrepreneur"],
                ["creator", "Creator / Content maker"],
                ["professional", "Professional / Employee"],
                ["freelancer", "Freelancer / Consultant"],
                ["student", "Student"],
                ["parent", "Parent"],
                ["other", "Other"],
              ] as [AudienceType, string][]
            ).map(([value, label]) => (
              <OptionButton
                key={value}
                label={label}
                selected={audienceType === value}
                onPress={() => {
                  setAudienceType(value);
                  handleStart();
                  setTimeout(nextStep, 200);
                }}
              />
            ))}
          </View>
        );

      case 2:
        return (
          <View>
            <Text className="text-lg font-semibold text-neutral-900 mb-4">
              Are you dealing with this problem right now?
            </Text>
            <OptionButton
              label="Yes, actively dealing with it"
              selected={hasActiveProblem === true}
              onPress={() => {
                setHasActiveProblem(true);
                setTimeout(nextStep, 200);
              }}
            />
            <OptionButton
              label="No, not currently"
              selected={hasActiveProblem === false}
              onPress={() => {
                setHasActiveProblem(false);
                setTimeout(nextStep, 200);
              }}
            />
          </View>
        );

      case 3:
        return (
          <View>
            <Text className="text-lg font-semibold text-neutral-900 mb-4">
              How frustrating is this problem for you?
            </Text>
            <OptionButton
              label="Very frustrating / Urgent"
              selected={painLevel === "high"}
              onPress={() => {
                setPainLevel("high");
                setTimeout(nextStep, 200);
              }}
            />
            <OptionButton
              label="Somewhat frustrating"
              selected={painLevel === "medium"}
              onPress={() => {
                setPainLevel("medium");
                setTimeout(nextStep, 200);
              }}
            />
            <OptionButton
              label="Mild annoyance"
              selected={painLevel === "low"}
              onPress={() => {
                setPainLevel("low");
                setTimeout(nextStep, 200);
              }}
            />
          </View>
        );

      case 4:
        return (
          <View>
            <Text className="text-lg font-semibold text-neutral-900 mb-4">
              Are you actively looking for a solution?
            </Text>
            <OptionButton
              label="Yes, actively searching"
              selected={isActivelyLooking === true}
              onPress={() => {
                setIsActivelyLooking(true);
                setTimeout(nextStep, 200);
              }}
            />
            <OptionButton
              label="No, just curious"
              selected={isActivelyLooking === false}
              onPress={() => {
                setIsActivelyLooking(false);
                setTimeout(nextStep, 200);
              }}
            />
          </View>
        );

      case 5:
        return (
          <View>
            <Text className="text-lg font-semibold text-neutral-900 mb-4">
              Have you tried to solve this before?
            </Text>
            <OptionButton
              label="Yes, I have tried other solutions"
              selected={hasTriedBefore === true}
              onPress={() => {
                setHasTriedBefore(true);
                setTimeout(nextStep, 200);
              }}
            />
            <OptionButton
              label="No, this would be my first attempt"
              selected={hasTriedBefore === false}
              onPress={() => {
                setHasTriedBefore(false);
                setTimeout(nextStep, 200);
              }}
            />
          </View>
        );

      case 6:
        return (
          <View>
            <Text className="text-lg font-semibold text-neutral-900 mb-2">
              What would you want next?
            </Text>
            <Text className="text-sm text-neutral-500 mb-4">
              Select your level of interest
            </Text>
            <OptionButton
              label="Early access - I want to use this first"
              selected={intentLevel === "early_access"}
              onPress={() => setIntentLevel("early_access")}
            />
            <OptionButton
              label="Notify me when it launches"
              selected={intentLevel === "notify"}
              onPress={() => setIntentLevel("notify")}
            />
            <OptionButton
              label="Just browsing"
              selected={intentLevel === "browse"}
              onPress={() => setIntentLevel("browse")}
            />

            {intentLevel !== null && (
              <View className="mt-6">
                <Text className="text-lg font-semibold text-neutral-900 mb-4">
                  If this solved your problem, would you pay for it?
                </Text>
                <OptionButton
                  label="Yes, I would pay"
                  selected={willingToPay === true}
                  onPress={() => setWillingToPay(true)}
                />
                <OptionButton
                  label="No, only if free"
                  selected={willingToPay === false}
                  onPress={() => setWillingToPay(false)}
                />
              </View>
            )}

            {intentLevel !== null && willingToPay !== null && (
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
