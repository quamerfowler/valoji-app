import React from "react";
import { View, Text, Pressable, Modal, Dimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, {
  FadeIn,
  ZoomIn,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

interface DeleteConfirmationModalProps {
  visible: boolean;
  title: string;
  message: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function DeleteConfirmationModal({
  visible,
  title,
  message,
  onCancel,
  onConfirm,
}: DeleteConfirmationModalProps) {
  const handleCancel = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onCancel();
  };

  const handleConfirm = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    onConfirm();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={handleCancel}
    >
      {/* True center alignment */}
      <View className="flex-1 justify-center items-center">
        {/* Dark overlay backdrop */}
        <Animated.View
          entering={FadeIn.duration(200)}
          className="absolute inset-0"
        >
          <Pressable
            className="flex-1"
            onPress={handleCancel}
            style={{ backgroundColor: "rgba(0,0,0,0.85)" }}
          />
        </Animated.View>

        {/* Modal content - vertically centered */}
        <Animated.View
          entering={ZoomIn.duration(250).springify().damping(15)}
          style={{
            width: SCREEN_WIDTH - 48,
            maxWidth: 360,
            borderRadius: 20,
            overflow: "hidden",
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 16 },
            shadowOpacity: 0.6,
            shadowRadius: 32,
            elevation: 24,
          }}
        >
          {/* Soft gradient background */}
          <LinearGradient
            colors={["#1a1a1a", "#0f0f0f", "#0a0a0a"]}
            locations={[0, 0.5, 1]}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
            }}
          />

          {/* Subtle border overlay */}
          <View
            className="absolute inset-0"
            style={{
              borderRadius: 20,
              borderWidth: 1,
              borderColor: "rgba(255,255,255,0.08)",
            }}
          />

          {/* Close button - small X in top-right */}
          <Pressable
            onPress={handleCancel}
            className="absolute top-4 right-4 z-10 w-7 h-7 items-center justify-center rounded-full active:opacity-60"
            style={{ backgroundColor: "rgba(255,255,255,0.08)" }}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Ionicons name="close" size={14} color="rgba(255,255,255,0.5)" />
          </Pressable>

          {/* Content */}
          <View className="px-7 pt-10 pb-7">
            {/* Title */}
            <Text
              className="text-[22px] font-semibold text-white tracking-tight"
              style={{ letterSpacing: -0.3 }}
            >
              {title}
            </Text>

            {/* Message */}
            <Text
              className="text-[15px] text-white/50 mt-3 mb-7 leading-[22px]"
              style={{ letterSpacing: -0.1 }}
            >
              {message}
            </Text>

            {/* Buttons */}
            <View className="gap-3">
              {/* Delete button - destructive */}
              <Pressable
                onPress={handleConfirm}
                className="py-4 rounded-xl items-center active:opacity-80"
                style={{
                  backgroundColor: "#DC2626",
                  shadowColor: "#DC2626",
                  shadowOffset: { width: 0, height: 0 },
                  shadowOpacity: 0.3,
                  shadowRadius: 12,
                }}
              >
                <Text
                  className="text-lg font-semibold text-white"
                  style={{ letterSpacing: -0.2 }}
                >
                  Delete
                </Text>
              </Pressable>

              {/* Cancel button - neutral */}
              <Pressable
                onPress={handleCancel}
                className="py-4 rounded-xl items-center active:opacity-80"
                style={{
                  backgroundColor: "rgba(255,255,255,0.1)",
                }}
              >
                <Text
                  className="text-lg font-semibold text-white/70"
                  style={{ letterSpacing: -0.2 }}
                >
                  Cancel
                </Text>
              </Pressable>
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}
