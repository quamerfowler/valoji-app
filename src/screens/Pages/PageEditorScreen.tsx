import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Pressable,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { MainStackParamList, PageFormData } from "../../types/models";
import useAuthStore from "../../state/authStore";
import usePagesStore from "../../state/pagesStore";
import TextInputField from "../../components/TextInputField";
import PrimaryButton from "../../components/PrimaryButton";

type PageEditorScreenProps = {
  navigation: NativeStackNavigationProp<MainStackParamList, "PageEditor">;
  route: RouteProp<MainStackParamList, "PageEditor">;
};

const generateSlug = (name: string): string => {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim()
    .slice(0, 50);
};

const COLOR_PRESETS = [
  "#6366F1", // Indigo
  "#8B5CF6", // Violet
  "#EC4899", // Pink
  "#EF4444", // Red
  "#F59E0B", // Amber
  "#10B981", // Emerald
  "#06B6D4", // Cyan
  "#3B82F6", // Blue
];

export default function PageEditorScreen({ navigation, route }: PageEditorScreenProps) {
  const insets = useSafeAreaInsets();
  const { pageId } = route.params || {};
  const isEditing = !!pageId;

  const userId = useAuthStore(s => s.user?.id);
  const getPageById = usePagesStore(s => s.getPageById);
  const createPage = usePagesStore(s => s.createPage);
  const updatePage = usePagesStore(s => s.updatePage);
  const publishPage = usePagesStore(s => s.publishPage);
  const deletePage = usePagesStore(s => s.deletePage);
  const isSlugUnique = usePagesStore(s => s.isSlugUnique);
  const isLoading = usePagesStore(s => s.isLoading);
  const storeError = usePagesStore(s => s.error);
  const clearError = usePagesStore(s => s.clearError);

  const existingPage = pageId ? getPageById(pageId) : null;

  const [formData, setFormData] = useState<PageFormData>({
    name: "",
    headline: "",
    subheadline: "",
    buttonLabel: "Join Waitlist",
    slug: "",
    primaryColor: "#6366F1",
  });

  const [errors, setErrors] = useState<Partial<PageFormData>>({});
  const [autoSlug, setAutoSlug] = useState(true);

  useEffect(() => {
    if (existingPage) {
      setFormData({
        name: existingPage.name,
        headline: existingPage.headline,
        subheadline: existingPage.subheadline,
        buttonLabel: existingPage.buttonLabel,
        slug: existingPage.slug,
        primaryColor: existingPage.primaryColor || "#6366F1",
      });
      setAutoSlug(false);
    }
  }, [existingPage]);

  const updateField = (field: keyof PageFormData, value: string) => {
    setFormData(prev => {
      const updated = { ...prev, [field]: value };

      // Auto-generate slug from name if not editing and auto-slug is enabled
      if (field === "name" && autoSlug && !isEditing) {
        updated.slug = generateSlug(value);
      }

      return updated;
    });

    setErrors(prev => ({ ...prev, [field]: undefined }));
    clearError();
  };

  const handleSlugChange = (value: string) => {
    setAutoSlug(false);
    const sanitized = value
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, "")
      .slice(0, 50);
    updateField("slug", sanitized);
  };

  const validate = useCallback((): boolean => {
    const newErrors: Partial<PageFormData> = {};

    if (!formData.name.trim()) {
      newErrors.name = "Product name is required";
    }

    if (!formData.headline.trim()) {
      newErrors.headline = "Headline is required";
    }

    if (!formData.slug.trim()) {
      newErrors.slug = "URL slug is required";
    } else if (!isSlugUnique(formData.slug, pageId)) {
      newErrors.slug = "This URL is already taken";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData, pageId, isSlugUnique]);

  const handleSave = async () => {
    if (!validate() || !userId) return;

    let success: boolean;

    if (isEditing && pageId) {
      success = await updatePage(pageId, formData);
    } else {
      const newPage = await createPage(userId, formData);
      success = !!newPage;
    }

    if (success) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      navigation.goBack();
    }
  };

  const handlePublish = async () => {
    if (!validate() || !userId) return;

    let success: boolean;

    if (isEditing && pageId) {
      await updatePage(pageId, formData);
      success = await publishPage(pageId);
    } else {
      const newPage = await createPage(userId, formData);
      if (newPage) {
        success = await publishPage(newPage.id);
      } else {
        success = false;
      }
    }

    if (success) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      navigation.goBack();
    }
  };

  const handleDelete = () => {
    if (!pageId) return;

    Alert.alert(
      "Delete Page",
      "Are you sure you want to delete this page? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            await deletePage(pageId);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            navigation.goBack();
          },
        },
      ]
    );
  };

  return (
    <View className="flex-1 bg-white">
      {/* Header */}
      <View
        className="flex-row items-center justify-between px-4 pb-4 border-b border-neutral-100"
        style={{ paddingTop: insets.top + 12 }}
      >
        <Pressable
          onPress={() => navigation.goBack()}
          className="flex-row items-center"
        >
          <Ionicons name="chevron-back" size={24} color="#525252" />
          <Text className="text-neutral-600 text-base ml-1">Back</Text>
        </Pressable>
        <Text className="text-lg font-semibold text-neutral-900">
          {isEditing ? "Edit Page" : "New Page"}
        </Text>
        <View className="w-16" />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <ScrollView
          className="flex-1"
          contentContainerClassName="px-5 py-6"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Product Name */}
          <TextInputField
            label="Product Name"
            placeholder="My Awesome Product"
            value={formData.name}
            onChangeText={(v) => updateField("name", v)}
            error={errors.name}
          />

          {/* Headline */}
          <TextInputField
            label="Headline"
            placeholder="The future of productivity"
            value={formData.headline}
            onChangeText={(v) => updateField("headline", v)}
            error={errors.headline}
            multiline
            numberOfLines={2}
          />

          {/* Subheadline */}
          <TextInputField
            label="Subheadline (optional)"
            placeholder="Join thousands of users waiting to transform their workflow"
            value={formData.subheadline}
            onChangeText={(v) => updateField("subheadline", v)}
            error={errors.subheadline}
            multiline
            numberOfLines={2}
          />

          {/* Button Label */}
          <TextInputField
            label="Button Label"
            placeholder="Join Waitlist"
            value={formData.buttonLabel}
            onChangeText={(v) => updateField("buttonLabel", v)}
            error={errors.buttonLabel}
          />

          {/* URL Slug */}
          <View className="mb-4">
            <Text className="text-sm font-medium text-neutral-700 mb-1.5">
              URL Slug
            </Text>
            <View className="flex-row items-center bg-neutral-50 border border-neutral-200 rounded-xl overflow-hidden">
              <View className="bg-neutral-100 px-3 py-3.5 border-r border-neutral-200">
                <Text className="text-sm text-neutral-500">yourapp.com/p/</Text>
              </View>
              <TextInputField
                placeholder="my-product"
                value={formData.slug}
                onChangeText={handleSlugChange}
                containerClassName="flex-1 mb-0"
                inputClassName="border-0 bg-transparent"
                autoCapitalize="none"
              />
            </View>
            {errors.slug && (
              <Text className="text-sm text-red-500 mt-1">{errors.slug}</Text>
            )}
          </View>

          {/* Primary Color */}
          <View className="mb-6">
            <Text className="text-sm font-medium text-neutral-700 mb-2">
              Button Color
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {COLOR_PRESETS.map((color) => (
                <Pressable
                  key={color}
                  onPress={() => updateField("primaryColor", color)}
                  className="w-10 h-10 rounded-full items-center justify-center"
                  style={{ backgroundColor: color }}
                >
                  {formData.primaryColor === color && (
                    <Ionicons name="checkmark" size={20} color="#FFFFFF" />
                  )}
                </Pressable>
              ))}
            </View>
          </View>

          {/* Store Error */}
          {storeError && (
            <View className="bg-red-50 rounded-xl p-3 mb-4">
              <Text className="text-red-600 text-sm">{storeError}</Text>
            </View>
          )}

          {/* Preview */}
          <View className="bg-neutral-50 rounded-2xl p-5 mb-6">
            <Text className="text-xs font-semibold text-neutral-400 uppercase tracking-wide mb-3">
              Preview
            </Text>
            <View className="bg-white rounded-xl p-4 shadow-sm">
              <Text className="text-xl font-bold text-neutral-900 mb-1">
                {formData.headline || "Your headline here"}
              </Text>
              <Text className="text-sm text-neutral-500 mb-4">
                {formData.subheadline || "Your subheadline here"}
              </Text>
              <View
                className="py-3 px-4 rounded-lg items-center"
                style={{ backgroundColor: formData.primaryColor }}
              >
                <Text className="text-white font-semibold">
                  {formData.buttonLabel || "Join Waitlist"}
                </Text>
              </View>
            </View>
          </View>

          {/* Action Buttons */}
          <View className="gap-3">
            <PrimaryButton
              title={isEditing ? "Save Changes" : "Save as Draft"}
              onPress={handleSave}
              loading={isLoading}
              variant="secondary"
            />
            <PrimaryButton
              title="Publish"
              onPress={handlePublish}
              loading={isLoading}
            />
            {isEditing && (
              <PrimaryButton
                title="Delete Page"
                onPress={handleDelete}
                variant="danger"
              />
            )}
          </View>

          <View style={{ height: insets.bottom + 20 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
