import React from "react";
import { View, Text, Pressable, Modal, Dimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeIn, FadeInUp } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";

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
          className="absolute inset-0 bg-black/70"
          onPress={handleClose}
        />

        {/* Modal content - centered mid-screen */}
        <Animated.View
          entering={FadeInUp.duration(300).springify()}
          className="w-full overflow-hidden rounded-2xl"
          style={{
            maxHeight: SCREEN_HEIGHT * 0.4,
            shadowColor: "#10b981",
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0.15,
            shadowRadius: 24,
            elevation: 16,
          }}
        >
          {/* Gradient border effect */}
          <LinearGradient
            colors={["rgba(16, 185, 129, 0.3)", "rgba(16, 185, 129, 0.1)", "rgba(0,0,0,0)"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              borderRadius: 16,
            }}
          />

          {/* Inner content with dark background */}
          <View className="bg-neutral-900 m-[1px] rounded-2xl">
            {/* Close button - top right */}
            <View className="absolute top-4 right-4 z-10">
              <Pressable
                onPress={handleClose}
                className="w-8 h-8 items-center justify-center rounded-full bg-white/10 active:bg-white/20"
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={16} color="#ffffff" />
              </Pressable>
            </View>

            {/* Content */}
            <View className="px-6 pt-10 pb-6">
              {/* Headline */}
              <Text className="text-xl font-semibold text-white mb-2">
                {"You've hit the free limit"}
              </Text>

              {/* Subhead */}
              <Text className="text-base text-white/60 mb-6 leading-5">
                Upgrade to create unlimited waitlists.
              </Text>

              {/* Primary CTA */}
              <Pressable
                onPress={handleUpgrade}
                className="bg-white py-4 rounded-xl items-center active:bg-neutral-200"
                style={{
                  shadowColor: "#fff",
                  shadowOffset: { width: 0, height: 0 },
                  shadowOpacity: 0.15,
                  shadowRadius: 12,
                }}
              >
                <Text className="text-neutral-900 text-base font-semibold">
                  Upgrade to Pro
                </Text>
              </Pressable>
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}
