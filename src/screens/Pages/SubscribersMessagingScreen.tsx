import React, { useState, useCallback, useMemo, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Modal,
  TextInput,
  Keyboard,
  Image,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system";
import { format } from "date-fns";
import { MainStackParamList } from "../../types/models";
import usePagesStore from "../../state/pagesStore";
import useSubscribersStore from "../../state/subscribersStore";
import useCampaignStore, { MAX_BODY_LENGTH } from "../../state/campaignStore";
import useAuthStore from "../../state/authStore";
import PrimaryButton from "../../components/PrimaryButton";
import SubscriberListItem from "../../components/SubscriberListItem";
import EmptyState from "../../components/EmptyState";
import Toast from "../../components/Toast";
import CampaignProgressCard from "../../components/CampaignProgressCard";

type SubscribersMessagingScreenProps = {
  navigation: NativeStackNavigationProp<MainStackParamList, "SubscribersMessaging">;
  route: RouteProp<MainStackParamList, "SubscribersMessaging">;
};

const BASE_URL = "valoji.com";

export default function SubscribersMessagingScreen({
  navigation,
  route,
}: SubscribersMessagingScreenProps) {
  const insets = useSafeAreaInsets();
  const { pageId } = route.params;

  // Auth store
  const user = useAuthStore(s => s.user);

  // Pages store
  const getPageById = usePagesStore(s => s.getPageById);
  const page = getPageById(pageId);

  // Subscribers store
  const getRealSubscribersByPageId = useSubscribersStore(s => s.getRealSubscribersByPageId);
  const getTestSubscribersByPageId = useSubscribersStore(s => s.getTestSubscribersByPageId);
  const deleteSubscriber = useSubscribersStore(s => s.deleteSubscriber);
  const deleteAllTestSubscribers = useSubscribersStore(s => s.deleteAllTestSubscribers);
  const realSubscribers = getRealSubscribersByPageId(pageId);
  const testSubscribers = getTestSubscribersByPageId(pageId);
  const realSubscriberCount = realSubscribers.length;

  // Campaign store
  const createCampaign = useCampaignStore(s => s.createCampaign);
  const getCampaignsByWaitlistId = useCampaignStore(s => s.getCampaignsByWaitlistId);
  const cancelCampaign = useCampaignStore(s => s.cancelCampaign);
  const isCreating = useCampaignStore(s => s.isCreating);
  const campaignError = useCampaignStore(s => s.error);
  const clearCampaignError = useCampaignStore(s => s.clearError);

  // Get campaigns for this waitlist
  const campaigns = getCampaignsByWaitlistId(pageId);
  const activeCampaign = campaigns.find(
    c => c.status === "queued" || c.status === "sending"
  );
  const lastCompletedCampaign = campaigns.find(
    c => c.status === "completed" || c.status === "failed"
  );

  const [showComposeModal, setShowComposeModal] = useState(false);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [heroImageUrl, setHeroImageUrl] = useState("");
  const [isUploadingHeroImage, setIsUploadingHeroImage] = useState(false);
  const [errors, setErrors] = useState<{ subject?: string; body?: string }>({});

  // Subscriber search state
  const [subscriberSearchQuery, setSubscriberSearchQuery] = useState("");

  // Toast state
  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: "success" | "warning" | "error";
  }>({ visible: false, message: "", type: "success" });

  const showToast = useCallback((message: string, type: "success" | "warning" | "error" = "success") => {
    setToast({ visible: true, message, type });
  }, []);

  const hideToast = useCallback(() => {
    setToast(prev => ({ ...prev, visible: false }));
  }, []);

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

  // Pick and save hero image from camera roll
  const handlePickHeroImage = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permissionResult.granted) {
        showToast("Please allow access to your photo library", "error");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setIsUploadingHeroImage(true);
        const savedUri = await saveImageLocally(result.assets[0].uri, "hero-email");
        if (savedUri) {
          setHeroImageUrl(savedUri);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } else {
          showToast("Failed to save image. Please try again.", "error");
        }
        setIsUploadingHeroImage(false);
      }
    } catch (error) {
      console.error("Error picking hero image:", error);
      showToast("Failed to pick image. Please try again.", "error");
      setIsUploadingHeroImage(false);
    }
  };

  // Remove hero image
  const handleRemoveHeroImage = async () => {
    if (heroImageUrl && heroImageUrl.startsWith(FileSystem.documentDirectory || "")) {
      try {
        await FileSystem.deleteAsync(heroImageUrl, { idempotent: true });
      } catch (error) {
        console.error("Error deleting hero image file:", error);
      }
    }
    setHeroImageUrl("");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  // Re-render periodically to show campaign progress updates
  const [, setUpdateTrigger] = useState(0);
  useEffect(() => {
    if (activeCampaign) {
      const interval = setInterval(() => {
        setUpdateTrigger(t => t + 1);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [activeCampaign?.id]);

  // Get display URL - show publishedUrl if published, previewUrl if draft
  const getDisplayUrl = (): string => {
    if (page?.status === "published" && page?.publishedUrl) {
      return page.publishedUrl.replace("https://", "");
    }
    if (page?.previewUrl) {
      return page.previewUrl.replace("https://", "");
    }
    // Fallback for older pages
    return `${BASE_URL}/preview/${page?.id || "draft"}`;
  };

  const displayUrl = getDisplayUrl();

  const handleCopyLink = useCallback(async () => {
    if (!page) return;

    // Fallback if no IDs available
    if (!page.id) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showToast("Unable to copy link. Please save this waitlist and try again.", "error");
      return;
    }

    try {
      let url: string;
      let message: string;

      if (page.status === "published" && page.publishedUrl) {
        // Published waitlist - use the clean public URL
        url = page.publishedUrl;
        message = "Public link copied to clipboard.";
      } else if (page.previewUrl) {
        // Draft waitlist - use preview URL
        url = page.previewUrl;
        message = "Preview link copied to clipboard.";
      } else {
        // Fallback for older pages without previewUrl set
        url = `https://${BASE_URL}/preview/${page.id}`;
        message = "Preview link copied to clipboard.";
      }

      await Clipboard.setStringAsync(url);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast(message, "success");
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showToast("Could not copy link. Please try again.", "error");
    }
  }, [page, showToast]);

  const handleOpenPreview = useCallback(() => {
    if (!page) return;
    navigation.navigate("PageFullPreview", {
      name: page.name,
      headline: page.headline,
      subheadline: page.subheadline,
      buttonLabel: page.buttonLabel,
      primaryColor: page.primaryColor || "#6C3BFF",
      logoUrl: page.logoUrl || "",
      socialHandle: page.socialHandle || "",
      socialUrl: page.socialUrl || "",
      bottomImageUrl: page.bottomImageUrl || "",
      showLogo: page.showLogo !== undefined ? page.showLogo : true,
      showBottomImage: page.showBottomImage || false,
      collectName: page.collectName || false,
      collectPhone: page.collectPhone || false,
    });
  }, [page, navigation]);

  // Handle preview email
  const handlePreviewEmail = useCallback(() => {
    if (!subject.trim() && !body.trim()) {
      showToast("Add a subject and message to preview", "warning");
      return;
    }

    Keyboard.dismiss();

    // Navigate to preview screen
    navigation.navigate("EmailPreview", {
      subject: subject.trim() || "(No subject)",
      bodyMarkdown: body.trim() || "(No message)",
      heroImageUrl: heroImageUrl.trim() || undefined,
    });
  }, [subject, body, heroImageUrl, navigation, showToast]);

  const handleSendMessage = async () => {
    clearCampaignError();
    const newErrors: { subject?: string; body?: string } = {};

    if (!subject.trim()) {
      newErrors.subject = "Subject is required";
    }
    if (!body.trim()) {
      newErrors.body = "Message body is required";
    }
    if (body.length > MAX_BODY_LENGTH) {
      newErrors.body = `Message must be ${MAX_BODY_LENGTH} characters or less`;
    }

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    if (!user?.id) {
      showToast("Please log in to send messages", "error");
      return;
    }

    // Create campaign with markdown body and optional hero image
    const result = await createCampaign(
      {
        waitlistId: pageId,
        ownerId: user.id,
        subject: subject.trim(),
        body: body.trim(),
        heroImageUrl: heroImageUrl.trim() || undefined,
        replyToEmail: user.email, // Use logged-in user's email as reply-to
        fromDisplayName: page?.name, // Use waitlist name as display name
      },
      realSubscribers
    );

    if (result.success) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast(`Sending to ${realSubscribers.length} subscribers...`, "success");
      setSubject("");
      setBody("");
      setHeroImageUrl("");
      setShowComposeModal(false);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  const handleCancelCampaign = useCallback(() => {
    if (activeCampaign) {
      cancelCampaign(activeCampaign.id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      showToast("Campaign canceled", "warning");
    }
  }, [activeCampaign, cancelCampaign, showToast]);

  // Filter real subscribers based on search query
  const filteredSubscribers = useMemo(() => {
    if (!subscriberSearchQuery.trim()) {
      return realSubscribers;
    }

    const query = subscriberSearchQuery.toLowerCase().trim();
    return realSubscribers.filter((subscriber) => {
      const nameMatch = subscriber.name?.toLowerCase().includes(query);
      const emailMatch = subscriber.email.toLowerCase().includes(query);
      const phoneMatch = subscriber.phone?.toLowerCase().includes(query);
      return nameMatch || emailMatch || phoneMatch;
    });
  }, [realSubscribers, subscriberSearchQuery]);

  // Character count for body
  const bodyCharCount = body.length;
  const isOverLimit = bodyCharCount > MAX_BODY_LENGTH;

  if (!page) {
    return (
      <View className="flex-1 bg-white items-center justify-center">
        <Text className="text-neutral-500">Page not found</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-neutral-50">
      {/* Header */}
      <View
        className="bg-white border-b border-neutral-100 px-4 pb-4"
        style={{ paddingTop: insets.top + 12 }}
      >
        <View className="flex-row items-center justify-between mb-4">
          <Pressable
            onPress={() => navigation.goBack()}
            className="flex-row items-center"
          >
            <Ionicons name="chevron-back" size={24} color="#525252" />
            <Text className="text-neutral-600 text-base ml-1">Back</Text>
          </Pressable>
          <View className="flex-row items-center gap-2">
            <Pressable
              onPress={() => setShowComposeModal(true)}
              className="flex-row items-center bg-indigo-600 px-4 py-2 rounded-xl active:bg-indigo-700"
              disabled={!!activeCampaign}
              style={{ opacity: activeCampaign ? 0.5 : 1 }}
            >
              <Ionicons name="mail-outline" size={16} color="#FFFFFF" />
              <Text className="text-white font-semibold ml-1.5">Send</Text>
            </Pressable>
            <Pressable
              onPress={() => navigation.navigate("Profile")}
              className="p-2 rounded-lg active:bg-neutral-100"
            >
              <Ionicons name="person-circle-outline" size={24} color="#525252" />
            </Pressable>
          </View>
        </View>

        {/* Page Info */}
        <View className="bg-neutral-50 rounded-xl p-4">
          <Text className="text-lg font-semibold text-neutral-900 mb-1">
            {page.name}
          </Text>
          <View className="flex-row items-center">
            <Pressable
              onPress={handleCopyLink}
              className="flex-1 mr-3 active:opacity-70"
            >
              <Text className="text-sm text-indigo-600" numberOfLines={1}>
                {displayUrl}
              </Text>
            </Pressable>
            <Pressable
              onPress={handleCopyLink}
              className="p-2.5 -m-1 active:bg-neutral-200 rounded-lg"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="copy-outline" size={18} color="#6366F1" />
            </Pressable>
          </View>
          <View className="flex-row items-center mt-3">
            {/* Subscribers pill */}
            <View className="flex-row items-center bg-white px-3 py-1.5 rounded-full border border-neutral-200">
              <Ionicons name="people" size={14} color="#6B7280" />
              <Text className="text-sm font-medium text-neutral-700 ml-1.5">
                {realSubscriberCount} subscriber{realSubscriberCount !== 1 ? "s" : ""}
              </Text>
            </View>
            {/* Preview pill */}
            <Pressable
              onPress={handleOpenPreview}
              className="flex-row items-center bg-white px-3 py-1.5 rounded-full border border-neutral-200 ml-2 active:bg-neutral-100"
            >
              <Ionicons name="eye-outline" size={14} color="#6B7280" />
              <Text className="text-sm font-medium text-neutral-700 ml-1.5">Preview</Text>
            </Pressable>
            {/* Status pill - pushed to right */}
            <View className="flex-1" />
            {page.status === "published" ? (
              <View className="flex-row items-center bg-green-50 px-3 py-1.5 rounded-full">
                <View className="w-1.5 h-1.5 rounded-full bg-green-500 mr-1.5" />
                <Text className="text-sm font-medium text-green-700">Published</Text>
              </View>
            ) : (
              <View className="flex-row items-center bg-amber-50 px-3 py-1.5 rounded-full">
                <View className="w-1.5 h-1.5 rounded-full bg-amber-500 mr-1.5" />
                <Text className="text-sm font-medium text-amber-700">Draft</Text>
              </View>
            )}
          </View>
        </View>
      </View>

      {/* Active Campaign Progress */}
      {activeCampaign && (
        <View className="px-5 pt-4">
          <CampaignProgressCard
            campaign={activeCampaign}
            onCancel={handleCancelCampaign}
            compact
          />
        </View>
      )}

      {/* Last Campaign Info (when no active campaign) */}
      {!activeCampaign && lastCompletedCampaign && (
        <View className="px-5 pt-4">
          <View className="bg-white rounded-xl p-4 border border-neutral-100">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center">
                <View className={`w-8 h-8 rounded-full items-center justify-center mr-2.5 ${
                  lastCompletedCampaign.status === "completed" ? "bg-green-50" : "bg-red-50"
                }`}>
                  <Ionicons
                    name={lastCompletedCampaign.status === "completed" ? "checkmark-circle-outline" : "alert-circle-outline"}
                    size={16}
                    color={lastCompletedCampaign.status === "completed" ? "#22C55E" : "#EF4444"}
                  />
                </View>
                <View>
                  <Text className="text-sm font-medium text-neutral-900">Last campaign</Text>
                  <Text className="text-xs text-neutral-500">
                    {lastCompletedCampaign.sentCount} emails sent
                    {lastCompletedCampaign.completedAt && ` • ${format(lastCompletedCampaign.completedAt, "MMM d")}`}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </View>
      )}

      {/* View Analytics Card - Always visible */}
      <View className="px-5 pt-4">
        <Pressable
          onPress={() => navigation.navigate("WaitlistAnalytics", { pageId })}
          className="bg-white rounded-xl p-4 flex-row items-center justify-between active:bg-neutral-50"
        >
          <View className="flex-row items-center">
            <View className="bg-indigo-50 p-2.5 rounded-lg mr-3">
              <Ionicons name="stats-chart" size={20} color="#6366F1" />
            </View>
            <Text className="text-base font-semibold text-neutral-900">
              View analytics
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
        </Pressable>
      </View>

      {/* Subscriber Search Bar - Only show if there are subscribers */}
      {realSubscribers.length > 0 && (
        <View className="px-5 pt-4 pb-2">
          <View className="flex-row items-center bg-white border border-neutral-200 rounded-xl px-4 py-3">
            <Ionicons name="search" size={18} color="#9CA3AF" />
            <TextInput
              className="flex-1 ml-3 text-base text-neutral-900"
              placeholder="Search subscribers"
              placeholderTextColor="#9CA3AF"
              value={subscriberSearchQuery}
              onChangeText={setSubscriberSearchQuery}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {subscriberSearchQuery.length > 0 && (
              <Pressable onPress={() => setSubscriberSearchQuery("")} className="ml-2">
                <Ionicons name="close-circle" size={18} color="#9CA3AF" />
              </Pressable>
            )}
          </View>
        </View>
      )}

      {/* Subscribers List */}
      {realSubscribers.length === 0 && testSubscribers.length === 0 ? (
        <EmptyState
          icon="mail-unread-outline"
          title="No subscribers yet"
          description="Share your link to start collecting emails for your waitlist"
        />
      ) : filteredSubscribers.length === 0 ? (
        // Search returned no results
        <View className="flex-1 items-center justify-center px-8">
          <Ionicons name="search" size={64} color="#D1D5DB" />
          <Text className="text-lg font-semibold text-neutral-900 mt-4">
            No subscribers found
          </Text>
          <Text className="text-sm text-neutral-500 text-center mt-2">
            No subscribers match &quot;{subscriberSearchQuery}&quot;
          </Text>
          <Pressable
            onPress={() => setSubscriberSearchQuery("")}
            className="mt-4 bg-indigo-600 px-6 py-3 rounded-xl active:bg-indigo-700"
          >
            <Text className="text-white font-semibold">Clear Search</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          className="flex-1"
          contentContainerClassName="px-5 py-4"
          showsVerticalScrollIndicator={false}
        >
          {/* Real Subscribers Section */}
          {filteredSubscribers.length > 0 && (
            <>
              <Text className="text-xs font-semibold text-neutral-400 uppercase tracking-wide mb-3">
                Subscribers ({filteredSubscribers.length})
              </Text>
              <View className="bg-white rounded-xl px-4 overflow-hidden">
                {filteredSubscribers.map((subscriber) => (
                  <SubscriberListItem
                    key={subscriber.id}
                    subscriber={subscriber}
                    onPress={() => navigation.navigate("SubscriberProfile", {
                      pageId,
                      subscriberId: subscriber.id,
                    })}
                  />
                ))}
              </View>
            </>
          )}

          {/* Empty state for real subscribers when only test exist */}
          {realSubscribers.length === 0 && testSubscribers.length > 0 && (
            <View className="bg-neutral-50 rounded-xl p-6 mb-4">
              <Text className="text-neutral-500 text-center">
                No real subscribers yet. Share your link to start collecting emails.
              </Text>
            </View>
          )}

          {/* Test Submissions Section */}
          {testSubscribers.length > 0 && (
            <View className="mt-6">
              <View className="flex-row items-center justify-between mb-3">
                <Text className="text-xs font-semibold text-amber-600 uppercase tracking-wide">
                  Test Submissions ({testSubscribers.length})
                </Text>
                <Pressable
                  onPress={() => {
                    deleteAllTestSubscribers(pageId);
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                    showToast("All test submissions deleted", "success");
                  }}
                  className="px-3 py-1.5 bg-amber-50 rounded-lg active:bg-amber-100"
                >
                  <Text className="text-xs font-medium text-amber-700">Clear All</Text>
                </Pressable>
              </View>
              <View className="bg-amber-50 rounded-xl px-4 overflow-hidden border border-amber-100">
                {testSubscribers.map((subscriber) => (
                  <View key={subscriber.id} className="flex-row items-center justify-between py-3 border-b border-amber-100 last:border-b-0">
                    <Pressable
                      className="flex-1 mr-3"
                      onPress={() => navigation.navigate("SubscriberProfile", {
                        pageId,
                        subscriberId: subscriber.id,
                      })}
                    >
                      <Text className="text-base text-amber-800" numberOfLines={1}>
                        {subscriber.email}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        deleteSubscriber(subscriber.id);
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      }}
                      className="p-2 bg-amber-100 rounded-lg active:bg-amber-200"
                    >
                      <Ionicons name="trash-outline" size={16} color="#92400E" />
                    </Pressable>
                  </View>
                ))}
              </View>
              <Text className="text-xs text-amber-600 text-center mt-2">
                Test data is not included in analytics
              </Text>
            </View>
          )}

          <View style={{ height: insets.bottom + 20 }} />
        </ScrollView>
      )}

      {/* Compose Message Modal */}
      <Modal
        visible={showComposeModal}
        animationType="slide"
        presentationStyle="formSheet"
        onRequestClose={() => setShowComposeModal(false)}
      >
        <View className="flex-1 bg-white">
          {/* Modal Header */}
          <View className="flex-row items-center justify-between px-4 py-4 border-b border-neutral-100">
            <Pressable onPress={() => {
              Keyboard.dismiss();
              setShowComposeModal(false);
            }}>
              <Text className="text-neutral-600 text-base">Cancel</Text>
            </Pressable>
            <Text className="text-lg font-semibold text-neutral-900">
              Compose Message
            </Text>
            <View className="w-14" />
          </View>

          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            className="flex-1"
            keyboardVerticalOffset={0}
          >
            <ScrollView
              className="flex-1"
              contentContainerClassName="px-5 py-6"
              keyboardShouldPersistTaps="handled"
            >
              {/* Recipient Info */}
              <View className="bg-neutral-50 rounded-xl p-4 mb-6">
                <Text className="text-sm text-neutral-500">Sending to</Text>
                <Text className="text-base font-semibold text-neutral-900 mt-1">
                  {realSubscribers.length} subscriber{realSubscribers.length !== 1 ? "s" : ""} of {page.name}
                </Text>
              </View>

              {/* Error Message */}
              {campaignError && (
                <View className="bg-red-50 rounded-xl p-4 mb-4">
                  <Text className="text-red-600">{campaignError}</Text>
                </View>
              )}

              {/* Subject */}
              <View className="mb-4">
                <Text className="text-sm font-medium text-neutral-700 mb-1.5">
                  Subject
                </Text>
                <TextInput
                  className="bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-3 text-base text-neutral-900"
                  placeholder="Enter email subject"
                  placeholderTextColor="#9CA3AF"
                  value={subject}
                  onChangeText={(v) => {
                    setSubject(v);
                    setErrors(e => ({ ...e, subject: undefined }));
                  }}
                />
                {errors.subject && (
                  <Text className="text-red-500 text-sm mt-1">{errors.subject}</Text>
                )}
              </View>

              {/* Hero Image (optional) */}
              <View className="mb-4">
                <Text className="text-sm font-medium text-neutral-700 mb-1.5">
                  Hero image (optional)
                </Text>
                {heroImageUrl ? (
                  <View>
                    <Image
                      source={{ uri: heroImageUrl }}
                      className="w-full h-40 rounded-xl"
                      resizeMode="cover"
                    />
                    <View className="flex-row gap-3 mt-2">
                      <Pressable
                        onPress={handlePickHeroImage}
                        disabled={isUploadingHeroImage}
                        className="active:opacity-70"
                      >
                        <Text className="text-sm font-medium text-indigo-600">Change</Text>
                      </Pressable>
                      <Pressable
                        onPress={handleRemoveHeroImage}
                        disabled={isUploadingHeroImage}
                        className="active:opacity-70"
                      >
                        <Text className="text-sm font-medium text-red-500">Remove</Text>
                      </Pressable>
                    </View>
                  </View>
                ) : (
                  <Pressable
                    onPress={handlePickHeroImage}
                    disabled={isUploadingHeroImage}
                    className="border-2 border-dashed border-neutral-300 rounded-xl p-5 items-center justify-center bg-neutral-50 active:bg-neutral-100"
                  >
                    {isUploadingHeroImage ? (
                      <ActivityIndicator size="small" color="#6366F1" />
                    ) : (
                      <>
                        <Ionicons name="image-outline" size={28} color="#9CA3AF" />
                        <Text className="text-sm text-neutral-500 mt-2">Add hero image</Text>
                        <Text className="text-xs text-neutral-400 mt-1">Appears at the top of your email</Text>
                      </>
                    )}
                  </Pressable>
                )}
              </View>

              {/* Message Body */}
              <View className="mb-6">
                <View className="flex-row items-center justify-between mb-1.5">
                  <Text className="text-sm font-medium text-neutral-700">
                    Message
                  </Text>
                  <Text className={`text-xs ${isOverLimit ? "text-red-500" : "text-neutral-400"}`}>
                    {bodyCharCount} / {MAX_BODY_LENGTH}
                  </Text>
                </View>
                <TextInput
                  className="bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-3 text-base text-neutral-900 min-h-[180px]"
                  placeholder="Write your message here... Use {{name}} to personalize with subscriber names."
                  placeholderTextColor="#9CA3AF"
                  value={body}
                  onChangeText={(v) => {
                    setBody(v);
                    setErrors(e => ({ ...e, body: undefined }));
                  }}
                  multiline
                  textAlignVertical="top"
                />
                {errors.body && (
                  <Text className="text-red-500 text-sm mt-1">{errors.body}</Text>
                )}
              </View>

              {/* Info about batched sending */}
              <View className="bg-blue-50 rounded-xl p-4 mb-6">
                <View className="flex-row items-start">
                  <Ionicons name="information-circle" size={18} color="#3B82F6" />
                  <Text className="text-sm text-blue-700 ml-2 flex-1">
                    Emails will be sent in batches. You can leave the app while sending is in progress.
                  </Text>
                </View>
              </View>

              {/* Preview Button */}
              <Pressable
                onPress={handlePreviewEmail}
                className="flex-row items-center justify-center bg-neutral-100 rounded-xl py-3.5 mb-4 active:bg-neutral-200"
              >
                <Ionicons name="eye-outline" size={18} color="#374151" />
                <Text className="text-neutral-700 font-semibold ml-2">Preview email</Text>
              </Pressable>

              {/* Send Button */}
              <PrimaryButton
                title={isCreating ? "Starting campaign..." : `Send to ${realSubscribers.length} Subscribers`}
                onPress={handleSendMessage}
                loading={isCreating}
                disabled={realSubscribers.length === 0 || isCreating}
              />

              {realSubscribers.length === 0 && (
                <Text className="text-center text-neutral-500 text-sm mt-3">
                  You need subscribers before you can send messages
                </Text>
              )}

              {/* Extra padding for keyboard */}
              <View style={{ height: 120 }} />
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* Toast notification */}
      <Toast
        message={toast.message}
        visible={toast.visible}
        onHide={hideToast}
        type={toast.type}
      />
    </View>
  );
}
