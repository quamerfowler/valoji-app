import React from "react";
import { View, Text, Pressable, Platform, StatusBar } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { WebView } from "react-native-webview";
import { MainStackParamList } from "../../types/models";
import { generatePreviewHtml } from "../../utils/markdownToHtml";

type EmailPreviewScreenProps = {
  navigation: NativeStackNavigationProp<MainStackParamList, "EmailPreview">;
  route: RouteProp<MainStackParamList, "EmailPreview">;
};

export default function EmailPreviewScreen({
  navigation,
  route,
}: EmailPreviewScreenProps) {
  const insets = useSafeAreaInsets();
  const { subject, bodyMarkdown, heroImageUrl } = route.params;

  // Replace {{name}} with "Friend" for preview
  const previewBody = bodyMarkdown.replace(/\{\{name\}\}/gi, "Friend");

  // Generate HTML for preview
  const htmlContent = generatePreviewHtml(subject, previewBody, heroImageUrl);

  return (
    <View className="flex-1 bg-neutral-100">
      <StatusBar barStyle="dark-content" />

      {/* Header */}
      <View
        className="bg-white border-b border-neutral-200 px-4 pb-3 flex-row items-center justify-between"
        style={{ paddingTop: insets.top + 8 }}
      >
        <Pressable
          onPress={() => navigation.goBack()}
          className="flex-row items-center p-2 -ml-2 active:opacity-70"
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="close" size={24} color="#525252" />
        </Pressable>

        <Text className="text-lg font-semibold text-neutral-900">
          Email Preview
        </Text>

        {/* Spacer for centering */}
        <View className="w-10" />
      </View>

      {/* Subject Preview */}
      <View className="bg-white px-4 py-3 border-b border-neutral-200">
        <Text className="text-xs text-neutral-500 mb-1">Subject</Text>
        <Text className="text-base font-medium text-neutral-900" numberOfLines={2}>
          {subject}
        </Text>
      </View>

      {/* WebView with email preview */}
      <View className="flex-1 m-3 bg-white rounded-xl overflow-hidden shadow-sm">
        <WebView
          originWhitelist={["*"]}
          source={{ html: htmlContent }}
          style={{ flex: 1, backgroundColor: "#ffffff" }}
          scrollEnabled={true}
          showsVerticalScrollIndicator={false}
          scalesPageToFit={Platform.OS === "android"}
          javaScriptEnabled={false}
          domStorageEnabled={false}
        />
      </View>

      {/* Footer hint */}
      <View
        className="bg-white border-t border-neutral-200 px-4 py-3"
        style={{ paddingBottom: insets.bottom + 8 }}
      >
        <Text className="text-xs text-neutral-500 text-center">
          This is how your email will appear to subscribers
        </Text>
      </View>
    </View>
  );
}
