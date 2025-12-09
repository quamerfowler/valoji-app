import React, { useCallback } from "react";
import { View, Text, ScrollView, Pressable, Alert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { MainStackParamList } from "../../types/models";
import useAuthStore from "../../state/authStore";
import usePagesStore from "../../state/pagesStore";
import PageListItem from "../../components/PageListItem";
import EmptyState from "../../components/EmptyState";

type PagesListScreenProps = {
  navigation: NativeStackNavigationProp<MainStackParamList, "PagesList">;
};

const BASE_URL = "yourapp.com";

export default function PagesListScreen({ navigation }: PagesListScreenProps) {
  const insets = useSafeAreaInsets();

  const userId = useAuthStore(s => s.user?.id);
  const userEmail = useAuthStore(s => s.user?.email);
  const logout = useAuthStore(s => s.logout);

  const pages = usePagesStore(s => s.pages);
  const userPages = pages.filter(p => p.ownerId === userId).sort((a, b) => b.updatedAt - a.updatedAt);

  const handleCopyLink = useCallback(async (slug: string) => {
    const url = `https://${BASE_URL}/p/${slug}`;
    await Clipboard.setStringAsync(url);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, []);

  const handleLogout = () => {
    Alert.alert(
      "Sign Out",
      "Are you sure you want to sign out?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Sign Out", style: "destructive", onPress: logout },
      ]
    );
  };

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
              onPress={() => navigation.navigate("PageEditor", {})}
              className="flex-row items-center bg-indigo-600 px-4 py-2.5 rounded-xl active:bg-indigo-700"
            >
              <Ionicons name="add" size={18} color="#FFFFFF" />
              <Text className="text-white font-semibold ml-1">New</Text>
            </Pressable>
            <Pressable
              onPress={handleLogout}
              className="bg-neutral-100 p-2.5 rounded-xl active:bg-neutral-200"
            >
              <Ionicons name="log-out-outline" size={20} color="#525252" />
            </Pressable>
          </View>
        </View>
      </View>

      {/* Content */}
      {userPages.length === 0 ? (
        <EmptyState
          icon="albums-outline"
          title="No landing pages yet"
          description="Create your first waitlist landing page and start collecting emails"
          actionLabel="Create Page"
          onAction={() => navigation.navigate("PageEditor", {})}
        />
      ) : (
        <ScrollView
          className="flex-1"
          contentContainerClassName="px-4 py-4"
          showsVerticalScrollIndicator={false}
        >
          {userPages.map((page) => (
            <PageListItem
              key={page.id}
              page={page}
              baseUrl={BASE_URL}
              onPress={() => navigation.navigate("SubscribersMessaging", { pageId: page.id })}
              onEdit={() => navigation.navigate("PageEditor", { pageId: page.id })}
              onCopyLink={() => handleCopyLink(page.slug)}
            />
          ))}

          {/* Bottom padding for FAB area */}
          <View className="h-6" />
        </ScrollView>
      )}
    </View>
  );
}
