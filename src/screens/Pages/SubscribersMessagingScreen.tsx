import React, { useState, useCallback, useMemo, useEffect, useRef } from "react";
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
  NativeSyntheticEvent,
  TextInputSelectionChangeEventData,
} from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { format } from "date-fns";
import { MainStackParamList } from "../../types/models";
import usePagesStore from "../../state/pagesStore";
import useSubscribersStore from "../../state/subscribersStore";
import useCampaignStore, { MAX_BODY_LENGTH } from "../../state/campaignStore";
import useAuthStore from "../../state/authStore";
import TextInputField from "../../components/TextInputField";
import PrimaryButton from "../../components/PrimaryButton";
import SubscriberListItem from "../../components/SubscriberListItem";
import EmptyState from "../../components/EmptyState";
import Toast from "../../components/Toast";
import CampaignProgressCard from "../../components/CampaignProgressCard";
import {
  applyFormatting,
  TextSelection,
  FormatAction,
} from "../../utils/editorHelpers";

type SubscribersMessagingScreenProps = {
  navigation: NativeStackNavigationProp<MainStackParamList, "SubscribersMessaging">;
  route: RouteProp<MainStackParamList, "SubscribersMessaging">;
};

const BASE_URL = "valoji.com";

// Formatting toolbar buttons configuration
const TOOLBAR_BUTTONS: { key: FormatAction; label: string; fontStyle?: object }[] = [
  { key: "bold", label: "B", fontStyle: { fontWeight: "700" as const } },
  { key: "italic", label: "I", fontStyle: { fontStyle: "italic" as const } },
  { key: "underline", label: "U", fontStyle: { textDecorationLine: "underline" as const } },
  { key: "h1", label: "H1", fontStyle: { fontWeight: "700" as const, fontSize: 13 } },
  { key: "h2", label: "H2", fontStyle: { fontWeight: "600" as const, fontSize: 12 } },
  { key: "bullet", label: "•", fontStyle: { fontSize: 18 } },
  { key: "numbered", label: "1.", fontStyle: { fontSize: 13 } },
  { key: "quote", label: '"', fontStyle: { fontSize: 16 } },
  { key: "link", label: "🔗", fontStyle: { fontSize: 14 } },
];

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
  const getSubscribersByPageId = useSubscribersStore(s => s.getSubscribersByPageId);
  const subscribers = getSubscribersByPageId(pageId);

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
  const [errors, setErrors] = useState<{ subject?: string; body?: string }>({});

  // Text selection tracking for formatting toolbar
  const [selection, setSelection] = useState<TextSelection>({ start: 0, end: 0 });
  const [activeField, setActiveField] = useState<"subject" | "body" | null>(null);
  const bodyInputRef = useRef<TextInput>(null);

  // Keyboard state
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const toolbarOpacity = useSharedValue(0);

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

  // Helper functions for keyboard hide callback
  const hideKeyboardState = useCallback(() => {
    setKeyboardVisible(false);
    setKeyboardHeight(0);
  }, []);

  // Keyboard listeners
  useEffect(() => {
    const showListener = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow",
      (e) => {
        setKeyboardVisible(true);
        setKeyboardHeight(e.endCoordinates.height);
        toolbarOpacity.value = withTiming(1, { duration: 200 });
      }
    );

    const hideListener = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide",
      () => {
        toolbarOpacity.value = withTiming(0, { duration: 150 });
        // Delay hiding the state to allow animation to complete
        setTimeout(() => {
          hideKeyboardState();
        }, 150);
      }
    );

    return () => {
      showListener.remove();
      hideListener.remove();
    };
  }, [toolbarOpacity, hideKeyboardState]);

  // Animated style for toolbar
  const toolbarAnimatedStyle = useAnimatedStyle(() => {
    return {
      opacity: toolbarOpacity.value,
    };
  });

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

  // Handle formatting button press
  const handleFormatPress = useCallback((action: FormatAction) => {
    if (activeField !== "body") return; // Only format body field

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const result = applyFormatting(body, selection, action);
    setBody(result.newText);

    // Update selection after a small delay to ensure TextInput has updated
    setTimeout(() => {
      setSelection(result.newSelection);
      bodyInputRef.current?.setNativeProps({
        selection: result.newSelection,
      });
    }, 10);
  }, [activeField, body, selection]);

  const handleSelectionChange = useCallback(
    (e: NativeSyntheticEvent<TextInputSelectionChangeEventData>) => {
      setSelection(e.nativeEvent.selection);
    },
    []
  );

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
      subscribers
    );

    if (result.success) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast(`Sending to ${subscribers.length} subscribers...`, "success");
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

  // Filter subscribers based on search query
  const filteredSubscribers = useMemo(() => {
    if (!subscriberSearchQuery.trim()) {
      return subscribers;
    }

    const query = subscriberSearchQuery.toLowerCase().trim();
    return subscribers.filter(subscriber => {
      const nameMatch = subscriber.name?.toLowerCase().includes(query);
      const emailMatch = subscriber.email.toLowerCase().includes(query);
      const phoneMatch = subscriber.phone?.toLowerCase().includes(query);
      return nameMatch || emailMatch || phoneMatch;
    });
  }, [subscribers, subscriberSearchQuery]);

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
          <Pressable
            onPress={() => setShowComposeModal(true)}
            className="flex-row items-center bg-indigo-600 px-4 py-2 rounded-xl active:bg-indigo-700"
            disabled={!!activeCampaign}
            style={{ opacity: activeCampaign ? 0.5 : 1 }}
          >
            <Ionicons name="mail-outline" size={16} color="#FFFFFF" />
            <Text className="text-white font-semibold ml-1.5">Send Message</Text>
          </Pressable>
        </View>

        {/* Page Info */}
        <View className="bg-neutral-50 rounded-xl p-4">
          <Text className="text-lg font-semibold text-neutral-900 mb-1">
            {page.name}
          </Text>
          <View className="flex-row items-center">
            <Text className="text-sm text-indigo-600 flex-1 mr-3" numberOfLines={1}>
              {displayUrl}
            </Text>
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
                {page.subscriberCount || 0} subscriber{page.subscriberCount !== 1 ? "s" : ""}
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
      {subscribers.length > 0 && (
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
      {subscribers.length === 0 ? (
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
          <Text className="text-xs font-semibold text-neutral-400 uppercase tracking-wide mb-3">
            Subscribers ({filteredSubscribers.length})
          </Text>
          <View className="bg-white rounded-xl px-4 overflow-hidden">
            {filteredSubscribers.map((subscriber, index) => (
              <SubscriberListItem
                key={subscriber.id}
                subscriber={subscriber}
              />
            ))}
          </View>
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
                  {subscribers.length} subscriber{subscribers.length !== 1 ? "s" : ""} of {page.name}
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
                  onFocus={() => setActiveField("subject")}
                  onBlur={() => setActiveField(null)}
                />
                {errors.subject && (
                  <Text className="text-red-500 text-sm mt-1">{errors.subject}</Text>
                )}
              </View>

              {/* Hero Image URL (optional) */}
              <View className="mb-4">
                <Text className="text-sm font-medium text-neutral-700 mb-1.5">
                  Hero image URL (optional)
                </Text>
                <TextInput
                  className="bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-3 text-base text-neutral-900"
                  placeholder="https://example.com/image.jpg"
                  placeholderTextColor="#9CA3AF"
                  value={heroImageUrl}
                  onChangeText={setHeroImageUrl}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="url"
                />
                <Text className="text-xs text-neutral-500 mt-1">
                  Appears at the top of your email
                </Text>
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
                  ref={bodyInputRef}
                  className="bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-3 text-base text-neutral-900 min-h-[180px]"
                  placeholder="Write your message here... Use {{name}} to personalize with subscriber names."
                  placeholderTextColor="#9CA3AF"
                  value={body}
                  onChangeText={(v) => {
                    setBody(v);
                    setErrors(e => ({ ...e, body: undefined }));
                  }}
                  onFocus={() => setActiveField("body")}
                  onBlur={() => setActiveField(null)}
                  onSelectionChange={handleSelectionChange}
                  selection={selection}
                  multiline
                  textAlignVertical="top"
                />
                {errors.body && (
                  <Text className="text-red-500 text-sm mt-1">{errors.body}</Text>
                )}
                <Text className="text-xs text-neutral-500 mt-1.5">
                  Use the toolbar above keyboard to format: **bold**, _italic_, # headings, lists, and links
                </Text>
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
                title={isCreating ? "Starting campaign..." : `Send to ${subscribers.length} Subscribers`}
                onPress={handleSendMessage}
                loading={isCreating}
                disabled={subscribers.length === 0 || isCreating}
              />

              {subscribers.length === 0 && (
                <Text className="text-center text-neutral-500 text-sm mt-3">
                  You need subscribers before you can send messages
                </Text>
              )}

              {/* Extra padding for keyboard */}
              <View style={{ height: 120 }} />
            </ScrollView>
          </KeyboardAvoidingView>

          {/* Formatting Toolbar - pinned above keyboard */}
          {keyboardVisible && (
            <Animated.View
              style={[
                {
                  position: "absolute",
                  left: 0,
                  right: 0,
                  bottom: keyboardHeight,
                  backgroundColor: "#F3F4F6",
                  borderTopWidth: 1,
                  borderTopColor: "#E5E7EB",
                  paddingVertical: 8,
                  paddingHorizontal: 12,
                  zIndex: 100,
                },
                toolbarAnimatedStyle,
              ]}
            >
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 6 }}
                keyboardShouldPersistTaps="always"
              >
                {TOOLBAR_BUTTONS.map((btn) => (
                  <Pressable
                    key={btn.key}
                    onPress={() => handleFormatPress(btn.key)}
                    disabled={activeField !== "body"}
                    style={({ pressed }) => ({
                      backgroundColor: pressed ? "#D1D5DB" : "#FFFFFF",
                      paddingHorizontal: 14,
                      paddingVertical: 8,
                      borderRadius: 8,
                      borderWidth: 1,
                      borderColor: "#D1D5DB",
                      minWidth: 40,
                      alignItems: "center",
                      justifyContent: "center",
                      opacity: activeField !== "body" ? 0.5 : 1,
                    })}
                  >
                    <Text
                      style={[
                        { fontSize: 15, color: "#374151" },
                        btn.fontStyle,
                      ]}
                    >
                      {btn.label}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </Animated.View>
          )}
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
