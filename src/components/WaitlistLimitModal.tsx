import React from "react";
import { View, Text, Pressable, Modal, Dimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";
import Animated, { FadeInUp } from "react-native-reanimated";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

interface WaitlistLimitModalProps {
  visible: boolean;
  onClose: () => void;
  onUpgrade: () => void;
}

export default function WaitlistLimitModal({
  visible,
  onClose,
  onUpgrade,
}: WaitlistLimitModalProps) {
  const handleClose = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onClose();
  };

  const handleUpgrade = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onUpgrade();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <View className="flex-1 justify-center items-center">
        {/* Backdrop with blur effect */}
        <Pressable
          className="absolute inset-0"
          onPress={handleClose}
        >
          <BlurView
            intensity={20}
            tint="dark"
            style={{
              flex: 1,
              backgroundColor: "rgba(0,0,0,0.75)",
            }}
          />
        </Pressable>

        {/* Modal content - compact, centered mid-screen */}
        <Animated.View
          entering={FadeInUp.duration(300).springify()}
          className="bg-neutral-900 rounded-2xl overflow-hidden border border-white/10"
          style={{
            width: SCREEN_WIDTH - 48,
            maxWidth: 340,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.5,
            shadowRadius: 24,
            elevation: 20,
          }}
        >
          {/* Close button - top right */}
          <View className="absolute top-3 right-3 z-10">
            <Pressable
              onPress={handleClose}
              className="w-8 h-8 items-center justify-center rounded-full bg-white/10 active:bg-white/20"
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="close" size={16} color="#ffffff" />
            </Pressable>
          </View>

          {/* Content */}
          <View className="px-6 pt-8 pb-6">
            {/* Headline */}
            <Text className="text-xl font-semibold text-white mb-3">
              {"You've hit the free limit"}
            </Text>

            {/* Body */}
            <Text className="text-base text-white/60 mb-6 leading-6">
              Upgrade to validate more ideas and keep testing without interruption.
            </Text>

            {/* Primary CTA */}
            <Pressable
              onPress={handleUpgrade}
              className="bg-white py-4 rounded-xl items-center active:bg-neutral-200"
              style={{
                shadowColor: "#fff",
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.1,
                shadowRadius: 12,
              }}
            >
              <Text className="text-neutral-900 text-base font-semibold">
                Upgrade to Pro
              </Text>
            </Pressable>

            {/* Micro-copy */}
            <Text className="text-white/30 text-xs text-center mt-4">
              Stop guessing. Start validating.
            </Text>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}
