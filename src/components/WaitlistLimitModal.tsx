import React from "react";
import { View, Text, Pressable, Modal, Dimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, {
  FadeIn,
  ZoomIn,
} from "react-native-reanimated";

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
      animationType="none"
      onRequestClose={handleClose}
    >
      <View className="flex-1" style={{ paddingTop: "30%" }}>
        {/* Dark overlay backdrop */}
        <Animated.View
          entering={FadeIn.duration(200)}
          className="absolute inset-0"
        >
          <Pressable
            className="flex-1"
            onPress={handleClose}
            style={{ backgroundColor: "rgba(0,0,0,0.85)" }}
          />
        </Animated.View>

        {/* Modal content - positioned 30-40% from top */}
        <View className="items-center px-6">
          <Animated.View
            entering={ZoomIn.duration(250).springify().damping(15)}
            style={{
              width: SCREEN_WIDTH - 48,
              maxWidth: 360,
              backgroundColor: "#0F0F0F",
              borderRadius: 20,
              borderWidth: 1,
              borderColor: "rgba(255,255,255,0.08)",
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 16 },
              shadowOpacity: 0.6,
              shadowRadius: 32,
              elevation: 24,
            }}
          >
            {/* Close button - small X in top-right */}
            <Pressable
              onPress={handleClose}
              className="absolute top-4 right-4 z-10 w-7 h-7 items-center justify-center rounded-full active:opacity-60"
              style={{ backgroundColor: "rgba(255,255,255,0.08)" }}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Ionicons name="close" size={14} color="rgba(255,255,255,0.5)" />
            </Pressable>

            {/* Content */}
            <View className="px-7 pt-10 pb-7">
              {/* Headline - neutral, system-level */}
              <Text
                className="text-[22px] font-semibold text-white tracking-tight"
                style={{ letterSpacing: -0.3 }}
              >
                {"You've hit the free limit"}
              </Text>

              {/* Supporting text - single sentence, outcome-driven */}
              <Text
                className="text-[15px] text-white/50 mt-3 mb-7 leading-[22px]"
                style={{ letterSpacing: -0.1 }}
              >
                Upgrade to validate more ideas and keep testing without interruption.
              </Text>

              {/* Primary CTA - matches paywall Continue button style */}
              <Pressable
                onPress={handleUpgrade}
                className="py-[15px] rounded-xl items-center active:opacity-90"
                style={{
                  backgroundColor: "#FFFFFF",
                  shadowColor: "#fff",
                  shadowOffset: { width: 0, height: 0 },
                  shadowOpacity: 0.15,
                  shadowRadius: 16,
                }}
              >
                <Text
                  className="text-[16px] font-semibold"
                  style={{ color: "#0A0A0A", letterSpacing: -0.2 }}
                >
                  Upgrade to Pro
                </Text>
              </Pressable>
            </View>
          </Animated.View>
        </View>
      </View>
    </Modal>
  );
}
