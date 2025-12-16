import React from "react";
import { View, Text, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ContextMenu from "zeego/context-menu";
import * as Haptics from "expo-haptics";
import { Page } from "../types/models";
import useSubscribersStore from "../state/subscribersStore";

interface PageListItemProps {
  page: Page;
  onPress: () => void;
  onEdit: () => void;
  onCopyLink: () => void;
  onDelete?: () => void;
}

export default function PageListItem({
  page,
  onPress,
  onEdit,
  onCopyLink,
  onDelete,
}: PageListItemProps) {
  // Get real subscriber count from store (excludes test subscribers)
  const getRealSubscribersByPageId = useSubscribersStore(s => s.getRealSubscribersByPageId);
  const realSubscriberCount = getRealSubscribersByPageId(page.id).length;

  // Get display URL - show published URL if published, preview URL if draft
  const getDisplayUrl = (): string => {
    if (page.status === "published" && page.publishedUrl) {
      // Remove https:// prefix for cleaner display
      return page.publishedUrl.replace("https://", "");
    }
    if (page.previewUrl) {
      return page.previewUrl.replace("https://", "");
    }
    // Fallback for older pages without previewUrl set
    return `valoji.com/preview/${page.id}`;
  };

  const displayUrl = getDisplayUrl();

  const getStatusBadge = () => {
    if (page.status === "published") {
      return (
        <View className="flex-row items-center bg-green-50 px-2 py-1 rounded-full">
          <View className="w-1.5 h-1.5 rounded-full bg-green-500 mr-1" />
          <Text className="text-xs font-medium text-green-700">Published</Text>
        </View>
      );
    }
    return (
      <View className="flex-row items-center bg-amber-50 px-2 py-1 rounded-full">
        <View className="w-1.5 h-1.5 rounded-full bg-amber-500 mr-1" />
        <Text className="text-xs font-medium text-amber-700">Draft</Text>
      </View>
    );
  };

  const handleDeletePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onDelete?.();
  };

  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger>
        <Pressable
          onPress={onPress}
          className="bg-white rounded-2xl p-4 mb-3 border border-neutral-100 active:bg-neutral-50"
        >
          <View className="flex-row items-start justify-between mb-3">
            <View className="flex-1 mr-3">
              <Text className="text-lg font-semibold text-neutral-900 mb-1" numberOfLines={1}>
                {page.name}
              </Text>
              <Text className="text-sm text-neutral-500" numberOfLines={1}>
                {displayUrl}
              </Text>
            </View>
            {getStatusBadge()}
          </View>

          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center">
              <Ionicons name="people-outline" size={16} color="#6B7280" />
              <Text className="text-sm text-neutral-600 ml-1.5">
                {realSubscriberCount} subscriber{realSubscriberCount !== 1 ? "s" : ""}
              </Text>
            </View>

            <View className="flex-row items-center gap-2">
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  onCopyLink();
                }}
                className="flex-row items-center bg-neutral-100 px-3 py-1.5 rounded-lg active:bg-neutral-200"
              >
                <Ionicons name="link-outline" size={14} color="#525252" />
                <Text className="text-xs font-medium text-neutral-700 ml-1">Copy Link</Text>
              </Pressable>

              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  onEdit();
                }}
                className="flex-row items-center bg-neutral-100 px-3 py-1.5 rounded-lg active:bg-neutral-200"
              >
                <Ionicons name="pencil-outline" size={14} color="#525252" />
                <Text className="text-xs font-medium text-neutral-700 ml-1">Edit</Text>
              </Pressable>
            </View>
          </View>
        </Pressable>
      </ContextMenu.Trigger>

      <ContextMenu.Content>
        <ContextMenu.Item key="delete" onSelect={handleDeletePress} destructive>
          <ContextMenu.ItemTitle>Delete waitlist</ContextMenu.ItemTitle>
          <ContextMenu.ItemIcon ios={{ name: "trash" }} />
        </ContextMenu.Item>
      </ContextMenu.Content>
    </ContextMenu.Root>
  );
}
