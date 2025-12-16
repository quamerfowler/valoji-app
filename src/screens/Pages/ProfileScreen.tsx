import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { createWaitlist } from "../../services/firestore/waitlists";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { MainStackParamList } from "../../types/models";
import useAuthStore from "../../state/authStore";
import usePagesStore from "../../state/pagesStore";
import useSubscribersStore from "../../state/subscribersStore";
import useValidationStore from "../../state/validationStore";
import useCampaignStore from "../../state/campaignStore";
import Toast from "../../components/Toast";

type ProfileScreenProps = {
  navigation: NativeStackNavigationProp<MainStackParamList, "Profile">;
};

export default function ProfileScreen({ navigation }: ProfileScreenProps) {
  const insets = useSafeAreaInsets();

  // Auth store
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const deleteAccount = useAuthStore((s) => s.deleteAccount);
  const changePassword = useAuthStore((s) => s.changePassword);
  const isLoading = useAuthStore((s) => s.isLoading);
  const error = useAuthStore((s) => s.error);
  const clearError = useAuthStore((s) => s.clearError);

  // Data stores for deletion
  const deleteAllUserPages = usePagesStore((s) => s.deleteAllUserPages);
  const deleteAllUserSubscribers = useSubscribersStore(
    (s) => s.deleteAllUserSubscribers
  );
  const deleteAllUserValidations = useValidationStore(
    (s) => s.deleteAllUserValidations
  );
  const deleteAllUserCampaigns = useCampaignStore(
    (s) => s.deleteAllUserCampaigns
  );

  // Modal states
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  // Password change state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  // Toast state
  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: "success" | "warning" | "error";
  }>({ visible: false, message: "", type: "success" });

  // Firebase test state
  const [isTestingFirebase, setIsTestingFirebase] = useState(false);

  const showToast = useCallback(
    (message: string, type: "success" | "warning" | "error" = "success") => {
      setToast({ visible: true, message, type });
    },
    []
  );

  const hideToast = useCallback(() => {
    setToast((prev) => ({ ...prev, visible: false }));
  }, []);

  // Handle Firebase test
  const handleFirebaseTest = useCallback(async () => {
    setIsTestingFirebase(true);
    try {
      const docId = await createWaitlist({
        title: "Test Waitlist",
        slug: "test-waitlist",
        status: "draft",
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast(`Firebase OK! Doc ID: ${docId.slice(0, 8)}...`, "success");
    } catch (e) {
      console.error("Firebase test error:", e);
      const errorMessage = e instanceof Error ? e.message : "Unknown error";
      showToast(`Firebase error: ${errorMessage}`, "error");
    } finally {
      setIsTestingFirebase(false);
    }
  }, [showToast]);

  // Handle logout
  const handleLogout = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    logout();
    navigation.reset({
      index: 0,
      routes: [{ name: "PagesList" }],
    });
  }, [logout, navigation]);

  // Handle account deletion
  const handleDeleteAccount = useCallback(async () => {
    if (!user?.id) return;

    if (deleteConfirmText.toLowerCase() !== "delete") {
      showToast("Please type DELETE to confirm", "error");
      return;
    }

    setIsDeleting(true);

    try {
      // 1. Delete all user pages
      await deleteAllUserPages(user.id);

      // 2. Delete all subscribers associated with user's pages
      await deleteAllUserSubscribers(user.id);

      // 3. Delete all validation responses
      await deleteAllUserValidations(user.id);

      // 4. Delete all campaigns
      await deleteAllUserCampaigns(user.id);

      // 5. Delete the user account
      const success = await deleteAccount();

      if (success) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setShowDeleteModal(false);
        // Logout and navigate to auth
        logout();
      } else {
        showToast("Failed to delete account. Please try again.", "error");
      }
    } catch (e) {
      console.error("Error deleting account:", e);
      showToast("An error occurred. Please try again.", "error");
    } finally {
      setIsDeleting(false);
    }
  }, [
    user?.id,
    deleteConfirmText,
    deleteAllUserPages,
    deleteAllUserSubscribers,
    deleteAllUserValidations,
    deleteAllUserCampaigns,
    deleteAccount,
    logout,
    showToast,
  ]);

  // Handle password change
  const handleChangePassword = useCallback(async () => {
    setPasswordError("");

    if (!currentPassword.trim()) {
      setPasswordError("Current password is required");
      return;
    }

    if (!newPassword.trim()) {
      setPasswordError("New password is required");
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError("New password must be at least 6 characters");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("Passwords do not match");
      return;
    }

    setIsChangingPassword(true);

    try {
      const success = await changePassword(currentPassword, newPassword);

      if (success) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        showToast("Password changed successfully", "success");
        setShowPasswordModal(false);
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        setPasswordError(error || "Failed to change password");
      }
    } catch {
      setPasswordError("An error occurred. Please try again.");
    } finally {
      setIsChangingPassword(false);
    }
  }, [
    currentPassword,
    newPassword,
    confirmPassword,
    changePassword,
    error,
    showToast,
  ]);

  return (
    <View className="flex-1 bg-neutral-50">
      {/* Header */}
      <View
        className="bg-white border-b border-neutral-100 px-4 pb-4"
        style={{ paddingTop: insets.top + 12 }}
      >
        <View className="flex-row items-center justify-between">
          <Pressable
            onPress={() => navigation.goBack()}
            className="flex-row items-center"
          >
            <Ionicons name="chevron-back" size={24} color="#525252" />
            <Text className="text-neutral-600 text-base ml-1">Back</Text>
          </Pressable>
          <Text className="text-lg font-semibold text-neutral-900">
            Profile
          </Text>
          <View className="w-16" />
        </View>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 py-6"
        showsVerticalScrollIndicator={false}
      >
        {/* Account Info Card */}
        <View className="bg-white rounded-xl p-5 mb-4">
          <View className="flex-row items-center mb-4">
            <View className="w-14 h-14 rounded-full bg-indigo-100 items-center justify-center">
              <Ionicons name="person" size={28} color="#6366F1" />
            </View>
            <View className="ml-4 flex-1">
              <Text className="text-xs text-neutral-500 uppercase tracking-wide">
                Email
              </Text>
              <Text
                className="text-base font-medium text-neutral-900 mt-0.5"
                numberOfLines={1}
              >
                {user?.email || "Not logged in"}
              </Text>
            </View>
          </View>

          <View className="h-px bg-neutral-100" />

          <View className="pt-4">
            <Text className="text-xs text-neutral-400">
              Account created{" "}
              {user?.createdAt
                ? new Date(user.createdAt).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })
                : "Unknown"}
            </Text>
          </View>
        </View>

        {/* Account Actions */}
        <Text className="text-xs font-semibold text-neutral-400 uppercase tracking-wide mb-3 px-1">
          Account Actions
        </Text>

        <View className="bg-white rounded-xl overflow-hidden mb-6">
          {/* Change Password */}
          <Pressable
            onPress={() => {
              clearError();
              setPasswordError("");
              setShowPasswordModal(true);
            }}
            className="flex-row items-center justify-between px-4 py-4 border-b border-neutral-100 active:bg-neutral-50"
          >
            <View className="flex-row items-center">
              <View className="w-9 h-9 rounded-lg bg-blue-50 items-center justify-center mr-3">
                <Ionicons name="key-outline" size={18} color="#3B82F6" />
              </View>
              <Text className="text-base text-neutral-900">Change Password</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
          </Pressable>

          {/* Log Out */}
          <Pressable
            onPress={handleLogout}
            className="flex-row items-center justify-between px-4 py-4 border-b border-neutral-100 active:bg-neutral-50"
          >
            <View className="flex-row items-center">
              <View className="w-9 h-9 rounded-lg bg-amber-50 items-center justify-center mr-3">
                <Ionicons name="log-out-outline" size={18} color="#D97706" />
              </View>
              <Text className="text-base text-neutral-900">Log Out</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
          </Pressable>

          {/* Firebase Test (Dev Only) */}
          <Pressable
            onPress={handleFirebaseTest}
            disabled={isTestingFirebase}
            className="flex-row items-center justify-between px-4 py-4 border-b border-neutral-100 active:bg-neutral-50"
            style={{ opacity: isTestingFirebase ? 0.6 : 1 }}
          >
            <View className="flex-row items-center">
              <View className="w-9 h-9 rounded-lg bg-green-50 items-center justify-center mr-3">
                {isTestingFirebase ? (
                  <ActivityIndicator size="small" color="#22C55E" />
                ) : (
                  <Ionicons name="server-outline" size={18} color="#22C55E" />
                )}
              </View>
              <Text className="text-base text-neutral-900">Firebase Test</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
          </Pressable>

          {/* Delete Account */}
          <Pressable
            onPress={() => {
              setDeleteConfirmText("");
              setShowDeleteModal(true);
            }}
            className="flex-row items-center justify-between px-4 py-4 active:bg-red-50"
          >
            <View className="flex-row items-center">
              <View className="w-9 h-9 rounded-lg bg-red-50 items-center justify-center mr-3">
                <Ionicons name="trash-outline" size={18} color="#EF4444" />
              </View>
              <Text className="text-base text-red-600">Delete Account</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#FCA5A5" />
          </Pressable>
        </View>

        {/* Info Section */}
        <View className="bg-neutral-100 rounded-xl p-4">
          <View className="flex-row items-start">
            <Ionicons
              name="information-circle-outline"
              size={18}
              color="#6B7280"
            />
            <Text className="text-sm text-neutral-600 ml-2 flex-1">
              Deleting your account will permanently remove all your data
              including pages, subscribers, analytics, and campaigns. This
              action cannot be undone.
            </Text>
          </View>
        </View>

        <View style={{ height: insets.bottom + 20 }} />
      </ScrollView>

      {/* Delete Account Modal */}
      <Modal
        visible={showDeleteModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDeleteModal(false)}
      >
        <View className="flex-1 bg-black/50 justify-center px-6">
          <View
            className="bg-white rounded-2xl overflow-hidden"
            style={{ maxHeight: "80%" }}
          >
            {/* Modal Header */}
            <View className="bg-red-50 px-6 py-5">
              <View className="flex-row items-center">
                <View className="w-12 h-12 rounded-full bg-red-100 items-center justify-center">
                  <Ionicons name="warning" size={24} color="#EF4444" />
                </View>
                <View className="ml-4 flex-1">
                  <Text className="text-lg font-bold text-red-800">
                    Delete Account
                  </Text>
                  <Text className="text-sm text-red-600 mt-0.5">
                    This action is permanent
                  </Text>
                </View>
              </View>
            </View>

            {/* Modal Content */}
            <View className="px-6 py-5">
              <Text className="text-base text-neutral-700 mb-4">
                This will permanently delete your account and all associated
                data:
              </Text>

              <View className="bg-neutral-50 rounded-xl p-4 mb-4">
                <View className="flex-row items-center mb-2">
                  <Ionicons name="close-circle" size={16} color="#EF4444" />
                  <Text className="text-sm text-neutral-700 ml-2">
                    Your user account
                  </Text>
                </View>
                <View className="flex-row items-center mb-2">
                  <Ionicons name="close-circle" size={16} color="#EF4444" />
                  <Text className="text-sm text-neutral-700 ml-2">
                    All pages you created
                  </Text>
                </View>
                <View className="flex-row items-center mb-2">
                  <Ionicons name="close-circle" size={16} color="#EF4444" />
                  <Text className="text-sm text-neutral-700 ml-2">
                    All subscriber data
                  </Text>
                </View>
                <View className="flex-row items-center mb-2">
                  <Ionicons name="close-circle" size={16} color="#EF4444" />
                  <Text className="text-sm text-neutral-700 ml-2">
                    All analytics data
                  </Text>
                </View>
                <View className="flex-row items-center">
                  <Ionicons name="close-circle" size={16} color="#EF4444" />
                  <Text className="text-sm text-neutral-700 ml-2">
                    All test mode data
                  </Text>
                </View>
              </View>

              <Text className="text-sm text-neutral-600 mb-2">
                Type <Text className="font-bold">DELETE</Text> to confirm:
              </Text>
              <TextInput
                className="bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-3 text-base text-neutral-900"
                placeholder="Type DELETE"
                placeholderTextColor="#9CA3AF"
                value={deleteConfirmText}
                onChangeText={setDeleteConfirmText}
                autoCapitalize="characters"
                autoCorrect={false}
              />
            </View>

            {/* Modal Actions */}
            <View className="flex-row px-6 pb-6 gap-3">
              <Pressable
                onPress={() => setShowDeleteModal(false)}
                className="flex-1 bg-neutral-100 rounded-xl py-3.5 active:bg-neutral-200"
                disabled={isDeleting}
              >
                <Text className="text-neutral-700 font-semibold text-center">
                  Cancel
                </Text>
              </Pressable>
              <Pressable
                onPress={handleDeleteAccount}
                className="flex-1 bg-red-600 rounded-xl py-3.5 active:bg-red-700"
                disabled={
                  isDeleting || deleteConfirmText.toLowerCase() !== "delete"
                }
                style={{
                  opacity:
                    isDeleting || deleteConfirmText.toLowerCase() !== "delete"
                      ? 0.5
                      : 1,
                }}
              >
                {isDeleting ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text className="text-white font-semibold text-center">
                    Delete Forever
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Change Password Modal */}
      <Modal
        visible={showPasswordModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowPasswordModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          className="flex-1 bg-black/50 justify-center px-6"
        >
          <View
            className="bg-white rounded-2xl overflow-hidden"
            style={{ maxHeight: "80%" }}
          >
            {/* Modal Header */}
            <View className="bg-blue-50 px-6 py-5">
              <View className="flex-row items-center">
                <View className="w-12 h-12 rounded-full bg-blue-100 items-center justify-center">
                  <Ionicons name="key" size={24} color="#3B82F6" />
                </View>
                <View className="ml-4 flex-1">
                  <Text className="text-lg font-bold text-blue-800">
                    Change Password
                  </Text>
                  <Text className="text-sm text-blue-600 mt-0.5">
                    Update your account password
                  </Text>
                </View>
              </View>
            </View>

            {/* Modal Content */}
            <ScrollView className="px-6 py-5">
              {passwordError ? (
                <View className="bg-red-50 rounded-xl p-3 mb-4">
                  <Text className="text-red-600 text-sm">{passwordError}</Text>
                </View>
              ) : null}

              <View className="mb-4">
                <Text className="text-sm font-medium text-neutral-700 mb-1.5">
                  Current Password
                </Text>
                <TextInput
                  className="bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-3 text-base text-neutral-900"
                  placeholder="Enter current password"
                  placeholderTextColor="#9CA3AF"
                  value={currentPassword}
                  onChangeText={setCurrentPassword}
                  secureTextEntry
                  autoCapitalize="none"
                />
              </View>

              <View className="mb-4">
                <Text className="text-sm font-medium text-neutral-700 mb-1.5">
                  New Password
                </Text>
                <TextInput
                  className="bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-3 text-base text-neutral-900"
                  placeholder="Enter new password (min 6 characters)"
                  placeholderTextColor="#9CA3AF"
                  value={newPassword}
                  onChangeText={setNewPassword}
                  secureTextEntry
                  autoCapitalize="none"
                />
              </View>

              <View className="mb-4">
                <Text className="text-sm font-medium text-neutral-700 mb-1.5">
                  Confirm New Password
                </Text>
                <TextInput
                  className="bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-3 text-base text-neutral-900"
                  placeholder="Confirm new password"
                  placeholderTextColor="#9CA3AF"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry
                  autoCapitalize="none"
                />
              </View>
            </ScrollView>

            {/* Modal Actions */}
            <View className="flex-row px-6 pb-6 gap-3">
              <Pressable
                onPress={() => {
                  setShowPasswordModal(false);
                  setCurrentPassword("");
                  setNewPassword("");
                  setConfirmPassword("");
                  setPasswordError("");
                }}
                className="flex-1 bg-neutral-100 rounded-xl py-3.5 active:bg-neutral-200"
                disabled={isChangingPassword}
              >
                <Text className="text-neutral-700 font-semibold text-center">
                  Cancel
                </Text>
              </Pressable>
              <Pressable
                onPress={handleChangePassword}
                className="flex-1 bg-blue-600 rounded-xl py-3.5 active:bg-blue-700"
                disabled={isChangingPassword}
                style={{ opacity: isChangingPassword ? 0.5 : 1 }}
              >
                {isChangingPassword ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text className="text-white font-semibold text-center">
                    Change Password
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Toast */}
      <Toast
        message={toast.message}
        visible={toast.visible}
        onHide={hideToast}
        type={toast.type}
      />
    </View>
  );
}
