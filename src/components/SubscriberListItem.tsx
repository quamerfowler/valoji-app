import React, { useMemo } from "react";
import { View, Text, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Subscriber, ValidationResponse } from "../types/models";
import { format } from "date-fns";
import useValidationStore from "../state/validationStore";

interface SubscriberListItemProps {
  subscriber: Subscriber;
  onPress?: () => void;
}

// Qualification level based on answers
type QualificationLevel = "strong" | "mixed" | "weak" | "unknown";

// Determine qualification level based on validation response
const getQualificationLevel = (response: ValidationResponse | undefined): QualificationLevel => {
  if (!response || !response.completedAt) return "unknown";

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

// Get dot color based on qualification level
const getQualificationColor = (level: QualificationLevel): string => {
  switch (level) {
    case "strong":
      return "bg-emerald-500";
    case "mixed":
      return "bg-amber-500";
    case "weak":
      return "bg-red-500";
    case "unknown":
      return "bg-neutral-300";
  }
};

export default function SubscriberListItem({ subscriber, onPress }: SubscriberListItemProps) {
  const formattedDate = format(new Date(subscriber.createdAt), "MMM d, yyyy");

  // Get validation response for this subscriber
  const validationResponses = useValidationStore(s => s.validationResponses);
  const response = useMemo(() =>
    validationResponses.find(r => r.subscriberId === subscriber.id),
    [validationResponses, subscriber.id]
  );

  // Determine qualification level
  const qualificationLevel = getQualificationLevel(response);
  const dotColor = getQualificationColor(qualificationLevel);

  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center justify-between py-3.5 border-b border-neutral-100 active:bg-neutral-50"
    >
      <View className="flex-row items-center flex-1 mr-3">
        {/* Qualification indicator dot */}
        <View className={`w-2.5 h-2.5 rounded-full ${dotColor} mr-3`} />
        <View className="flex-1">
          <View className="flex-row items-center">
            <Text className="text-base text-neutral-900 flex-1" numberOfLines={1}>
              {subscriber.email}
            </Text>
            {subscriber.isTest && (
              <View className="bg-amber-100 px-1.5 py-0.5 rounded ml-2">
                <Text className="text-[10px] font-semibold text-amber-700">TEST</Text>
              </View>
            )}
          </View>
        </View>
      </View>
      <View className="flex-row items-center">
        <Text className="text-sm text-neutral-400 mr-2">
          {formattedDate}
        </Text>
        <Ionicons name="chevron-forward" size={16} color="#9CA3AF" />
      </View>
    </Pressable>
  );
}
