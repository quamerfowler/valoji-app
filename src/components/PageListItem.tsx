import React from "react";
import { View, Text, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
} from "react-native-reanimated";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { Page } from "../types/models";
import useSubscribersStore from "../state/subscribersStore";

const DELETE_THRESHOLD = -80;
const SNAP_POINT = -80;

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
  const translateX = useSharedValue(0);
  const isDeleteVisible = useSharedValue(false);

  // Get real subscriber count from store (excludes test subscribers)
  const getRealSubscribersByPageId = useSubscribersStore(s => s.getRealSubscribersByPageId);
  const realSubscriberCount = getRealSubscribersByPageId(page.id).length;

  // Get display URL - show published URL if published, preview URL if draft
  const getDisplayUrl = (): string => {
    if (page.status === "published" && page.publishedUrl) {
      return page.publishedUrl.replace("https://", "");
    }
    if (page.previewUrl) {
      return page.previewUrl.replace("https://", "");
    }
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

  const triggerHaptic = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const handleDelete = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    onDelete?.();
  };

  const panGesture = Gesture.Pan()
    .activeOffsetX([-10, 10])
    .failOffsetY([-5, 5])
    .onUpdate((event) => {
      // Only allow swiping left (negative direction)
      if (event.translationX < 0) {
        translateX.value = Math.max(event.translationX, SNAP_POINT - 20);

        // Trigger haptic when crossing threshold
        if (translateX.value <= DELETE_THRESHOLD && !isDeleteVisible.value) {
          isDeleteVisible.value = true;
          runOnJS(triggerHaptic)();
        } else if (translateX.value > DELETE_THRESHOLD && isDeleteVisible.value) {
          isDeleteVisible.value = false;
        }
      } else if (isDeleteVisible.value) {
        // Allow swiping back to close
        translateX.value = Math.min(event.translationX + SNAP_POINT, 0);
      }
    })
    .onEnd(() => {
      if (translateX.value <= DELETE_THRESHOLD) {
        // Snap to show delete button
        translateX.value = withSpring(SNAP_POINT, { damping: 20, stiffness: 200 });
      } else {
        // Snap back to original position
        translateX.value = withSpring(0, { damping: 20, stiffness: 200 });
        isDeleteVisible.value = false;
      }
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const deleteButtonStyle = useAnimatedStyle(() => ({
    opacity: withTiming(translateX.value < -20 ? 1 : 0, { duration: 150 }),
  }));

  const handleTap = () => {
    if (translateX.value < -10) {
      // If swiped, close it first
      translateX.value = withSpring(0, { damping: 20, stiffness: 200 });
      isDeleteVisible.value = false;
    } else {
      onPress();
    }
  };

  return (
    <View className="mb-3 overflow-hidden rounded-2xl">
      {/* Delete button background */}
      <Animated.View
        style={[deleteButtonStyle]}
        className="absolute right-0 top-0 bottom-0 w-20 bg-red-500 rounded-r-2xl items-center justify-center"
      >
        <Pressable
          onPress={handleDelete}
          className="flex-1 w-full items-center justify-center"
        >
          <Ionicons name="trash-outline" size={24} color="#FFFFFF" />
          <Text className="text-xs font-medium text-white mt-1">Delete</Text>
        </Pressable>
      </Animated.View>

      {/* Swipeable card */}
      <GestureDetector gesture={panGesture}>
        <Animated.View style={animatedStyle}>
          <Pressable
            onPress={handleTap}
            className="bg-white rounded-2xl p-4 border border-neutral-100 active:bg-neutral-50"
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
        </Animated.View>
      </GestureDetector>
    </View>
  );
}
