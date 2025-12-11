import React from "react";
import { View, Text, ScrollView, Pressable, Image, TextInput, Linking } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { MainStackParamList } from "../../types/models";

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
        className="flex-1 bg-neutral-50"
        contentContainerClassName="px-5 py-8"
        showsVerticalScrollIndicator={false}
      >
        <View className="bg-white rounded-2xl p-6 shadow-sm max-w-md mx-auto">
          {/* Logo Section */}
          {showLogo && logoUrl && (
            <View className="items-center mb-4">
              <Image
                source={{ uri: logoUrl }}
                className="w-16 h-16 rounded-full"
                resizeMode="cover"
              />
            </View>
          )}

          {/* Product Name */}
          <Text className="text-center text-xl font-semibold text-neutral-900 mb-4">
            {name || "Product Name"}
          </Text>

          {/* Headline */}
          <Text className="text-3xl font-bold text-neutral-900 mb-3 text-center leading-tight">
            {headline || "Your headline here"}
          </Text>

          {/* Subheadline */}
          <Text className="text-base text-neutral-600 mb-6 text-center leading-relaxed">
            {subheadline || "Your subheadline description goes here"}
          </Text>

          {/* Form Section - Non-interactive */}
          <View className="mb-6">
            {/* Name Field */}
            {collectName && (
              <View className="mb-3">
                <TextInput
                  className="bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-3.5 text-base text-neutral-900"
                  placeholder="Name"
                  placeholderTextColor="#9CA3AF"
                  editable={false}
                  value=""
                />
              </View>
            )}

            {/* Phone Field */}
            {collectPhone && (
              <View className="mb-3">
                <TextInput
                  className="bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-3.5 text-base text-neutral-900"
                  placeholder="Phone number"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="phone-pad"
                  editable={false}
                  value=""
                />
              </View>
            )}

            {/* Email Field - Always shown */}
            <View className="mb-4">
              <TextInput
                className="bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-3.5 text-base text-neutral-900"
                placeholder="Enter your email"
                placeholderTextColor="#9CA3AF"
                keyboardType="email-address"
                autoCapitalize="none"
                editable={false}
                value=""
              />
            </View>

            {/* CTA Button - Non-interactive */}
            <Pressable
              className="rounded-xl py-4 px-6 items-center"
              style={{ backgroundColor: primaryColor || "#6366F1" }}
              disabled={true}
            >
              <Text className="text-white text-base font-semibold">
                {buttonLabel || "Join Waitlist"}
              </Text>
            </Pressable>
          </View>

          {/* Social Follow Section */}
          {socialHandle && (
            <View className="mb-4">
              <Text className="text-sm text-center text-neutral-600">
                Follow{" "}
                {socialUrl ? (
                  <Text
                    className="text-indigo-600 font-medium"
                    onPress={() => {
                      if (socialUrl) {
                        Linking.openURL(socialUrl).catch(() => {
                          // Silently fail if URL cannot be opened
                        });
                      }
                    }}
                  >
                    {socialHandle}
                  </Text>
                ) : (
                  <Text className="text-indigo-600 font-medium">{socialHandle}</Text>
                )}
                {" "}for updates
              </Text>
            </View>
          )}

          {/* Bottom Image Section */}
          {showBottomImage && bottomImageUrl && (
            <View style={{ width: "100%", marginTop: 16 }}>
              <Image
                source={{ uri: bottomImageUrl }}
                style={{
                  width: "100%",
                  height: 200,
                  borderRadius: 12,
                }}
                resizeMode="cover"
              />
            </View>
          )}

          {/* Footer Text */}
          <View className="mt-6 pt-6 border-t border-neutral-100">
            <Text className="text-xs text-center text-neutral-400">
              Powered by Waitlist Builder
            </Text>
          </View>
        </View>

        {/* Info Banner */}
        <View className="bg-blue-50 rounded-xl p-4 mt-6 flex-row items-start">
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
