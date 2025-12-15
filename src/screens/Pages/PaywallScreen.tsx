import React from "react";
import { View, Text, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { MainStackParamList } from "../../types/models";

type PaywallScreenProps = {
  navigation: NativeStackNavigationProp<MainStackParamList, "Paywall">;
};

export default function PaywallScreen({ navigation }: PaywallScreenProps) {
  const insets = useSafeAreaInsets();

  const handleUpgrade = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    // TODO: Implement payment flow when RevenueCat is set up
  };

  const handleRestorePurchase = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // TODO: Implement restore purchase when RevenueCat is set up
  };

  return (
    <View className="flex-1 bg-white">
      {/* Header */}
      <View
        className="px-5 pb-4"
        style={{ paddingTop: insets.top + 12 }}
      >
        <Pressable
          onPress={() => navigation.goBack()}
          className="w-10 h-10 items-center justify-center rounded-full bg-neutral-100 active:bg-neutral-200"
        >
          <Ionicons name="close" size={22} color="#525252" />
        </Pressable>
      </View>

      {/* Content */}
      <View className="flex-1 px-6 pt-8">
        {/* Icon */}
        <View className="w-20 h-20 bg-indigo-100 rounded-2xl items-center justify-center mb-8">
          <Ionicons name="infinite" size={40} color="#4F46E5" />
        </View>

        {/* Headline */}
        <Text className="text-3xl font-bold text-neutral-900 mb-3">
          Unlimited waitlists
        </Text>

        {/* Subline */}
        <Text className="text-lg text-neutral-500 leading-7">
          Create as many waitlists as you need.
        </Text>
      </View>

      {/* Bottom actions */}
      <View
        className="px-6 pb-4"
        style={{ paddingBottom: Math.max(insets.bottom, 24) }}
      >
        {/* Primary CTA */}
        <Pressable
          onPress={handleUpgrade}
          className="bg-indigo-600 py-4 rounded-2xl items-center active:bg-indigo-700"
        >
          <Text className="text-white text-lg font-semibold">
            Upgrade for unlimited waitlists
          </Text>
        </Pressable>

        {/* Restore purchase */}
        <Pressable
          onPress={handleRestorePurchase}
          className="mt-4 py-3 items-center active:opacity-70"
        >
          <Text className="text-neutral-500 text-base">
            Restore purchase
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
