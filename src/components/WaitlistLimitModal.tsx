import React from "react";
import { View, Text, Pressable, Modal } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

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
      animationType="slide"
      onRequestClose={handleClose}
    >
      <View className="flex-1 justify-end">
        {/* Backdrop */}
        <Pressable
          className="absolute inset-0 bg-black/40"
          onPress={handleClose}
        />

        {/* Modal content */}
        <View className="bg-white rounded-t-3xl px-6 pt-5 pb-10">
          {/* Close button */}
          <View className="flex-row justify-end mb-4">
            <Pressable
              onPress={handleClose}
              className="w-8 h-8 items-center justify-center rounded-full bg-neutral-100 active:bg-neutral-200"
            >
              <Ionicons name="close" size={18} color="#525252" />
            </Pressable>
          </View>

          {/* Title */}
          <Text className="text-xl font-bold text-neutral-900 mb-6">
            {"You've outgrown your free limit"}
          </Text>

          {/* Primary CTA */}
          <Pressable
            onPress={handleUpgrade}
            className="bg-indigo-600 py-4 rounded-2xl items-center active:bg-indigo-700"
          >
            <Text className="text-white text-base font-semibold">
              Upgrade for unlimited waitlists
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
