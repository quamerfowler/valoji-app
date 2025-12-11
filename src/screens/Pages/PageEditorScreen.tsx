import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Pressable,
  Switch,
  Image,
  ActivityIndicator,
  Modal,
  TextInput,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system";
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

// Validate HEX color code
const isValidHexColor = (hex: string): boolean => {
  const cleanHex = hex.startsWith("#") ? hex.slice(1) : hex;
  return /^[0-9A-Fa-f]{6}$/.test(cleanHex);
};

// Normalize HEX color (ensure # prefix and uppercase)
const normalizeHexColor = (hex: string): string => {
  const cleanHex = hex.startsWith("#") ? hex.slice(1) : hex;
  return `#${cleanHex.toUpperCase()}`;
};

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

  // New fields state
  const [logoUrl, setLogoUrl] = useState("");
  const [socialHandle, setSocialHandle] = useState("");
  const [socialUrl, setSocialUrl] = useState("");
  const [bottomImageUrl, setBottomImageUrl] = useState("");
  const [showLogo, setShowLogo] = useState(true);
  const [showBottomImage, setShowBottomImage] = useState(false);
  const [collectName, setCollectName] = useState(false);
  const [collectPhone, setCollectPhone] = useState(false);

  const [errors, setErrors] = useState<Partial<PageFormData>>({});
  const [autoSlug, setAutoSlug] = useState(true);

  // Image upload states
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isUploadingBottomImage, setIsUploadingBottomImage] = useState(false);

  // Custom color picker states
  const [showColorModal, setShowColorModal] = useState(false);
  const [customColorInput, setCustomColorInput] = useState("");
  const [customColorError, setCustomColorError] = useState("");

  // Check if current color is a preset or custom
  const isCustomColor = !COLOR_PRESETS.includes(formData.primaryColor);

  // Helper function to save image locally and return a persistent URI
  const saveImageLocally = async (uri: string, prefix: string): Promise<string | null> => {
    try {
      const timestamp = Date.now();
      const fileExtension = uri.split(".").pop() || "jpg";
      const fileName = `${prefix}-${timestamp}.${fileExtension}`;
      const directory = `${FileSystem.documentDirectory}images/`;

      // Ensure directory exists
      const dirInfo = await FileSystem.getInfoAsync(directory);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(directory, { intermediates: true });
      }

      const localUri = `${directory}${fileName}`;
      await FileSystem.copyAsync({ from: uri, to: localUri });

      return localUri;
    } catch (error) {
      console.error("Error saving image locally:", error);
      return null;
    }
  };

  // Pick and upload logo image
  const handlePickLogo = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permissionResult.granted) {
        Alert.alert("Permission Required", "Please allow access to your photo library to upload images.");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setIsUploadingLogo(true);
        const savedUri = await saveImageLocally(result.assets[0].uri, "logo");
        if (savedUri) {
          setLogoUrl(savedUri);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } else {
          Alert.alert("Error", "There was a problem uploading your image. Please try again.");
        }
        setIsUploadingLogo(false);
      }
    } catch (error) {
      console.error("Error picking logo:", error);
      Alert.alert("Error", "There was a problem uploading your image. Please try again.");
      setIsUploadingLogo(false);
    }
  };

  // Remove logo image
  const handleRemoveLogo = async () => {
    if (logoUrl && logoUrl.startsWith(FileSystem.documentDirectory || "")) {
      try {
        await FileSystem.deleteAsync(logoUrl, { idempotent: true });
      } catch (error) {
        console.error("Error deleting logo file:", error);
      }
    }
    setLogoUrl("");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  // Pick and upload bottom promo image
  const handlePickBottomImage = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permissionResult.granted) {
        Alert.alert("Permission Required", "Please allow access to your photo library to upload images.");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setIsUploadingBottomImage(true);
        const savedUri = await saveImageLocally(result.assets[0].uri, "bottom");
        if (savedUri) {
          setBottomImageUrl(savedUri);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } else {
          Alert.alert("Error", "There was a problem uploading your image. Please try again.");
        }
        setIsUploadingBottomImage(false);
      }
    } catch (error) {
      console.error("Error picking bottom image:", error);
      Alert.alert("Error", "There was a problem uploading your image. Please try again.");
      setIsUploadingBottomImage(false);
    }
  };

  // Remove bottom image
  const handleRemoveBottomImage = async () => {
    if (bottomImageUrl && bottomImageUrl.startsWith(FileSystem.documentDirectory || "")) {
      try {
        await FileSystem.deleteAsync(bottomImageUrl, { idempotent: true });
      } catch (error) {
        console.error("Error deleting bottom image file:", error);
      }
    }
    setBottomImageUrl("");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  // Check if any image upload is in progress
  const isImageUploading = isUploadingLogo || isUploadingBottomImage;

  // Open custom color modal
  const openColorModal = () => {
    // Pre-fill with current color if it's custom
    if (isCustomColor) {
      setCustomColorInput(formData.primaryColor.replace("#", ""));
    } else {
      setCustomColorInput("");
    }
    setCustomColorError("");
    setShowColorModal(true);
  };

  // Handle HEX input change
  const handleHexInputChange = (text: string) => {
    // Remove # if user types it, and limit to 6 characters
    const cleanText = text.replace("#", "").slice(0, 6).toUpperCase();
    setCustomColorInput(cleanText);
    setCustomColorError("");
  };

  // Apply custom color
  const applyCustomColor = () => {
    if (!customColorInput) {
      setCustomColorError("Please enter a HEX color code.");
      return;
    }

    if (!isValidHexColor(customColorInput)) {
      setCustomColorError("Please enter a valid 6-digit HEX code.");
      return;
    }

    const normalizedColor = normalizeHexColor(customColorInput);
    updateField("primaryColor", normalizedColor);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setShowColorModal(false);
  };

  // Get preview color for modal
  const getPreviewColor = (): string => {
    if (customColorInput && isValidHexColor(customColorInput)) {
      return normalizeHexColor(customColorInput);
    }
    return formData.primaryColor;
  };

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
      // Load new optional fields
      setLogoUrl(existingPage.logoUrl || "");
      setSocialHandle(existingPage.socialHandle || "");
      setSocialUrl(existingPage.socialUrl || "");
      setBottomImageUrl(existingPage.bottomImageUrl || "");
      setShowLogo(existingPage.showLogo !== undefined ? existingPage.showLogo : true);
      setShowBottomImage(existingPage.showBottomImage !== undefined ? existingPage.showBottomImage : false);
      setCollectName(existingPage.collectName || false);
      setCollectPhone(existingPage.collectPhone || false);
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

    const pageData = {
      ...formData,
      logoUrl,
      socialHandle,
      socialUrl,
      bottomImageUrl,
      showLogo,
      showBottomImage,
      collectName,
      collectPhone,
    };

    let success: boolean;

    if (isEditing && pageId) {
      success = await updatePage(pageId, pageData);
    } else {
      const newPage = await createPage(userId, pageData);
      success = !!newPage;
    }

    if (success) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      navigation.goBack();
    }
  };

  const handlePublish = async () => {
    if (!validate() || !userId) return;

    const pageData = {
      ...formData,
      logoUrl,
      socialHandle,
      socialUrl,
      bottomImageUrl,
      showLogo,
      showBottomImage,
      collectName,
      collectPhone,
    };

    let success: boolean;

    if (isEditing && pageId) {
      await updatePage(pageId, pageData);
      success = await publishPage(pageId);
    } else {
      const newPage = await createPage(userId, pageData);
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

            {/* Custom Color Option */}
            <Pressable
              onPress={openColorModal}
              className="flex-row items-center justify-between mt-3 p-3 bg-neutral-50 rounded-xl active:bg-neutral-100"
            >
              <View className="flex-row items-center">
                <View
                  className="w-8 h-8 rounded-lg mr-3 items-center justify-center"
                  style={{
                    backgroundColor: isCustomColor ? formData.primaryColor : "#E5E7EB",
                    borderWidth: isCustomColor ? 0 : 1,
                    borderColor: "#D1D5DB",
                    borderStyle: "dashed",
                  }}
                >
                  {isCustomColor && (
                    <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                  )}
                </View>
                <View>
                  <Text className="text-sm font-medium text-neutral-700">Custom color</Text>
                  {isCustomColor && (
                    <Text className="text-xs text-neutral-500">{formData.primaryColor}</Text>
                  )}
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
            </Pressable>
          </View>

          {/* Custom Color Modal */}
          <Modal
            visible={showColorModal}
            transparent
            animationType="slide"
            onRequestClose={() => setShowColorModal(false)}
          >
            <Pressable
              className="flex-1 bg-black/50 justify-end"
              onPress={() => setShowColorModal(false)}
            >
              <Pressable
                className="bg-white rounded-t-3xl p-5"
                style={{ paddingBottom: insets.bottom + 20 }}
                onPress={(e) => e.stopPropagation()}
              >
                <View className="w-10 h-1 bg-neutral-300 rounded-full self-center mb-4" />
                <Text className="text-lg font-semibold text-neutral-900 mb-4">
                  Custom Color
                </Text>

                {/* HEX Input */}
                <View className="mb-4">
                  <Text className="text-sm font-medium text-neutral-700 mb-2">
                    HEX Code
                  </Text>
                  <View className="flex-row items-center bg-neutral-50 border border-neutral-200 rounded-xl overflow-hidden">
                    <View className="bg-neutral-100 px-3 py-3.5 border-r border-neutral-200">
                      <Text className="text-base text-neutral-500">#</Text>
                    </View>
                    <TextInput
                      className="flex-1 px-3 py-3.5 text-base text-neutral-900"
                      placeholder="4287F5"
                      placeholderTextColor="#9CA3AF"
                      value={customColorInput}
                      onChangeText={handleHexInputChange}
                      autoCapitalize="characters"
                      maxLength={6}
                    />
                    {customColorInput.length > 0 && (
                      <Pressable
                        onPress={() => setCustomColorInput("")}
                        className="px-3"
                      >
                        <Ionicons name="close-circle" size={20} color="#9CA3AF" />
                      </Pressable>
                    )}
                  </View>
                  {customColorError ? (
                    <Text className="text-sm text-red-500 mt-1">{customColorError}</Text>
                  ) : null}
                </View>

                {/* Live Preview */}
                <View className="mb-5">
                  <Text className="text-sm font-medium text-neutral-700 mb-2">
                    Preview
                  </Text>
                  <View className="bg-neutral-100 rounded-xl p-4 items-center">
                    <View
                      className="py-3 px-6 rounded-lg"
                      style={{ backgroundColor: getPreviewColor() }}
                    >
                      <Text className="text-white font-semibold">
                        {formData.buttonLabel || "Join Waitlist"}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Action Buttons */}
                <View className="flex-row gap-3">
                  <Pressable
                    onPress={() => setShowColorModal(false)}
                    className="flex-1 py-3.5 bg-neutral-200 rounded-xl items-center active:bg-neutral-300"
                  >
                    <Text className="text-neutral-800 font-semibold">Cancel</Text>
                  </Pressable>
                  <Pressable
                    onPress={applyCustomColor}
                    className="flex-1 py-3.5 bg-indigo-600 rounded-xl items-center active:bg-indigo-700"
                  >
                    <Text className="text-white font-semibold">Apply</Text>
                  </Pressable>
                </View>
              </Pressable>
            </Pressable>
          </Modal>

          {/* Branding & Social Fields */}
          <View className="mb-4">
            <Text className="text-base font-semibold text-neutral-900 mb-3">
              Branding & Social
            </Text>

            {/* Logo Upload */}
            <View className="mb-4">
              <Text className="text-sm font-medium text-neutral-700 mb-2">
                Logo (optional)
              </Text>
              {logoUrl ? (
                <View className="flex-row items-center">
                  <Image
                    source={{ uri: logoUrl }}
                    className="w-16 h-16 rounded-xl"
                    resizeMode="cover"
                  />
                  <View className="ml-3 flex-row gap-3">
                    <Pressable
                      onPress={handlePickLogo}
                      disabled={isUploadingLogo}
                      className="active:opacity-70"
                    >
                      <Text className="text-sm font-medium text-indigo-600">Change</Text>
                    </Pressable>
                    <Pressable
                      onPress={handleRemoveLogo}
                      disabled={isUploadingLogo}
                      className="active:opacity-70"
                    >
                      <Text className="text-sm font-medium text-red-500">Remove</Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <Pressable
                  onPress={handlePickLogo}
                  disabled={isUploadingLogo}
                  className="border-2 border-dashed border-neutral-300 rounded-xl p-5 items-center justify-center bg-neutral-50 active:bg-neutral-100"
                >
                  {isUploadingLogo ? (
                    <ActivityIndicator size="small" color="#6366F1" />
                  ) : (
                    <>
                      <Ionicons name="image-outline" size={28} color="#9CA3AF" />
                      <Text className="text-sm text-neutral-500 mt-2">Upload logo</Text>
                    </>
                  )}
                </Pressable>
              )}
            </View>

            {/* Bottom Promo Image Upload */}
            <View className="mb-4">
              <Text className="text-sm font-medium text-neutral-700 mb-2">
                Bottom promo image (optional)
              </Text>
              {bottomImageUrl ? (
                <View>
                  <Image
                    source={{ uri: bottomImageUrl }}
                    className="w-full h-32 rounded-xl"
                    resizeMode="cover"
                  />
                  <View className="flex-row gap-3 mt-2">
                    <Pressable
                      onPress={handlePickBottomImage}
                      disabled={isUploadingBottomImage}
                      className="active:opacity-70"
                    >
                      <Text className="text-sm font-medium text-indigo-600">Change</Text>
                    </Pressable>
                    <Pressable
                      onPress={handleRemoveBottomImage}
                      disabled={isUploadingBottomImage}
                      className="active:opacity-70"
                    >
                      <Text className="text-sm font-medium text-red-500">Remove</Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <Pressable
                  onPress={handlePickBottomImage}
                  disabled={isUploadingBottomImage}
                  className="border-2 border-dashed border-neutral-300 rounded-xl p-5 items-center justify-center bg-neutral-50 active:bg-neutral-100"
                >
                  {isUploadingBottomImage ? (
                    <ActivityIndicator size="small" color="#6366F1" />
                  ) : (
                    <>
                      <Ionicons name="image-outline" size={28} color="#9CA3AF" />
                      <Text className="text-sm text-neutral-500 mt-2">Upload image</Text>
                    </>
                  )}
                </Pressable>
              )}
            </View>

            {/* Social Handle */}
            <TextInputField
              label="Social handle (optional)"
              placeholder="@yourhandle"
              value={socialHandle}
              onChangeText={setSocialHandle}
              autoCapitalize="none"
            />

            {/* Social URL */}
            <TextInputField
              label="Social link URL (optional)"
              placeholder="https://..."
              value={socialUrl}
              onChangeText={setSocialUrl}
              autoCapitalize="none"
              containerClassName="mb-0"
            />
          </View>

          {/* Display Toggles */}
          <View className="mb-4 bg-neutral-50 rounded-xl p-4">
            <Text className="text-base font-semibold text-neutral-900 mb-3">
              Display Options
            </Text>

            {/* Show Logo Toggle */}
            <View className="flex-row items-center justify-between mb-3">
              <View className="flex-1 mr-3">
                <Text className="text-sm font-medium text-neutral-700">Show logo</Text>
                <Text className="text-xs text-neutral-500 mt-0.5">Display logo at the top of your page</Text>
              </View>
              <Switch
                value={showLogo}
                onValueChange={setShowLogo}
                trackColor={{ false: "#D1D5DB", true: "#6366F1" }}
                thumbColor="#FFFFFF"
              />
            </View>

            {/* Show Bottom Image Toggle */}
            <View className="flex-row items-center justify-between mb-3">
              <View className="flex-1 mr-3">
                <Text className="text-sm font-medium text-neutral-700">Show bottom image</Text>
                <Text className="text-xs text-neutral-500 mt-0.5">Display promo image at the bottom</Text>
              </View>
              <Switch
                value={showBottomImage}
                onValueChange={setShowBottomImage}
                trackColor={{ false: "#D1D5DB", true: "#6366F1" }}
                thumbColor="#FFFFFF"
              />
            </View>

            {/* Collect Name Toggle */}
            <View className="flex-row items-center justify-between mb-3">
              <View className="flex-1 mr-3">
                <Text className="text-sm font-medium text-neutral-700">Collect name</Text>
                <Text className="text-xs text-neutral-500 mt-0.5">Add name field to signup form</Text>
              </View>
              <Switch
                value={collectName}
                onValueChange={setCollectName}
                trackColor={{ false: "#D1D5DB", true: "#6366F1" }}
                thumbColor="#FFFFFF"
              />
            </View>

            {/* Collect Phone Toggle */}
            <View className="flex-row items-center justify-between">
              <View className="flex-1 mr-3">
                <Text className="text-sm font-medium text-neutral-700">Collect phone number</Text>
                <Text className="text-xs text-neutral-500 mt-0.5">Add phone field to signup form</Text>
              </View>
              <Switch
                value={collectPhone}
                onValueChange={setCollectPhone}
                trackColor={{ false: "#D1D5DB", true: "#6366F1" }}
                thumbColor="#FFFFFF"
              />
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
            <View className="bg-white rounded-xl p-5 shadow-sm">
              {/* Logo */}
              {showLogo && logoUrl && (
                <View className="items-center mb-3">
                  <Image
                    source={{ uri: logoUrl }}
                    className="w-12 h-12 rounded-full"
                    resizeMode="cover"
                  />
                </View>
              )}

              {/* Product Name */}
              <Text className="text-center text-base font-semibold text-neutral-900 mb-3">
                {formData.name || "Product Name"}
              </Text>

              {/* Headline */}
              <Text className="text-xl font-bold text-neutral-900 mb-2 text-center">
                {formData.headline || "Your headline here"}
              </Text>

              {/* Subheadline */}
              <Text className="text-sm text-neutral-500 mb-4 text-center">
                {formData.subheadline || "Your subheadline here"}
              </Text>

              {/* Form Card Preview */}
              <View className="bg-neutral-50 rounded-lg p-3 mb-3">
                {collectName && (
                  <View className="bg-white border border-neutral-200 rounded-lg px-3 py-2.5 mb-2">
                    <Text className="text-sm text-neutral-400">Name</Text>
                  </View>
                )}
                {collectPhone && (
                  <View className="bg-white border border-neutral-200 rounded-lg px-3 py-2.5 mb-2">
                    <Text className="text-sm text-neutral-400">Phone number</Text>
                  </View>
                )}
                <View className="bg-white border border-neutral-200 rounded-lg px-3 py-2.5 mb-3">
                  <Text className="text-sm text-neutral-400">Enter your email</Text>
                </View>

                {/* CTA Button */}
                <View
                  className="py-3 px-4 rounded-lg items-center"
                  style={{ backgroundColor: formData.primaryColor }}
                >
                  <Text className="text-white font-semibold">
                    {formData.buttonLabel || "Join Waitlist"}
                  </Text>
                </View>
              </View>

              {/* Social Follow */}
              {socialHandle && socialUrl && (
                <Text className="text-xs text-center text-neutral-600 mb-3">
                  Follow <Text className="text-indigo-600">{socialHandle}</Text> for updates
                </Text>
              )}

              {/* Bottom Image */}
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
            </View>
          </View>

          {/* Preview Button */}
          <Pressable
            onPress={() => {
              navigation.navigate("PageFullPreview", {
                name: formData.name,
                headline: formData.headline,
                subheadline: formData.subheadline,
                buttonLabel: formData.buttonLabel,
                primaryColor: formData.primaryColor,
                logoUrl,
                socialHandle,
                socialUrl,
                bottomImageUrl,
                showLogo,
                showBottomImage,
                collectName,
                collectPhone,
              });
            }}
            className="bg-white border-2 border-indigo-600 rounded-xl py-3.5 px-4 mb-6 active:bg-indigo-50"
          >
            <View className="flex-row items-center justify-center">
              <Ionicons name="eye-outline" size={20} color="#6366F1" />
              <Text className="text-indigo-600 font-semibold text-base ml-2">
                Full Page Preview
              </Text>
            </View>
          </Pressable>

          {/* Action Buttons */}
          <View className="gap-3">
            <PrimaryButton
              title={isEditing ? "Save Changes" : "Save as Draft"}
              onPress={handleSave}
              loading={isLoading}
              disabled={isImageUploading}
              variant="secondary"
            />
            <PrimaryButton
              title="Publish"
              onPress={handlePublish}
              loading={isLoading}
              disabled={isImageUploading}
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
