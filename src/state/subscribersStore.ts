// Subscribers Store - Manages waitlist subscribers data
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Subscriber, Message, MessageFormData } from "../types/models";
import { v4 as uuidv4 } from "uuid";
import usePagesStore from "./pagesStore";

interface SubscribersState {
  subscribers: Subscriber[];
  messages: Message[];
  isLoading: boolean;
  isSending: boolean;
  error: string | null;
}

interface SubscribersActions {
  getSubscribersByPageId: (pageId: string) => Subscriber[];
  getMessagesByPageId: (pageId: string) => Message[];
  addSubscriber: (pageId: string, email: string, name?: string, phone?: string) => Promise<boolean>;
  sendMessage: (pageId: string, data: MessageFormData) => Promise<{ success: boolean; sent?: number; error?: string }>;
  clearError: () => void;
}

type SubscribersStore = SubscribersState & SubscribersActions;

const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

const useSubscribersStore = create<SubscribersStore>()(
  persist(
    (set, get) => ({
      subscribers: [],
      messages: [],
      isLoading: false,
      isSending: false,
      error: null,

      getSubscribersByPageId: (pageId: string) => {
        return get().subscribers
          .filter(s => s.pageId === pageId)
          .sort((a, b) => b.createdAt - a.createdAt);
      },

      getMessagesByPageId: (pageId: string) => {
        return get().messages
          .filter(m => m.pageId === pageId)
          .sort((a, b) => b.sentAt - a.sentAt);
      },

      addSubscriber: async (pageId: string, email: string, name?: string, phone?: string) => {
        set({ isLoading: true, error: null });

        const normalizedEmail = email.toLowerCase().trim();

        if (!isValidEmail(normalizedEmail)) {
          set({ isLoading: false, error: "Please enter a valid email address" });
          return false;
        }

        // Check for duplicate
        const existingSubscriber = get().subscribers.find(
          s => s.pageId === pageId && s.email === normalizedEmail
        );

        if (existingSubscriber) {
          // Idempotent - treat as success but don't create duplicate
          set({ isLoading: false, error: null });
          return true;
        }

        const newSubscriber: Subscriber = {
          id: uuidv4(),
          pageId,
          email: normalizedEmail,
          createdAt: Date.now(),
          name: name?.trim() || undefined,
          phone: phone?.trim() || undefined,
        };

        set(state => ({
          subscribers: [...state.subscribers, newSubscriber],
          isLoading: false,
          error: null,
        }));

        // Increment subscriber count on page
        usePagesStore.getState().incrementSubscriberCount(pageId);

        return true;
      },

      sendMessage: async (pageId: string, data: MessageFormData) => {
        set({ isSending: true, error: null });

        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, 1000));

        const pageSubscribers = get().getSubscribersByPageId(pageId);

        if (pageSubscribers.length === 0) {
          set({ isSending: false, error: "No subscribers to send message to" });
          return { success: false, error: "No subscribers to send message to" };
        }

        // In a real app, this would call a Cloud Function to send via SendGrid
        // For now, we just record the message
        const newMessage: Message = {
          id: uuidv4(),
          pageId,
          subject: data.subject,
          body: data.body,
          sentAt: Date.now(),
          subscriberCount: pageSubscribers.length,
        };

        set(state => ({
          messages: [...state.messages, newMessage],
          isSending: false,
          error: null,
        }));

        return { success: true, sent: pageSubscribers.length };
      },

      clearError: () => {
        set({ error: null });
      },
    }),
    {
      name: "waitlist-subscribers",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ subscribers: state.subscribers, messages: state.messages }),
    }
  )
);

export default useSubscribersStore;
