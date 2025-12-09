import React from "react";
import { View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import PrimaryButton from "./PrimaryButton";

interface EmptyStateProps {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export default function EmptyState({
  icon = "albums-outline",
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <View className="flex-1 items-center justify-center px-8 py-16">
      <View className="w-20 h-20 rounded-full bg-indigo-50 items-center justify-center mb-6">
        <Ionicons name={icon} size={36} color="#6366F1" />
      </View>
      <Text className="text-xl font-semibold text-neutral-900 text-center mb-2">
        {title}
      </Text>
      <Text className="text-base text-neutral-500 text-center mb-6">
        {description}
      </Text>
      {actionLabel && onAction && (
        <PrimaryButton
          title={actionLabel}
          onPress={onAction}
          size="md"
        />
      )}
    </View>
  );
}
