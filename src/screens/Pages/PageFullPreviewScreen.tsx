import React from "react";
import { View, Text, ScrollView, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { MainStackParamList } from "../../types/models";
import WaitlistPageTemplate from "../../components/WaitlistPageTemplate";

type PageFullPreviewScreenProps = {
  navigation: NativeStackNavigationProp<MainStackParamList, "PageFullPreview">;
  route: RouteProp<MainStackParamList, "PageFullPreview">;
};

export default function PageFullPreviewScreen({
  navigation,
  route,
}: PageFullPreviewScreenProps) {
  const insets = useSafeAreaInsets();
  const {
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
  } = route.params;

  return (
    <View className="flex-1 bg-white">
      {/* Header */}
      <View
        className="bg-white border-b border-neutral-100 px-4 pb-3"
        style={{ paddingTop: insets.top + 12 }}
      >
        <View className="flex-row items-center">
          <Pressable
            onPress={() => navigation.goBack()}
            className="flex-row items-center mr-4"
          >
            <Ionicons name="chevron-back" size={24} color="#525252" />
            <Text className="text-neutral-600 text-base ml-1">Back</Text>
          </Pressable>
          <Text className="text-lg font-semibold text-neutral-900">Preview</Text>
        </View>
      </View>

      {/* Full-Page Preview Content */}
      <ScrollView
        className="flex-1 bg-white"
        showsVerticalScrollIndicator={false}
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
          isPreview={true}
          scale="full"
        />

        {/* Info Banner */}
        <View className="mx-5 bg-blue-50 rounded-xl p-4 mb-6 flex-row items-start">
          <Ionicons name="information-circle" size={20} color="#3B82F6" />
          <View className="flex-1 ml-3">
            <Text className="text-sm text-blue-900 font-medium mb-1">
              Preview Mode
            </Text>
            <Text className="text-sm text-blue-700">
              This is how your waitlist page will appear to visitors. The form is not functional in preview mode.
            </Text>
          </View>
        </View>

        <View style={{ height: insets.bottom + 20 }} />
      </ScrollView>
    </View>
  );
}
