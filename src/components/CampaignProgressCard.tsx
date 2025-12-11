/**
 * CampaignProgressCard - Shows campaign sending progress
 */

import React, { useEffect, useState } from "react";
import { View, Text, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  Easing,
} from "react-native-reanimated";
import { Campaign, CampaignStatus } from "../types/models";
import { format } from "date-fns";

interface CampaignProgressCardProps {
  campaign: Campaign;
  onCancel?: () => void;
  compact?: boolean;
}

/**
 * Get status display info
 */
function getStatusInfo(status: CampaignStatus): {
  label: string;
  color: string;
  bgColor: string;
  icon: keyof typeof Ionicons.glyphMap;
} {
  switch (status) {
    case "queued":
      return {
        label: "Queued",
        color: "#F59E0B",
        bgColor: "#FEF3C7",
        icon: "time-outline",
      };
    case "sending":
      return {
        label: "Sending",
        color: "#3B82F6",
        bgColor: "#DBEAFE",
        icon: "paper-plane-outline",
      };
    case "completed":
      return {
        label: "Completed",
        color: "#22C55E",
        bgColor: "#DCFCE7",
        icon: "checkmark-circle-outline",
      };
    case "failed":
      return {
        label: "Failed",
        color: "#EF4444",
        bgColor: "#FEE2E2",
        icon: "alert-circle-outline",
      };
    case "canceled":
      return {
        label: "Canceled",
        color: "#6B7280",
        bgColor: "#F3F4F6",
        icon: "close-circle-outline",
      };
    default:
      return {
        label: "Unknown",
        color: "#6B7280",
        bgColor: "#F3F4F6",
        icon: "help-circle-outline",
      };
  }
}

export default function CampaignProgressCard({
  campaign,
  onCancel,
  compact = false,
}: CampaignProgressCardProps) {
  const statusInfo = getStatusInfo(campaign.status);

  // Progress calculation
  const progress =
    campaign.totalRecipients > 0
      ? (campaign.sentCount + campaign.failedCount) / campaign.totalRecipients
      : 0;
  const progressPercent = Math.round(progress * 100);

  // Animated progress bar
  const progressWidth = useSharedValue(0);
  const pulseOpacity = useSharedValue(1);

  useEffect(() => {
    progressWidth.value = withTiming(progress * 100, {
      duration: 500,
      easing: Easing.out(Easing.ease),
    });

    // Pulse animation for "sending" status
    if (campaign.status === "sending" || campaign.status === "queued") {
      pulseOpacity.value = withRepeat(
        withTiming(0.5, { duration: 1000 }),
        -1,
        true
      );
    } else {
      pulseOpacity.value = 1;
    }
  }, [progress, campaign.status]);

  const progressBarStyle = useAnimatedStyle(() => ({
    width: `${progressWidth.value}%`,
  }));

  const pulseStyle = useAnimatedStyle(() => ({
    opacity: pulseOpacity.value,
  }));

  const isActive = campaign.status === "queued" || campaign.status === "sending";

  if (compact) {
    // Compact view for inline display
    return (
      <View className="bg-white rounded-xl p-4 border border-neutral-100">
        <View className="flex-row items-center justify-between mb-3">
          <View className="flex-row items-center">
            <View
              className="w-8 h-8 rounded-full items-center justify-center mr-2.5"
              style={{ backgroundColor: statusInfo.bgColor }}
            >
              <Ionicons name={statusInfo.icon} size={16} color={statusInfo.color} />
            </View>
            <View>
              <Text className="text-sm font-semibold text-neutral-900">
                {statusInfo.label}
              </Text>
              <Text className="text-xs text-neutral-500">
                {campaign.sentCount} / {campaign.totalRecipients} sent
              </Text>
            </View>
          </View>
          {isActive && onCancel && (
            <Pressable
              onPress={onCancel}
              className="px-3 py-1.5 rounded-lg active:bg-neutral-100"
            >
              <Text className="text-sm text-neutral-500">Cancel</Text>
            </Pressable>
          )}
        </View>

        {/* Progress bar */}
        <View className="h-2 bg-neutral-100 rounded-full overflow-hidden">
          <Animated.View
            className="h-full rounded-full"
            style={[
              { backgroundColor: statusInfo.color },
              progressBarStyle,
              isActive ? pulseStyle : {},
            ]}
          />
        </View>
      </View>
    );
  }

  // Full card view
  return (
    <View className="bg-white rounded-xl p-5 border border-neutral-100">
      {/* Header */}
      <View className="flex-row items-start justify-between mb-4">
        <View className="flex-1 mr-3">
          <Text className="text-base font-semibold text-neutral-900 mb-1" numberOfLines={1}>
            {campaign.subject}
          </Text>
          <Text className="text-sm text-neutral-500">
            {format(campaign.createdAt, "MMM d, yyyy h:mm a")}
          </Text>
        </View>
        <View
          className="flex-row items-center px-2.5 py-1 rounded-full"
          style={{ backgroundColor: statusInfo.bgColor }}
        >
          <Ionicons name={statusInfo.icon} size={14} color={statusInfo.color} />
          <Text
            className="text-xs font-medium ml-1"
            style={{ color: statusInfo.color }}
          >
            {statusInfo.label}
          </Text>
        </View>
      </View>

      {/* Progress section */}
      <View className="mb-4">
        <View className="flex-row items-center justify-between mb-2">
          <Text className="text-sm text-neutral-600">
            {campaign.sentCount} of {campaign.totalRecipients} emails sent
          </Text>
          <Text className="text-sm font-medium text-neutral-700">
            {progressPercent}%
          </Text>
        </View>

        {/* Progress bar */}
        <View className="h-3 bg-neutral-100 rounded-full overflow-hidden">
          <Animated.View
            className="h-full rounded-full"
            style={[
              { backgroundColor: statusInfo.color },
              progressBarStyle,
              isActive ? pulseStyle : {},
            ]}
          />
        </View>
      </View>

      {/* Stats row */}
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center">
          {/* Sent count */}
          <View className="flex-row items-center mr-4">
            <Ionicons name="checkmark-circle" size={16} color="#22C55E" />
            <Text className="text-sm text-neutral-600 ml-1">
              {campaign.sentCount} sent
            </Text>
          </View>
          {/* Failed count */}
          {campaign.failedCount > 0 && (
            <View className="flex-row items-center">
              <Ionicons name="close-circle" size={16} color="#EF4444" />
              <Text className="text-sm text-neutral-600 ml-1">
                {campaign.failedCount} failed
              </Text>
            </View>
          )}
        </View>

        {/* Cancel button for active campaigns */}
        {isActive && onCancel && (
          <Pressable
            onPress={onCancel}
            className="px-4 py-2 rounded-lg bg-neutral-100 active:bg-neutral-200"
          >
            <Text className="text-sm font-medium text-neutral-600">Cancel</Text>
          </Pressable>
        )}
      </View>

      {/* Error message if failed */}
      {campaign.status === "failed" && campaign.lastError && (
        <View className="mt-3 p-3 bg-red-50 rounded-lg">
          <Text className="text-sm text-red-600">{campaign.lastError}</Text>
        </View>
      )}

      {/* Completion time */}
      {campaign.completedAt && (
        <View className="mt-3 pt-3 border-t border-neutral-100">
          <Text className="text-xs text-neutral-400">
            Completed {format(campaign.completedAt, "MMM d, yyyy h:mm a")}
          </Text>
        </View>
      )}
    </View>
  );
}
