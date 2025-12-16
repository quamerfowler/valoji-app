import React, { useCallback, useState, useMemo } from "react";
import { View, Text, ScrollView, Pressable, TextInput } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { MainStackParamList, Page } from "../../types/models";
import useAuthStore from "../../state/authStore";
import usePagesStore from "../../state/pagesStore";
import useSubscribersStore from "../../state/subscribersStore";
import PageListItem from "../../components/PageListItem";
import EmptyState from "../../components/EmptyState";
import Toast from "../../components/Toast";
import WaitlistLimitModal from "../../components/WaitlistLimitModal";
import DeleteConfirmationModal from "../../components/DeleteConfirmationModal";

const FREE_WAITLIST_LIMIT = 3;

type PagesListScreenProps = {
  navigation: NativeStackNavigationProp<MainStackParamList, "PagesList">;
};

export default function PagesListScreen({ navigation }: PagesListScreenProps) {
  const insets = useSafeAreaInsets();

  const userId = useAuthStore(s => s.user?.id);
  const userEmail = useAuthStore(s => s.user?.email);

  const pages = usePagesStore(s => s.pages);
  const userPages = pages.filter(p => p.ownerId === userId).sort((a, b) => b.updatedAt - a.updatedAt);

  // Search state
  const [searchQuery, setSearchQuery] = useState("");

  // Limit modal state
  const [showLimitModal, setShowLimitModal] = useState(false);

  // Toast state
  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: "success" | "warning" | "error";
  }>({ visible: false, message: "", type: "success" });

  // Delete modal state
  const [deleteModal, setDeleteModal] = useState<{
    visible: boolean;
    pageId: string | null;
    pageName: string;
  }>({ visible: false, pageId: null, pageName: "" });

  // Store actions for deletion
  const deletePage = usePagesStore(s => s.deletePage);
  const deleteAllPageData = useSubscribersStore(s => s.deleteAllPageData);

  // Filter pages based on search query
  const filteredPages = useMemo(() => {
    if (!searchQuery.trim()) {
      return userPages;
    }

    const query = searchQuery.toLowerCase().trim();
    return userPages.filter(page => {
      const nameMatch = page.name.toLowerCase().includes(query);
      const slugMatch = page.slug.toLowerCase().includes(query);
      return nameMatch || slugMatch;
    });
  }, [userPages, searchQuery]);

  const showToast = useCallback((message: string, type: "success" | "warning" | "error" = "success") => {
    setToast({ visible: true, message, type });
  }, []);

  const hideToast = useCallback(() => {
    setToast(prev => ({ ...prev, visible: false }));
  }, []);

  const handleNewWaitlist = useCallback(() => {
    if (userPages.length >= FREE_WAITLIST_LIMIT) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      setShowLimitModal(true);
    } else {
      navigation.navigate("PageEditor", {});
    }
  }, [userPages.length, navigation]);

  const handleUpgradePress = useCallback(() => {
    setShowLimitModal(false);
    navigation.navigate("Paywall");
  }, [navigation]);

  const handleCopyLink = useCallback(async (page: Page) => {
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
        url = `https://valoji.com/preview/${page.id}`;
        message = "Preview link copied to clipboard.";
      }

      await Clipboard.setStringAsync(url);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast(message, "success");
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showToast("Could not copy link. Please try again.", "error");
    }
  }, [showToast]);

  const handleDeleteRequest = useCallback((page: Page) => {
    setDeleteModal({
      visible: true,
      pageId: page.id,
      pageName: page.name,
    });
  }, []);

  const handleDeleteConfirm = useCallback(async () => {
    if (!deleteModal.pageId) return;

    const pageId = deleteModal.pageId;

    // Close modal first
    setDeleteModal({ visible: false, pageId: null, pageName: "" });

    // Delete all subscribers and messages for this page
    deleteAllPageData(pageId);

    // Delete page from store
    await deletePage(pageId);

    // Show success toast
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    showToast("Waitlist deleted", "success");
  }, [deleteModal.pageId, deletePage, deleteAllPageData, showToast]);

  const handleDeleteCancel = useCallback(() => {
    setDeleteModal({ visible: false, pageId: null, pageName: "" });
  }, []);

  return (
    <View className="flex-1 bg-neutral-50">
      {/* Header */}
      <View
        className="bg-white border-b border-neutral-100 px-5 pb-4"
        style={{ paddingTop: insets.top + 16 }}
      >
        <View className="flex-row items-center justify-between mb-1">
          <View>
            <Text className="text-2xl font-bold text-neutral-900">
              Your Waitlists
            </Text>
            <Text className="text-sm text-neutral-500 mt-0.5" numberOfLines={1}>
              {userEmail}
            </Text>
          </View>
          <View className="flex-row items-center gap-2">
            <Pressable
              onPress={handleNewWaitlist}
              className="flex-row items-center bg-indigo-600 px-4 py-2.5 rounded-xl active:bg-indigo-700"
            >
              <Ionicons name="add" size={18} color="#FFFFFF" />
              <Text className="text-white font-semibold ml-1">New</Text>
            </Pressable>
            <Pressable
              onPress={() => navigation.navigate("Profile")}
              className="bg-neutral-100 p-2.5 rounded-xl active:bg-neutral-200"
            >
              <Ionicons name="person-circle-outline" size={20} color="#525252" />
            </Pressable>
          </View>
        </View>
      </View>

      {/* Search Bar - Only show if there are pages */}
      {userPages.length > 0 && (
        <View className="px-5 pt-4 pb-2 bg-neutral-50">
          <View className="flex-row items-center bg-white border border-neutral-200 rounded-xl px-4 py-3">
            <Ionicons name="search" size={18} color="#9CA3AF" />
            <TextInput
              className="flex-1 ml-3 text-base text-neutral-900"
              placeholder="Search waitlists"
              placeholderTextColor="#9CA3AF"
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {searchQuery.length > 0 && (
              <Pressable onPress={() => setSearchQuery("")} className="ml-2">
                <Ionicons name="close-circle" size={18} color="#9CA3AF" />
              </Pressable>
            )}
          </View>
        </View>
      )}

      {/* Content */}
      {userPages.length === 0 ? (
        <EmptyState
          icon="albums-outline"
          title="No landing pages yet"
          description="Create your first waitlist landing page and start collecting emails"
          actionLabel="Create Page"
          onAction={() => navigation.navigate("PageEditor", {})}
        />
      ) : filteredPages.length === 0 ? (
        // Search returned no results
        <View className="flex-1 items-center justify-center px-8">
          <Ionicons name="search" size={64} color="#D1D5DB" />
          <Text className="text-lg font-semibold text-neutral-900 mt-4">
            No waitlists found
          </Text>
          <Text className="text-sm text-neutral-500 text-center mt-2">
            No waitlists match &quot;{searchQuery}&quot;
          </Text>
          <Pressable
            onPress={() => setSearchQuery("")}
            className="mt-4 bg-indigo-600 px-6 py-3 rounded-xl active:bg-indigo-700"
          >
            <Text className="text-white font-semibold">Clear Search</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          className="flex-1"
          contentContainerClassName="px-4 py-4"
          showsVerticalScrollIndicator={false}
        >
          {filteredPages.map((page) => (
            <PageListItem
              key={page.id}
              page={page}
              onPress={() => navigation.navigate("SubscribersMessaging", { pageId: page.id })}
              onEdit={() => navigation.navigate("PageEditor", { pageId: page.id })}
              onCopyLink={() => handleCopyLink(page)}
              onDelete={() => handleDeleteRequest(page)}
            />
          ))}

          {/* Bottom padding for FAB area */}
          <View className="h-6" />
        </ScrollView>
      )}

      {/* Toast notification */}
      <Toast
        message={toast.message}
        visible={toast.visible}
        onHide={hideToast}
        type={toast.type}
      />

      {/* Waitlist limit modal */}
      <WaitlistLimitModal
        visible={showLimitModal}
        onClose={() => setShowLimitModal(false)}
        onUpgrade={handleUpgradePress}
      />

      {/* Delete confirmation modal */}
      <DeleteConfirmationModal
        visible={deleteModal.visible}
        title="Delete waitlist?"
        message="This will permanently delete this waitlist and its subscribers. This can't be undone."
        onCancel={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
      />
    </View>
  );
}
