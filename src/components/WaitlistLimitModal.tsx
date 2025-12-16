import React from "react";
import { View, Text, Pressable, Modal, Dimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeIn, FadeInUp } from "react-native-reanimated";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");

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

  const handleContinueFree = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <View className="flex-1 justify-center items-center px-6">
        {/* Backdrop */}
        <Pressable
          className="absolute inset-0 bg-black/60"
          onPress={handleClose}
        />

        {/* Modal content - centered mid-screen */}
        <Animated.View
          entering={FadeInUp.duration(300).springify()}
          className="w-full bg-neutral-900 rounded-2xl overflow-hidden"
          style={{
            maxHeight: SCREEN_HEIGHT * 0.4,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.4,
            shadowRadius: 24,
            elevation: 16,
          }}
        >
          {/* Close button - top right */}
          <View className="absolute top-4 right-4 z-10">
            <Pressable
              onPress={handleClose}
              className="w-8 h-8 items-center justify-center rounded-full bg-neutral-800 active:bg-neutral-700"
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="close" size={16} color="#a3a3a3" />
            </Pressable>
          </View>

          {/* Content */}
          <View className="px-6 pt-10 pb-6">
            {/* Headline */}
            <Text className="text-xl font-semibold text-white mb-2">
              You are outgrowing the free plan
            </Text>

            {/* Subhead */}
            <Text className="text-base text-emerald-400 mb-3">
              That happens when you start validating real ideas.
            </Text>

            {/* Body */}
            <Text className="text-sm text-neutral-400 mb-6 leading-5">
              Upgrade to Valoji Pro to remove limits and keep testing without
              guessing.
            </Text>

            {/* Primary CTA */}
            <Pressable
              onPress={handleUpgrade}
              className="bg-white py-4 rounded-xl items-center active:bg-neutral-200 mb-3"
            >
              <Text className="text-neutral-900 text-base font-semibold">
                Unlock Unlimited Validation
              </Text>
            </Pressable>

            {/* Secondary CTA */}
            <Pressable
              onPress={handleContinueFree}
              className="py-3 items-center active:opacity-70"
            >
              <Text className="text-neutral-500 text-sm">
                Continue with free plan
              </Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}
