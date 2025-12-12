import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import { MainStackParamList } from "../../types/models";
import useSubscribersStore from "../../state/subscribersStore";
import WaitlistPageTemplate from "../../components/WaitlistPageTemplate";

type TestFlowScreenProps = {
  navigation: NativeStackNavigationProp<MainStackParamList, "TestFlow">;
  route: RouteProp<MainStackParamList, "TestFlow">;
};

export default function TestFlowScreen({
  navigation,
  route,
}: TestFlowScreenProps) {
  const insets = useSafeAreaInsets();
  const {
    pageId,
    name,
    headline,
    subheadline,
    buttonLabel,
    primaryColor,
    logoUrl,
    socialHandle,
    socialUrl,
    bottomImageUrl,
    showLogo,
    showBottomImage,
    collectName,
    collectPhone,
  } = route.params;

  const addSubscriber = useSubscribersStore((s) => s.addSubscriber);

  // Form state
  const [email, setEmail] = useState("test@example.com");
  const [userName, setUserName] = useState("");
  const [phone, setPhone] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!email.trim()) {
      setError("Please enter an email");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    // Add as test subscriber
    const result = await addSubscriber(
      pageId,
      email,
      userName || undefined,
      phone || undefined,
      true // isTest = true
    );

    setIsSubmitting(false);

    if (result.success && result.subscriberId) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      // Navigate to demand check with test flag
      navigation.replace("DemandCheck", {
        pageId,
        subscriberId: result.subscriberId,
        isTest: true,
      });
    } else {
      setError("Failed to submit. Please try again.");
    }
  };

  return (
    <View className="flex-1 bg-white">
      {/* Test Mode Header */}
      <View
        className="bg-amber-500 px-4 py-2"
        style={{ paddingTop: insets.top + 8 }}
      >
        <View className="flex-row items-center justify-between">
          <Pressable
            onPress={() => navigation.goBack()}
            className="flex-row items-center"
          >
            <Text className="text-white font-medium">Cancel</Text>
          </Pressable>
          <Text className="text-white font-bold text-sm">
            TEST MODE - Data will not count
          </Text>
          <View className="w-12" />
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Landing Page Preview (non-interactive) */}
          <View className="opacity-40 pointer-events-none">
            <WaitlistPageTemplate
              title={name}
              headline={headline}
              subheadline={subheadline}
              buttonLabel={buttonLabel}
              buttonColor={primaryColor}
              logoUrl={logoUrl}
              showLogo={showLogo}
              bottomPromoImageUrl={bottomImageUrl}
              showBottomImage={showBottomImage}
              socialHandle={socialHandle}
              socialLinkUrl={socialUrl}
              collectName={collectName}
              collectPhone={collectPhone}
              isPreview={true}
              scale="full"
            />
          </View>

          {/* Test Form Overlay */}
          <View className="absolute inset-x-0 top-0 bottom-0 items-center justify-center px-6">
            <View className="bg-white rounded-2xl p-6 shadow-xl w-full max-w-sm border border-neutral-200">
              <Text className="text-lg font-bold text-neutral-900 text-center mb-1">
                Test Signup Flow
              </Text>
              <Text className="text-sm text-neutral-500 text-center mb-6">
                Enter test data to simulate the full flow
              </Text>

              {/* Email Input */}
              <View className="mb-4">
                <Text className="text-sm font-medium text-neutral-700 mb-1.5">
                  Email
                </Text>
                <TextInput
                  className="bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-3 text-base text-neutral-900"
                  placeholder="test@example.com"
                  placeholderTextColor="#9CA3AF"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                />
              </View>

              {/* Name Input (if collecting) */}
              {collectName && (
                <View className="mb-4">
                  <Text className="text-sm font-medium text-neutral-700 mb-1.5">
                    Name
                  </Text>
                  <TextInput
                    className="bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-3 text-base text-neutral-900"
                    placeholder="Test User"
                    placeholderTextColor="#9CA3AF"
                    value={userName}
                    onChangeText={setUserName}
                    autoCapitalize="words"
                  />
                </View>
              )}

              {/* Phone Input (if collecting) */}
              {collectPhone && (
                <View className="mb-4">
                  <Text className="text-sm font-medium text-neutral-700 mb-1.5">
                    Phone
                  </Text>
                  <TextInput
                    className="bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-3 text-base text-neutral-900"
                    placeholder="555-555-5555"
                    placeholderTextColor="#9CA3AF"
                    value={phone}
                    onChangeText={setPhone}
                    keyboardType="phone-pad"
                  />
                </View>
              )}

              {/* Error Message */}
              {error && (
                <Text className="text-red-500 text-sm text-center mb-4">
                  {error}
                </Text>
              )}

              {/* Submit Button */}
              <Pressable
                onPress={handleSubmit}
                disabled={isSubmitting}
                className="py-4 rounded-xl active:opacity-90"
                style={{ backgroundColor: primaryColor || "#6366F1" }}
              >
                <Text className="text-white font-semibold text-base text-center">
                  {isSubmitting ? "Submitting..." : buttonLabel || "Join Waitlist"}
                </Text>
              </Pressable>

              <Text className="text-xs text-neutral-400 text-center mt-4">
                This will simulate the complete signup + demand check flow
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
