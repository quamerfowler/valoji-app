import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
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
    showExplainerVideo,
    explainerVideoId,
    enableDemandCheck = true, // Default to true for backward compatibility
  } = route.params;

  const addSubscriber = useSubscribersStore((s) => s.addSubscriber);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Handle form submission - same behavior as real flow, but flagged as test
  const handleSubmit = useCallback(
    async (data: { email: string; name?: string; phone?: string }) => {
      if (!data.email.trim()) {
        setError("Please enter an email");
        return;
      }

      setIsSubmitting(true);
      setError(null);

      // Add as test subscriber (isTest = true)
      const result = await addSubscriber(
        pageId,
        data.email,
        data.name,
        data.phone,
        true // isTest = true
      );

      setIsSubmitting(false);

      if (result.success && result.subscriberId) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

        if (enableDemandCheck) {
          // Navigate to demand check with test flag - same as real flow
          navigation.replace("DemandCheck", {
            pageId,
            subscriberId: result.subscriberId,
            isTest: true,
          });
        } else {
          // Skip demand check, go directly to confirmation
          navigation.replace("ValidationConfirmation", {
            isTest: true,
          });
        }
      } else {
        setError("Please enter a valid email address");
      }
    },
    [pageId, addSubscriber, navigation, enableDemandCheck]
  );

  return (
    <View className="flex-1 bg-white">
      {/* Test Mode Banner - Only visual difference from real flow */}
      <View
        className="bg-amber-500"
        style={{ paddingTop: insets.top }}
      >
        <View className="flex-row items-center justify-between px-4 py-2">
          <Pressable
            onPress={() => navigation.goBack()}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Text className="text-white font-medium text-sm">Cancel</Text>
          </Pressable>
          <Text className="text-white font-bold text-sm">
            TEST MODE — Data will not count
          </Text>
          <View className="w-12" />
        </View>
      </View>

      {/* Actual Landing Page - Same UI, same form, same experience */}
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
            showExplainerVideo={showExplainerVideo}
            explainerVideoId={explainerVideoId}
            isPreview={false}
            scale="full"
            onSubmit={handleSubmit}
            isSubmitting={isSubmitting}
            error={error}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
