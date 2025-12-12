import React from "react";
import { View, Text, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { MainStackParamList } from "../../types/models";

type ValidationConfirmationScreenProps = {
  navigation: NativeStackNavigationProp<
    MainStackParamList,
    "ValidationConfirmation"
  >;
  route: RouteProp<MainStackParamList, "ValidationConfirmation">;
};

export default function ValidationConfirmationScreen({
  navigation,
  route,
}: ValidationConfirmationScreenProps) {
  const insets = useSafeAreaInsets();
  const { isTest } = route.params;

  const handleDone = () => {
    // Go back to the beginning
    navigation.popToTop();
  };

  return (
    <View
      className="flex-1 bg-white"
      style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
    >
      <View className="flex-1 items-center justify-center px-6">
        {/* Test Mode Badge */}
        {isTest && (
          <View className="bg-amber-100 rounded-full px-4 py-1.5 mb-6">
            <Text className="text-amber-700 text-sm font-semibold">
              TEST MODE - Data not recorded
            </Text>
          </View>
        )}

        {/* Checkmark Icon */}
        <View className="w-20 h-20 rounded-full bg-neutral-100 items-center justify-center mb-6">
          <Ionicons name="checkmark" size={40} color="#525252" />
        </View>

        {/* Title */}
        <Text className="text-2xl font-bold text-neutral-900 text-center mb-3">
          Decision recorded.
        </Text>

        {/* Explanation */}
        <Text className="text-base text-neutral-500 text-center leading-relaxed max-w-xs">
          We only move forward if people with this problem are willing to back
          it. There is no right answer — honesty is what helps decide.
        </Text>

        {/* Progress complete indicator */}
        <View className="mt-8 w-full max-w-xs">
          <View className="h-2 bg-neutral-100 rounded-full overflow-hidden">
            <View className="h-full bg-emerald-500 rounded-full w-full" />
          </View>
          <Text className="text-xs text-neutral-400 text-center mt-2">
            Complete
          </Text>
        </View>
      </View>

      {/* Done Button */}
      <View className="px-6 pb-4">
        <Pressable
          onPress={handleDone}
          className="bg-neutral-900 py-4 rounded-xl active:bg-neutral-800"
        >
          <Text className="text-white font-semibold text-base text-center">
            Done
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
