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
  getSubscribersByPageId: (pageId: string, excludeTest?: boolean) => Subscriber[];
  getRealSubscribersByPageId: (pageId: string) => Subscriber[];
  getTestSubscribersByPageId: (pageId: string) => Subscriber[];
  getMessagesByPageId: (pageId: string) => Message[];
  addSubscriber: (pageId: string, email: string, name?: string, phone?: string, isTest?: boolean) => Promise<{ success: boolean; subscriberId?: string }>;
  deleteSubscriber: (subscriberId: string) => void;
  deleteAllTestSubscribers: (pageId: string) => void;
  deleteAllUserSubscribers: (ownerId: string) => Promise<void>;
  deleteAllPageData: (pageId: string) => void;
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

      getSubscribersByPageId: (pageId: string, excludeTest: boolean = false) => {
        return get().subscribers
          .filter(s => s.pageId === pageId && (!excludeTest || !s.isTest))
          .sort((a, b) => b.createdAt - a.createdAt);
      },

      getRealSubscribersByPageId: (pageId: string) => {
        return get().subscribers
          .filter(s => s.pageId === pageId && !s.isTest)
          .sort((a, b) => b.createdAt - a.createdAt);
      },

      getTestSubscribersByPageId: (pageId: string) => {
        return get().subscribers
          .filter(s => s.pageId === pageId && s.isTest === true)
          .sort((a, b) => b.createdAt - a.createdAt);
      },

      getMessagesByPageId: (pageId: string) => {
        return get().messages
          .filter(m => m.pageId === pageId)
          .sort((a, b) => b.sentAt - a.sentAt);
      },

      addSubscriber: async (pageId: string, email: string, name?: string, phone?: string, isTest: boolean = false) => {
        set({ isLoading: true, error: null });

        const normalizedEmail = email.toLowerCase().trim();

        if (!isValidEmail(normalizedEmail)) {
          set({ isLoading: false, error: "Please enter a valid email address" });
          return { success: false };
        }

        // Check for duplicate (only among same isTest type)
        const existingSubscriber = get().subscribers.find(
          s => s.pageId === pageId && s.email === normalizedEmail && s.isTest === isTest
        );

        if (existingSubscriber) {
          // Idempotent - treat as success but don't create duplicate
          set({ isLoading: false, error: null });
          return { success: true, subscriberId: existingSubscriber.id };
        }

        const subscriberId = uuidv4();
        const newSubscriber: Subscriber = {
          id: subscriberId,
          pageId,
          email: normalizedEmail,
          createdAt: Date.now(),
          name: name?.trim() || undefined,
          phone: phone?.trim() || undefined,
          isTest,
        };

        set(state => ({
          subscribers: [...state.subscribers, newSubscriber],
          isLoading: false,
          error: null,
        }));

        // Only increment subscriber count for real submissions
        if (!isTest) {
          usePagesStore.getState().incrementSubscriberCount(pageId);
        }

        return { success: true, subscriberId };
      },

      deleteSubscriber: (subscriberId: string) => {
        set(state => ({
          subscribers: state.subscribers.filter(s => s.id !== subscriberId),
        }));
      },

      deleteAllTestSubscribers: (pageId: string) => {
        set(state => ({
          subscribers: state.subscribers.filter(s => !(s.pageId === pageId && s.isTest)),
        }));
      },

      deleteAllUserSubscribers: async (ownerId: string) => {
        // Get all page IDs owned by this user from pagesStore
        const userPageIds = usePagesStore.getState().pages
          .filter(p => p.ownerId === ownerId)
          .map(p => p.id);

        set(state => ({
          subscribers: state.subscribers.filter(s => !userPageIds.includes(s.pageId)),
          messages: state.messages.filter(m => !userPageIds.includes(m.pageId)),
        }));
      },

      deleteAllPageData: (pageId: string) => {
        set(state => ({
          subscribers: state.subscribers.filter(s => s.pageId !== pageId),
          messages: state.messages.filter(m => m.pageId !== pageId),
        }));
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
