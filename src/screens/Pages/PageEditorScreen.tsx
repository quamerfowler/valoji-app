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
import Slider from "@react-native-community/slider";
import Svg, { Defs, LinearGradient, Stop, Circle } from "react-native-svg";
import { MainStackParamList, PageFormData, AudienceOption, DEFAULT_AUDIENCE_OPTIONS, DemandCheckConfig } from "../../types/models";
import useAuthStore from "../../state/authStore";
import usePagesStore from "../../state/pagesStore";
import TextInputField from "../../components/TextInputField";
import PrimaryButton from "../../components/PrimaryButton";
import ColorWheelPicker from "../../components/ColorWheelPicker";
import WaitlistPageTemplate from "../../components/WaitlistPageTemplate";
import DemandCheckEditorV2 from "../../components/DemandCheckEditorV2";
import { createDefaultDemandCheckConfig } from "../../utils/demandCheckDefaults";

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

// Convert HSL to HEX
const hslToHex = (h: number, s: number, l: number): string => {
  const sNorm = s / 100;
  const lNorm = l / 100;
  const c = (1 - Math.abs(2 * lNorm - 1)) * sNorm;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = lNorm - c / 2;

  let r = 0, g = 0, b = 0;
  if (h >= 0 && h < 60) { r = c; g = x; b = 0; }
  else if (h >= 60 && h < 120) { r = x; g = c; b = 0; }
  else if (h >= 120 && h < 180) { r = 0; g = c; b = x; }
  else if (h >= 180 && h < 240) { r = 0; g = x; b = c; }
  else if (h >= 240 && h < 300) { r = x; g = 0; b = c; }
  else { r = c; g = 0; b = x; }

  const toHex = (n: number) => {
    const hex = Math.round((n + m) * 255).toString(16);
    return hex.length === 1 ? "0" + hex : hex;
  };

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
};

// Convert HEX to HSL
const hexToHsl = (hex: string): { h: number; s: number; l: number } => {
  const cleanHex = hex.startsWith("#") ? hex.slice(1) : hex;
  const r = parseInt(cleanHex.slice(0, 2), 16) / 255;
  const g = parseInt(cleanHex.slice(2, 4), 16) / 255;
  const b = parseInt(cleanHex.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) * 60; break;
      case g: h = ((b - r) / d + 2) * 60; break;
      case b: h = ((r - g) / d + 4) * 60; break;
    }
  }

  return { h, s: s * 100, l: l * 100 };
};

// Parse YouTube URL and extract video ID
const parseYouTubeUrl = (url: string): string | null => {
  if (!url) return null;

  // Standard YouTube URL: https://www.youtube.com/watch?v=VIDEO_ID
  const standardMatch = url.match(/(?:youtube\.com\/watch\?v=|youtube\.com\/watch\?.+&v=)([a-zA-Z0-9_-]{11})/);
  if (standardMatch) return standardMatch[1];

  // Short YouTube URL: https://youtu.be/VIDEO_ID
  const shortMatch = url.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/);
  if (shortMatch) return shortMatch[1];

  // Embedded YouTube URL: https://www.youtube.com/embed/VIDEO_ID
  const embedMatch = url.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/);
  if (embedMatch) return embedMatch[1];

  return null;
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
  const [enableDemandCheck, setEnableDemandCheck] = useState(true); // Page 2 enabled by default

  // Explainer video state
  const [showExplainerVideo, setShowExplainerVideo] = useState(false);
  const [explainerVideoUrl, setExplainerVideoUrl] = useState("");
  const [explainerVideoId, setExplainerVideoId] = useState("");
  const [videoUrlError, setVideoUrlError] = useState("");

  // Segmented control state (Page 1: Signup, Page 2: Demand Check)
  type EditorSegment = "signup" | "demandCheck";
  const [activeSegment, setActiveSegment] = useState<EditorSegment>("signup");

  // Demand Check configuration (legacy for backward compatibility)
  const [audienceOptions, setAudienceOptions] = useState<AudienceOption[]>([...DEFAULT_AUDIENCE_OPTIONS]);
  // New Demand Check configuration
  const [demandCheckConfig, setDemandCheckConfig] = useState<DemandCheckConfig | undefined>(undefined);

  const [errors, setErrors] = useState<Partial<PageFormData>>({});
  const [autoSlug, setAutoSlug] = useState(true);

  // Image upload states
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isUploadingBottomImage, setIsUploadingBottomImage] = useState(false);

  // Custom color picker states
  const [showColorModal, setShowColorModal] = useState(false);
  const [customColorInput, setCustomColorInput] = useState("");
  const [customColorError, setCustomColorError] = useState("");
  const [colorHue, setColorHue] = useState(240);
  const [colorSaturation, setColorSaturation] = useState(1);
  const [colorBrightness, setColorBrightness] = useState(50);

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
    // Pre-fill with current color if it's custom, or default to indigo
    const colorToUse = isCustomColor ? formData.primaryColor : "#6366F1";
    const hsl = hexToHsl(colorToUse);
    setColorHue(hsl.h);
    setColorSaturation(hsl.s / 100); // Convert to 0-1 range
    setColorBrightness(hsl.l);
    setCustomColorInput(colorToUse.replace("#", ""));
    setCustomColorError("");
    setShowColorModal(true);
  };

  // Handle color wheel change
  const handleColorWheelChange = (hue: number, saturation: number) => {
    setColorHue(hue);
    setColorSaturation(saturation);
    const newHex = hslToHex(hue, saturation * 100, colorBrightness);
    setCustomColorInput(newHex.replace("#", ""));
    setCustomColorError("");
  };

  // Handle brightness slider change
  const handleBrightnessChange = (brightness: number) => {
    setColorBrightness(brightness);
    const newHex = hslToHex(colorHue, colorSaturation * 100, brightness);
    setCustomColorInput(newHex.replace("#", ""));
    setCustomColorError("");
  };

  // Handle HEX input change
  const handleHexInputChange = (text: string) => {
    // Remove # if user types it, and limit to 6 characters
    const cleanText = text.replace("#", "").slice(0, 6).toUpperCase();
    setCustomColorInput(cleanText);
    setCustomColorError("");

    // If valid hex, update color wheel and brightness
    if (isValidHexColor(cleanText)) {
      const hsl = hexToHsl(cleanText);
      setColorHue(hsl.h);
      setColorSaturation(hsl.s / 100);
      setColorBrightness(hsl.l);
    }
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
      setEnableDemandCheck(existingPage.enableDemandCheck !== undefined ? existingPage.enableDemandCheck : true);
      // Load explainer video settings
      setShowExplainerVideo(existingPage.showExplainerVideo || false);
      if (existingPage.explainerVideoId) {
        setExplainerVideoId(existingPage.explainerVideoId);
        setExplainerVideoUrl(`https://youtu.be/${existingPage.explainerVideoId}`);
      }
      // Load demand check configuration (legacy)
      setAudienceOptions(existingPage.audienceOptions?.length ? existingPage.audienceOptions : [...DEFAULT_AUDIENCE_OPTIONS]);
      // Load new demand check config
      setDemandCheckConfig(existingPage.demandCheckConfig || createDefaultDemandCheckConfig());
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
      enableDemandCheck,
      showExplainerVideo,
      explainerVideoId: showExplainerVideo ? explainerVideoId : "",
      audienceOptions,
      demandCheckConfig: demandCheckConfig || createDefaultDemandCheckConfig(),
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
      enableDemandCheck,
      showExplainerVideo,
      explainerVideoId: showExplainerVideo ? explainerVideoId : "",
      audienceOptions,
      demandCheckConfig: demandCheckConfig || createDefaultDemandCheckConfig(),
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
        className="flex-row items-center justify-between px-4 pb-3 border-b border-neutral-100"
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
        <Pressable
          onPress={() => navigation.navigate("Profile")}
          className="p-2 rounded-lg active:bg-neutral-100"
        >
          <Ionicons name="person-circle-outline" size={24} color="#525252" />
        </Pressable>
      </View>

      {/* Segmented Control */}
      <View className="px-4 py-3 bg-white border-b border-neutral-100">
        <View className="flex-row bg-neutral-100 rounded-xl p-1">
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setActiveSegment("signup");
            }}
            className="flex-1 py-2.5 rounded-lg"
            style={activeSegment === "signup" ? { backgroundColor: "#FFFFFF", shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2 } : {}}
          >
            <Text
              className="text-sm font-medium text-center"
              style={{ color: activeSegment === "signup" ? "#171717" : "#737373" }}
            >
              Page 1: Signup
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setActiveSegment("demandCheck");
            }}
            className="flex-1 py-2.5 rounded-lg"
            style={activeSegment === "demandCheck" ? { backgroundColor: "#FFFFFF", shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2 } : {}}
          >
            <Text
              className="text-sm font-medium text-center"
              style={{ color: activeSegment === "demandCheck" ? "#171717" : "#737373" }}
            >
              Page 2: Demand Check
            </Text>
          </Pressable>
        </View>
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
          {/* Page 2: Demand Check Editor */}
          {activeSegment === "demandCheck" && (
            <View>
              {/* Preview Demand Check Button */}
              {isEditing && existingPage && (
                <Pressable
                  onPress={() => {
                    navigation.navigate("TestFlow", {
                      pageId: existingPage.id,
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
                      showExplainerVideo,
                      explainerVideoId,
                      enableDemandCheck,
                    });
                  }}
                  className="flex-row items-center justify-center py-3 mb-6 bg-neutral-900 rounded-xl active:bg-neutral-800"
                >
                  <Ionicons name="flask-outline" size={18} color="#FFFFFF" />
                  <Text className="text-white font-semibold text-sm ml-2">
                    Preview Demand Check
                  </Text>
                </Pressable>
              )}

              <DemandCheckEditorV2
                demandCheckConfig={demandCheckConfig}
                onConfigChange={setDemandCheckConfig}
              />

              {/* Save Button for Demand Check */}
              <View className="mt-6">
                <Pressable
                  onPress={handleSave}
                  disabled={isLoading || isImageUploading}
                  className="bg-indigo-600 rounded-xl py-4 active:bg-indigo-700"
                  style={{ opacity: isLoading || isImageUploading ? 0.6 : 1 }}
                >
                  <Text className="text-white font-bold text-base text-center">
                    Save Changes
                  </Text>
                </Pressable>
              </View>

              <View style={{ height: insets.bottom + 20 }} />
            </View>
          )}

          {/* Page 1: Signup Configuration */}
          {activeSegment === "signup" && (
            <View>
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
                <Text className="text-sm text-neutral-500">valoji.com/w/</Text>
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
                  onPress={() => {
                    updateField("primaryColor", color);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                  className="w-10 h-10 rounded-full items-center justify-center"
                  style={{ backgroundColor: color }}
                >
                  {formData.primaryColor === color && (
                    <Ionicons name="checkmark" size={20} color="#FFFFFF" />
                  )}
                </Pressable>
              ))}

              {/* Rainbow Custom Color Circle */}
              <Pressable
                onPress={openColorModal}
                className="w-10 h-10 rounded-full items-center justify-center overflow-hidden"
                style={{
                  borderWidth: isCustomColor ? 3 : 0,
                  borderColor: isCustomColor ? "#374151" : "transparent",
                }}
              >
                <Svg width={40} height={40} viewBox="0 0 40 40">
                  <Defs>
                    <LinearGradient id="rainbow1" x1="0%" y1="0%" x2="100%" y2="0%">
                      <Stop offset="0%" stopColor="#FF0000" />
                      <Stop offset="17%" stopColor="#FF8000" />
                      <Stop offset="33%" stopColor="#FFFF00" />
                      <Stop offset="50%" stopColor="#00FF00" />
                      <Stop offset="67%" stopColor="#0080FF" />
                      <Stop offset="83%" stopColor="#8000FF" />
                      <Stop offset="100%" stopColor="#FF0080" />
                    </LinearGradient>
                    <LinearGradient id="rainbow2" x1="0%" y1="0%" x2="0%" y2="100%">
                      <Stop offset="0%" stopColor="transparent" stopOpacity="0" />
                      <Stop offset="50%" stopColor="white" stopOpacity="0.3" />
                      <Stop offset="100%" stopColor="transparent" stopOpacity="0" />
                    </LinearGradient>
                  </Defs>
                  <Circle cx="20" cy="20" r="20" fill="url(#rainbow1)" />
                  <Circle cx="20" cy="20" r="20" fill="url(#rainbow2)" />
                </Svg>
                {isCustomColor && (
                  <View
                    className="absolute w-5 h-5 rounded-full border-2 border-white"
                    style={{ backgroundColor: formData.primaryColor }}
                  />
                )}
              </Pressable>
            </View>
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
                className="bg-white rounded-t-3xl"
                style={{ paddingBottom: insets.bottom + 20 }}
                onPress={(e) => e.stopPropagation()}
              >
                {/* Modal Header */}
                <View className="flex-row items-center justify-between px-5 pt-4 pb-3 border-b border-neutral-100">
                  <Pressable
                    onPress={() => setShowColorModal(false)}
                    className="py-1"
                  >
                    <Text className="text-base text-neutral-600">Cancel</Text>
                  </Pressable>
                  <Text className="text-lg font-semibold text-neutral-900">
                    Custom Button Color
                  </Text>
                  <Pressable
                    onPress={applyCustomColor}
                    className="py-1"
                  >
                    <Text className="text-base font-semibold text-indigo-600">Apply</Text>
                  </Pressable>
                </View>

                <ScrollView
                  className="px-5"
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={{ paddingTop: 20, paddingBottom: 20 }}
                >
                  {/* Color Wheel */}
                  <View className="items-center mb-6">
                    <ColorWheelPicker
                      size={220}
                      hue={colorHue}
                      saturation={colorSaturation}
                      onColorChange={handleColorWheelChange}
                    />
                  </View>

                  {/* Brightness Slider */}
                  <View className="mb-6">
                    <Text className="text-sm font-medium text-neutral-700 mb-3">
                      Brightness
                    </Text>
                    <View className="flex-row items-center">
                      <View className="w-5 h-5 rounded-full bg-neutral-900 mr-3" />
                      <View className="flex-1">
                        <Slider
                          minimumValue={10}
                          maximumValue={90}
                          value={colorBrightness}
                          onValueChange={handleBrightnessChange}
                          minimumTrackTintColor="#6366F1"
                          maximumTrackTintColor="#E5E7EB"
                          thumbTintColor="#6366F1"
                        />
                      </View>
                      <View className="w-5 h-5 rounded-full bg-white border border-neutral-300 ml-3" />
                    </View>
                  </View>

                  {/* Color Preview + HEX Input */}
                  <View className="mb-4">
                    <Text className="text-sm font-medium text-neutral-700 mb-2">
                      HEX
                    </Text>
                    <View className="flex-row items-center">
                      {/* Color Preview Swatch */}
                      <View
                        className="w-12 h-12 rounded-lg mr-3"
                        style={{ backgroundColor: getPreviewColor() }}
                      />

                      {/* HEX Input */}
                      <View className="flex-1 flex-row items-center bg-neutral-50 border border-neutral-200 rounded-xl overflow-hidden">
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
                            onPress={() => {
                              setCustomColorInput("");
                              setColorHue(240);
                              setColorSaturation(1);
                              setColorBrightness(50);
                            }}
                            className="px-3"
                          >
                            <Ionicons name="close-circle" size={20} color="#9CA3AF" />
                          </Pressable>
                        )}
                      </View>
                    </View>
                    {customColorError ? (
                      <Text className="text-sm text-red-500 mt-2">{customColorError}</Text>
                    ) : null}
                    <Text className="text-xs text-neutral-500 mt-2">
                      Tip: Paste your brand HEX code here to match your branding.
                    </Text>
                  </View>

                  {/* Live Button Preview */}
                  <View className="mb-2">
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
                </ScrollView>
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
            <View className="flex-row items-center justify-between mb-3">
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

            {/* Enable Page 2 (Demand Check) Toggle */}
            <View className="flex-row items-center justify-between mb-3 pt-3 border-t border-neutral-200">
              <View className="flex-1 mr-3">
                <Text className="text-sm font-medium text-neutral-700">Enable Page 2 (Demand Check)</Text>
                <Text className="text-xs text-neutral-500 mt-0.5">Show follow-up questions after signup</Text>
              </View>
              <Switch
                value={enableDemandCheck}
                onValueChange={setEnableDemandCheck}
                trackColor={{ false: "#D1D5DB", true: "#6366F1" }}
                thumbColor="#FFFFFF"
              />
            </View>

            {/* Show Explainer Video Toggle */}
            <View className={`flex-row items-center justify-between ${showExplainerVideo ? "mb-3" : ""}`}>
              <View className="flex-1 mr-3">
                <Text className="text-sm font-medium text-neutral-700">Show explainer video</Text>
                <Text className="text-xs text-neutral-500 mt-0.5">Embed a YouTube video on your signup page</Text>
              </View>
              <Switch
                value={showExplainerVideo}
                onValueChange={(value) => {
                  setShowExplainerVideo(value);
                  if (!value) {
                    setExplainerVideoUrl("");
                    setExplainerVideoId("");
                    setVideoUrlError("");
                  }
                }}
                trackColor={{ false: "#D1D5DB", true: "#6366F1" }}
                thumbColor="#FFFFFF"
              />
            </View>

            {/* YouTube URL Input - Only show when toggle is ON */}
            {showExplainerVideo && (
              <View className="mt-2 pt-3 border-t border-neutral-200">
                <Text className="text-sm font-medium text-neutral-700 mb-2">YouTube URL</Text>
                <TextInput
                  className={`bg-white border rounded-xl px-4 py-3 text-base text-neutral-900 ${
                    videoUrlError ? "border-red-300" : "border-neutral-200"
                  }`}
                  placeholder="https://youtube.com/watch?v=... or https://youtu.be/..."
                  placeholderTextColor="#9CA3AF"
                  value={explainerVideoUrl}
                  onChangeText={(text) => {
                    setExplainerVideoUrl(text);
                    setVideoUrlError("");
                    const videoId = parseYouTubeUrl(text);
                    if (text && !videoId) {
                      setVideoUrlError("Please enter a valid YouTube URL");
                      setExplainerVideoId("");
                    } else {
                      setExplainerVideoId(videoId || "");
                    }
                  }}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="url"
                />
                {videoUrlError ? (
                  <Text className="text-xs text-red-500 mt-1">{videoUrlError}</Text>
                ) : (
                  <Text className="text-xs text-neutral-400 mt-1">
                    Paste a YouTube or youtu.be link
                  </Text>
                )}

                {/* Video Thumbnail Preview */}
                {explainerVideoId && (
                  <View className="mt-4">
                    <Text className="text-xs font-medium text-neutral-500 mb-2">Preview</Text>
                    <View className="rounded-xl overflow-hidden border border-neutral-200">
                      <Image
                        source={{ uri: `https://img.youtube.com/vi/${explainerVideoId}/hqdefault.jpg` }}
                        className="w-full aspect-video bg-neutral-200"
                        resizeMode="cover"
                      />
                      <View className="absolute inset-0 items-center justify-center">
                        <View className="w-14 h-14 rounded-full bg-black/60 items-center justify-center">
                          <Ionicons name="play" size={28} color="#FFFFFF" style={{ marginLeft: 3 }} />
                        </View>
                      </View>
                    </View>
                  </View>
                )}
              </View>
            )}
          </View>

          {/* Store Error */}
          {storeError && (
            <View className="bg-red-50 rounded-xl p-3 mb-4">
              <Text className="text-red-600 text-sm">{storeError}</Text>
            </View>
          )}

          {/* Preview */}
          <View className="bg-neutral-50 rounded-2xl p-4 mb-6">
            <Text className="text-xs font-semibold text-neutral-400 uppercase tracking-wide mb-3">
              Preview
            </Text>
            <View className="bg-white rounded-xl overflow-hidden border border-neutral-100">
              <WaitlistPageTemplate
                title={formData.name}
                headline={formData.headline}
                subheadline={formData.subheadline}
                buttonLabel={formData.buttonLabel}
                buttonColor={formData.primaryColor}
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
                scale="embedded"
              />
            </View>
          </View>

          {/* ============================================ */}
          {/* ACTION BUTTONS - Three Intent Levels */}
          {/* ============================================ */}

          {/* SECTION 1 — Exploration (Low Risk) */}
          {/* Preview + Test side-by-side */}
          <View className="flex-row gap-3 mb-4">
            {/* Full Page Preview */}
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
                  showExplainerVideo,
                  explainerVideoId,
                });
              }}
              className="flex-1 bg-white border border-neutral-300 rounded-xl py-3.5 active:bg-neutral-50"
            >
              <View className="flex-row items-center justify-center">
                <Ionicons name="eye-outline" size={16} color="#525252" />
                <Text className="text-neutral-700 font-medium text-sm ml-1.5">
                  Preview
                </Text>
              </View>
            </Pressable>

            {/* Test Full Flow */}
            <Pressable
              onPress={() => {
                if (existingPage) {
                  navigation.navigate("TestFlow", {
                    pageId: existingPage.id,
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
                    showExplainerVideo,
                    explainerVideoId,
                    enableDemandCheck,
                  });
                }
              }}
              disabled={!isEditing || !existingPage}
              className="flex-1 bg-white border border-neutral-300 rounded-xl py-3.5 active:bg-neutral-50"
              style={{ opacity: !isEditing || !existingPage ? 0.5 : 1 }}
            >
              <View className="flex-row items-center justify-center">
                <Ionicons name="flask-outline" size={16} color="#525252" />
                <Text className="text-neutral-700 font-medium text-sm ml-1.5">
                  Test Flow
                </Text>
              </View>
            </Pressable>
          </View>

          {/* SECTION 2 — Modification (Reversible) */}
          {/* Save + Delete side-by-side */}
          <View className="flex-row gap-3 mb-6">
            {/* Save Changes */}
            <Pressable
              onPress={handleSave}
              disabled={isLoading || isImageUploading}
              className="flex-1 bg-neutral-100 border border-neutral-200 rounded-xl py-3.5 active:bg-neutral-200"
              style={{ opacity: isLoading || isImageUploading ? 0.6 : 1 }}
            >
              <Text className="text-neutral-800 font-medium text-sm text-center">
                {isEditing ? "Save Changes" : "Save Draft"}
              </Text>
            </Pressable>

            {/* Delete Page */}
            <Pressable
              onPress={handleDelete}
              disabled={!isEditing}
              className="flex-1 bg-white border border-neutral-300 rounded-xl py-3.5 active:bg-red-50"
              style={{ opacity: !isEditing ? 0.5 : 1 }}
            >
              <Text className="text-red-500 font-medium text-sm text-center">
                Delete
              </Text>
            </Pressable>
          </View>

          {/* SECTION 3 — Commitment (Irreversible) */}
          {/* Publish - Full width, isolated with extra spacing */}
          <Pressable
            onPress={handlePublish}
            disabled={isLoading || isImageUploading}
            className="bg-indigo-600 rounded-xl py-4 active:bg-indigo-700"
            style={{ opacity: isLoading || isImageUploading ? 0.6 : 1 }}
          >
            <Text className="text-white font-bold text-base text-center">
              Publish
            </Text>
          </Pressable>

          <View style={{ height: insets.bottom + 20 }} />
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
