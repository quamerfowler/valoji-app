import React, { useMemo } from "react";
import { View, Text, ScrollView, Pressable, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { format } from "date-fns";
import { MainStackParamList, ValidationResponse } from "../../types/models";
import useSubscribersStore from "../../state/subscribersStore";
import useValidationStore from "../../state/validationStore";

type SubscriberProfileScreenProps = {
  navigation: NativeStackNavigationProp<MainStackParamList, "SubscriberProfile">;
  route: RouteProp<MainStackParamList, "SubscriberProfile">;
};

// Qualification level based on answers
type QualificationLevel = "strong" | "mixed" | "weak";

// Determine qualification color based on validation response
const getQualificationLevel = (response: ValidationResponse | undefined): QualificationLevel => {
  if (!response) return "weak";

  let score = 0;

  // Active problem (+1)
  if (response.hasActiveProblem) score += 1;

  // High pain (+1)
  if (response.painLevel === "high") score += 1;

  // Actively looking (+1)
  if (response.isActivelyLooking) score += 1;

  // Tried before (+0.5)
  if (response.hasTriedBefore) score += 0.5;

  // Early access intent (+0.5)
  if (response.intentLevel === "early_access") score += 0.5;

  // Willing to pay (+2) - most important signal
  if (response.willingToPay) score += 2;

  // Score ranges:
  // 0-2: weak (red)
  // 2.5-4: mixed (yellow)
  // 4.5+: strong (green)
  if (score >= 4.5) return "strong";
  if (score >= 2.5) return "mixed";
  return "weak";
};

// Get color classes based on qualification level
const getQualificationColors = (level: QualificationLevel) => {
  switch (level) {
    case "strong":
      return {
        bg: "bg-emerald-50",
        border: "border-emerald-200",
        text: "text-emerald-700",
        dot: "bg-emerald-500",
      };
    case "mixed":
      return {
        bg: "bg-amber-50",
        border: "border-amber-200",
        text: "text-amber-700",
        dot: "bg-amber-500",
      };
    case "weak":
      return {
        bg: "bg-red-50",
        border: "border-red-200",
        text: "text-red-700",
        dot: "bg-red-500",
      };
  }
};

// Signal Row Component
interface SignalRowProps {
  label: string;
  value: string;
  isPositive?: boolean;
  isLast?: boolean;
}

const SignalRow = ({ label, value, isPositive, isLast }: SignalRowProps) => (
  <View className={`flex-row items-center justify-between py-3 ${!isLast ? "border-b border-neutral-100" : ""}`}>
    <Text className="text-sm text-neutral-600">{label}</Text>
    <View className="flex-row items-center">
      {isPositive !== undefined && (
        <View className={`w-2 h-2 rounded-full mr-2 ${isPositive ? "bg-emerald-500" : "bg-neutral-300"}`} />
      )}
      <Text className={`text-sm font-medium ${isPositive ? "text-neutral-900" : "text-neutral-500"}`}>
        {value}
      </Text>
    </View>
  </View>
);

export default function SubscriberProfileScreen({
  navigation,
  route,
}: SubscriberProfileScreenProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isLargeScreen = width >= 768;
  const maxContentWidth = 600;
  const { pageId, subscriberId } = route.params;

  // Get subscriber
  const subscribers = useSubscribersStore(s => s.subscribers);
  const subscriber = useMemo(() =>
    subscribers.find(s => s.id === subscriberId),
    [subscribers, subscriberId]
  );

  // Get validation response for this subscriber
  const validationResponses = useValidationStore(s => s.validationResponses);
  const response = useMemo(() =>
    validationResponses.find(r => r.subscriberId === subscriberId),
    [validationResponses, subscriberId]
  );

  // Determine qualification level
  const qualificationLevel = getQualificationLevel(response);
  const colors = getQualificationColors(qualificationLevel);

  if (!subscriber) {
    return (
      <View className="flex-1 bg-white items-center justify-center">
        <Text className="text-neutral-500">Subscriber not found</Text>
      </View>
    );
  }

  const formattedDate = format(new Date(subscriber.createdAt), "MMM d, yyyy 'at' h:mm a");

  // Derive signals from response
  const hasActiveProblem = response?.hasActiveProblem ?? false;
  const painLevel = response?.painLevel ?? "low";
  const isActivelyLooking = response?.isActivelyLooking ?? false;
  const hasTriedBefore = response?.hasTriedBefore ?? false;
  const intentLevel = response?.intentLevel ?? "browse";
  const willingToPay = response?.willingToPay ?? false;
  const audienceType = response?.audienceType ?? "other";

  // Format pain level for display
  const painDisplay = painLevel === "high" ? "High" : painLevel === "medium" ? "Medium" : "Low";

  // Format intent for display
  const intentDisplay = intentLevel === "early_access" ? "Early access" : intentLevel === "notify" ? "Notify me" : "Just browsing";

  // Format willing to pay
  const payDisplay = willingToPay ? "Yes" : "No";

  // Format audience type
  const audienceDisplay = audienceType.charAt(0).toUpperCase() + audienceType.slice(1).replace("_", " ");

  return (
    <View className="flex-1 bg-neutral-50">
      {/* Header */}
      <View
        className="bg-white border-b border-neutral-100 px-4 pb-4"
        style={{ paddingTop: insets.top + 12 }}
      >
        <View className={`flex-row items-center ${isLargeScreen ? "max-w-[600px] mx-auto w-full" : ""}`}>
          <Pressable
            onPress={() => navigation.goBack()}
            className="flex-row items-center"
          >
            <Ionicons name="chevron-back" size={24} color="#525252" />
            <Text className="text-neutral-600 text-base ml-1">Back</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={isLargeScreen ? { alignItems: "center" } : undefined}
        showsVerticalScrollIndicator={false}
      >
        <View style={isLargeScreen ? { width: "100%", maxWidth: maxContentWidth, paddingHorizontal: 20, paddingVertical: 24 } : { paddingHorizontal: 20, paddingVertical: 24 }}>
        {/* Subscriber Info Card */}
        <View className="bg-white rounded-xl p-5 mb-4">
          <View className="flex-row items-start justify-between mb-4">
            <View className="flex-1 mr-3">
              <Text className="text-lg font-semibold text-neutral-900" numberOfLines={1}>
                {subscriber.email}
              </Text>
              <Text className="text-sm text-neutral-500 mt-1">
                {formattedDate}
              </Text>
            </View>

            {/* Qualification Badge */}
            <View className={`flex-row items-center px-3 py-1.5 rounded-full ${colors.bg} border ${colors.border}`}>
              <View className={`w-2 h-2 rounded-full ${colors.dot} mr-1.5`} />
              <Text className={`text-xs font-semibold ${colors.text}`}>
                {qualificationLevel === "strong" ? "Strong" : qualificationLevel === "mixed" ? "Mixed" : "Weak"}
              </Text>
            </View>
          </View>

          {/* Test/Real Badge */}
          {subscriber.isTest ? (
            <View className="flex-row items-center bg-amber-50 px-3 py-2 rounded-lg">
              <Ionicons name="flask-outline" size={16} color="#D97706" />
              <Text className="text-sm font-medium text-amber-700 ml-2">Test Submission</Text>
            </View>
          ) : (
            <View className="flex-row items-center bg-emerald-50 px-3 py-2 rounded-lg">
              <Ionicons name="checkmark-circle-outline" size={16} color="#059669" />
              <Text className="text-sm font-medium text-emerald-700 ml-2">Real Submission</Text>
            </View>
          )}
        </View>

        {/* Additional Info */}
        {(subscriber.name || subscriber.phone) && (
          <View className="bg-white rounded-xl p-4 mb-4">
            <Text className="text-xs font-semibold text-neutral-400 uppercase tracking-wide mb-3">
              Contact Info
            </Text>
            {subscriber.name && (
              <View className="flex-row items-center justify-between py-2 border-b border-neutral-100">
                <Text className="text-sm text-neutral-600">Name</Text>
                <Text className="text-sm font-medium text-neutral-900">{subscriber.name}</Text>
              </View>
            )}
            {subscriber.phone && (
              <View className="flex-row items-center justify-between py-2">
                <Text className="text-sm text-neutral-600">Phone</Text>
                <Text className="text-sm font-medium text-neutral-900">{subscriber.phone}</Text>
              </View>
            )}
          </View>
        )}

        {/* Demand Check Responses */}
        {response ? (
          <View className="bg-white rounded-xl p-4 mb-4">
            <Text className="text-xs font-semibold text-neutral-400 uppercase tracking-wide mb-3">
              Demand Check Answers
            </Text>

            <SignalRow
              label="Audience Type"
              value={audienceDisplay}
            />
            <SignalRow
              label="Active problem"
              value={hasActiveProblem ? "Yes" : "No"}
              isPositive={hasActiveProblem}
            />
            <SignalRow
              label="Pain level"
              value={painDisplay}
              isPositive={painLevel === "high"}
            />
            <SignalRow
              label="Actively looking"
              value={isActivelyLooking ? "Yes" : "No"}
              isPositive={isActivelyLooking}
            />
            <SignalRow
              label="Tried to solve before"
              value={hasTriedBefore ? "Yes" : "No"}
              isPositive={hasTriedBefore}
            />
            <SignalRow
              label="Intent"
              value={intentDisplay}
              isPositive={intentLevel === "early_access"}
            />
            <SignalRow
              label="Willing to pay"
              value={payDisplay}
              isPositive={willingToPay}
              isLast
            />
          </View>
        ) : (
          <View className="bg-white rounded-xl p-4 mb-4">
            <Text className="text-xs font-semibold text-neutral-400 uppercase tracking-wide mb-3">
              Demand Check Answers
            </Text>
            <View className="items-center py-6">
              <Ionicons name="clipboard-outline" size={32} color="#D1D5DB" />
              <Text className="text-sm text-neutral-500 mt-2 text-center">
                No demand check responses yet
              </Text>
            </View>
          </View>
        )}

        {/* Derived Signals Summary */}
        <View className="bg-white rounded-xl p-4">
          <Text className="text-xs font-semibold text-neutral-400 uppercase tracking-wide mb-3">
            Qualification Summary
          </Text>

          <View className={`p-4 rounded-xl ${colors.bg}`}>
            <View className="flex-row items-center mb-2">
              <View className={`w-3 h-3 rounded-full ${colors.dot} mr-2`} />
              <Text className={`text-base font-semibold ${colors.text}`}>
                {qualificationLevel === "strong" ? "Strong Buyer Signal" :
                 qualificationLevel === "mixed" ? "Mixed Signal" :
                 "Weak Signal"}
              </Text>
            </View>
            <Text className={`text-sm ${colors.text} opacity-80`}>
              {qualificationLevel === "strong"
                ? "This subscriber shows strong intent and willingness to pay. High priority lead."
                : qualificationLevel === "mixed"
                ? "This subscriber shows some interest but signals are unclear. Medium priority."
                : "This subscriber shows weak buying signals. May need more nurturing."}
            </Text>
          </View>
        </View>

        <View style={{ height: insets.bottom + 20 }} />
        </View>
      </ScrollView>
    </View>
  );
}
