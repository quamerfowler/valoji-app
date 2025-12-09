import React, { useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Modal,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { format } from "date-fns";
import { startOfDay, startOfMonth, subDays, subMonths } from "date-fns";
import { MainStackParamList, MessageFormData } from "../../types/models";
import usePagesStore from "../../state/pagesStore";
import useSubscribersStore from "../../state/subscribersStore";
import TextInputField from "../../components/TextInputField";
import PrimaryButton from "../../components/PrimaryButton";
import SubscriberListItem from "../../components/SubscriberListItem";
import EmptyState from "../../components/EmptyState";

type SubscribersMessagingScreenProps = {
  navigation: NativeStackNavigationProp<MainStackParamList, "SubscribersMessaging">;
  route: RouteProp<MainStackParamList, "SubscribersMessaging">;
};

const BASE_URL = "yourapp.com";

export default function SubscribersMessagingScreen({
  navigation,
  route,
}: SubscribersMessagingScreenProps) {
  const insets = useSafeAreaInsets();
  const { pageId } = route.params;

  const getPageById = usePagesStore(s => s.getPageById);
  const page = getPageById(pageId);

  const getSubscribersByPageId = useSubscribersStore(s => s.getSubscribersByPageId);
  const sendMessage = useSubscribersStore(s => s.sendMessage);
  const isSending = useSubscribersStore(s => s.isSending);
  const storeError = useSubscribersStore(s => s.error);
  const clearError = useSubscribersStore(s => s.clearError);

  const subscribers = getSubscribersByPageId(pageId);

  const [showComposeModal, setShowComposeModal] = useState(false);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [sendSuccess, setSendSuccess] = useState<{ sent: number } | null>(null);
  const [errors, setErrors] = useState<{ subject?: string; body?: string }>({});

  const handleCopyLink = useCallback(async () => {
    if (!page) return;
    const url = `https://${BASE_URL}/p/${page.slug}`;
    await Clipboard.setStringAsync(url);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, [page]);

  const handleSendMessage = async () => {
    clearError();
    setSendSuccess(null);
    const newErrors: { subject?: string; body?: string } = {};

    if (!subject.trim()) {
      newErrors.subject = "Subject is required";
    }
    if (!body.trim()) {
      newErrors.body = "Message body is required";
    }

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    const messageData: MessageFormData = {
      subject: subject.trim(),
      body: body.trim(),
    };

    const result = await sendMessage(pageId, messageData);

    if (result.success && result.sent !== undefined) {
      setSendSuccess({ sent: result.sent });
      setSubject("");
      setBody("");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      // Close modal after short delay
      setTimeout(() => {
        setShowComposeModal(false);
        setSendSuccess(null);
      }, 2000);
    }
  };

  // Compute analytics summary
  const analyticsData = useMemo(() => {
    const now = new Date();
    const todayStart = startOfDay(now);
    const sevenDaysAgo = startOfDay(subDays(now, 7));
    const monthStart = startOfMonth(now);

    const today = subscribers.filter(sub => new Date(sub.createdAt) >= todayStart).length;
    const last7Days = subscribers.filter(sub => new Date(sub.createdAt) >= sevenDaysAgo).length;
    const thisMonth = subscribers.filter(sub => new Date(sub.createdAt) >= monthStart).length;
    const total = subscribers.length;

    return { today, last7Days, thisMonth, total };
  }, [subscribers]);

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
          <Pressable
            onPress={handleCopyLink}
            className="flex-row items-center"
          >
            <Text className="text-sm text-indigo-600 mr-1.5">
              {BASE_URL}/p/{page.slug}
            </Text>
            <Ionicons name="copy-outline" size={14} color="#6366F1" />
          </Pressable>
          <View className="flex-row items-center mt-3">
            <View className="flex-row items-center bg-white px-3 py-1.5 rounded-full border border-neutral-200">
              <Ionicons name="people" size={14} color="#6B7280" />
              <Text className="text-sm font-medium text-neutral-700 ml-1.5">
                {page.subscriberCount || 0} subscriber{page.subscriberCount !== 1 ? "s" : ""}
              </Text>
            </View>
            {page.status === "published" ? (
              <View className="flex-row items-center bg-green-50 px-3 py-1.5 rounded-full ml-2">
                <View className="w-1.5 h-1.5 rounded-full bg-green-500 mr-1.5" />
                <Text className="text-sm font-medium text-green-700">Published</Text>
              </View>
            ) : (
              <View className="flex-row items-center bg-amber-50 px-3 py-1.5 rounded-full ml-2">
                <View className="w-1.5 h-1.5 rounded-full bg-amber-500 mr-1.5" />
                <Text className="text-sm font-medium text-amber-700">Draft</Text>
              </View>
            )}
          </View>
        </View>
      </View>

      {/* Analytics Summary - only show if there are subscribers */}
      {subscribers.length > 0 && (
        <View className="px-5 pt-4">
          <View className="bg-white rounded-xl p-4 mb-4">
            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-base font-semibold text-neutral-900">
                Analytics
              </Text>
              <Pressable
                onPress={() => navigation.navigate("WaitlistAnalytics", { pageId })}
                className="flex-row items-center"
              >
                <Text className="text-sm font-medium text-indigo-600 mr-1">
                  View full analytics
                </Text>
                <Ionicons name="chevron-forward" size={16} color="#6366F1" />
              </Pressable>
            </View>

            <View className="flex-row flex-wrap gap-3">
              <View className="flex-1 min-w-[22%] bg-neutral-50 rounded-lg p-3">
                <Text className="text-xs text-neutral-500 mb-0.5">Today</Text>
                <Text className="text-2xl font-bold text-neutral-900">
                  {analyticsData.today}
                </Text>
              </View>
              <View className="flex-1 min-w-[22%] bg-neutral-50 rounded-lg p-3">
                <Text className="text-xs text-neutral-500 mb-0.5">Last 7 days</Text>
                <Text className="text-2xl font-bold text-neutral-900">
                  {analyticsData.last7Days}
                </Text>
              </View>
              <View className="flex-1 min-w-[22%] bg-neutral-50 rounded-lg p-3">
                <Text className="text-xs text-neutral-500 mb-0.5">This month</Text>
                <Text className="text-2xl font-bold text-neutral-900">
                  {analyticsData.thisMonth}
                </Text>
              </View>
              <View className="flex-1 min-w-[22%] bg-neutral-50 rounded-lg p-3">
                <Text className="text-xs text-neutral-500 mb-0.5">Total</Text>
                <Text className="text-2xl font-bold text-neutral-900">
                  {analyticsData.total}
                </Text>
              </View>
            </View>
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
      ) : (
        <ScrollView
          className="flex-1"
          contentContainerClassName="px-5 py-4"
          showsVerticalScrollIndicator={false}
        >
          <Text className="text-xs font-semibold text-neutral-400 uppercase tracking-wide mb-3">
            Subscribers ({subscribers.length})
          </Text>
          <View className="bg-white rounded-xl px-4 overflow-hidden">
            {subscribers.map((subscriber, index) => (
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
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            className="flex-1"
          >
            {/* Modal Header */}
            <View className="flex-row items-center justify-between px-4 py-4 border-b border-neutral-100">
              <Pressable onPress={() => setShowComposeModal(false)}>
                <Text className="text-neutral-600 text-base">Cancel</Text>
              </Pressable>
              <Text className="text-lg font-semibold text-neutral-900">
                Compose Message
              </Text>
              <View className="w-14" />
            </View>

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

              {/* Success Message */}
              {sendSuccess && (
                <View className="bg-green-50 rounded-xl p-4 mb-4 flex-row items-center">
                  <Ionicons name="checkmark-circle" size={20} color="#22C55E" />
                  <Text className="text-green-700 font-medium ml-2">
                    Message sent to {sendSuccess.sent} subscriber{sendSuccess.sent !== 1 ? "s" : ""}!
                  </Text>
                </View>
              )}

              {/* Error Message */}
              {storeError && (
                <View className="bg-red-50 rounded-xl p-4 mb-4">
                  <Text className="text-red-600">{storeError}</Text>
                </View>
              )}

              {/* Subject */}
              <TextInputField
                label="Subject"
                placeholder="Enter email subject"
                value={subject}
                onChangeText={(v) => {
                  setSubject(v);
                  setErrors(e => ({ ...e, subject: undefined }));
                }}
                error={errors.subject}
              />

              {/* Message Body */}
              <View className="mb-6">
                <Text className="text-sm font-medium text-neutral-700 mb-1.5">
                  Message
                </Text>
                <TextInputField
                  placeholder="Write your message here..."
                  value={body}
                  onChangeText={(v) => {
                    setBody(v);
                    setErrors(e => ({ ...e, body: undefined }));
                  }}
                  error={errors.body}
                  multiline
                  numberOfLines={8}
                  containerClassName="mb-0"
                  inputClassName="min-h-[160px] py-3"
                  textAlignVertical="top"
                />
              </View>

              {/* Send Button */}
              <PrimaryButton
                title={isSending ? "Sending..." : "Send to All Subscribers"}
                onPress={handleSendMessage}
                loading={isSending}
                disabled={subscribers.length === 0}
              />

              {subscribers.length === 0 && (
                <Text className="text-center text-neutral-500 text-sm mt-3">
                  You need subscribers before you can send messages
                </Text>
              )}
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </View>
  );
}
