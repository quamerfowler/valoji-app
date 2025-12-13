// Auth Store - Manages user authentication state
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { User } from "../types/models";
import { v4 as uuidv4 } from "uuid";

interface AuthState {
  user: User | null;
  isLoading: boolean;
  error: string | null;
}

interface AuthActions {
  login: (email: string, password: string) => Promise<boolean>;
  signup: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  clearError: () => void;
  changePassword: (currentPassword: string, newPassword: string) => Promise<boolean>;
  deleteAccount: () => Promise<boolean>;
}

type AuthStore = AuthState & AuthActions;

// Simple password storage (for demo - in production use Firebase Auth)
interface StoredCredentials {
  [email: string]: {
    password: string;
    userId: string;
  };
}

let credentials: StoredCredentials = {};

const loadCredentials = async () => {
  try {
    const stored = await AsyncStorage.getItem("waitlist-credentials");
    if (stored) {
      credentials = JSON.parse(stored);
    }
  } catch (e) {
    console.error("Failed to load credentials:", e);
  }
};

const saveCredentials = async () => {
  try {
    await AsyncStorage.setItem("waitlist-credentials", JSON.stringify(credentials));
  } catch (e) {
    console.error("Failed to save credentials:", e);
  }
};

// Load credentials on init
loadCredentials();

const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      user: null,
      isLoading: false,
      error: null,

      login: async (email: string, password: string) => {
        set({ isLoading: true, error: null });

        await loadCredentials();

        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, 500));

        const normalizedEmail = email.toLowerCase().trim();

        if (!credentials[normalizedEmail]) {
          set({ isLoading: false, error: "No account found with this email" });
          return false;
        }

        if (credentials[normalizedEmail].password !== password) {
          set({ isLoading: false, error: "Incorrect password" });
          return false;
        }

        const user: User = {
          id: credentials[normalizedEmail].userId,
          email: normalizedEmail,
          createdAt: Date.now(),
        };

        set({ user, isLoading: false, error: null });
        return true;
      },

      signup: async (email: string, password: string) => {
        set({ isLoading: true, error: null });

        await loadCredentials();

        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, 500));

        const normalizedEmail = email.toLowerCase().trim();

        if (credentials[normalizedEmail]) {
          set({ isLoading: false, error: "An account with this email already exists" });
          return false;
        }

        if (password.length < 6) {
          set({ isLoading: false, error: "Password must be at least 6 characters" });
          return false;
        }

        const userId = uuidv4();
        credentials[normalizedEmail] = {
          password,
          userId,
        };

        await saveCredentials();

        const user: User = {
          id: userId,
          email: normalizedEmail,
          createdAt: Date.now(),
        };

        set({ user, isLoading: false, error: null });
        return true;
      },

      logout: () => {
        set({ user: null, error: null });
      },

      clearError: () => {
        set({ error: null });
      },

      changePassword: async (currentPassword: string, newPassword: string) => {
        set({ isLoading: true, error: null });

        const user = get().user;
        if (!user) {
          set({ isLoading: false, error: "Not logged in" });
          return false;
        }

        await loadCredentials();

        const normalizedEmail = user.email.toLowerCase().trim();

        if (!credentials[normalizedEmail]) {
          set({ isLoading: false, error: "Account not found" });
          return false;
        }

        if (credentials[normalizedEmail].password !== currentPassword) {
          set({ isLoading: false, error: "Current password is incorrect" });
          return false;
        }

        if (newPassword.length < 6) {
          set({ isLoading: false, error: "New password must be at least 6 characters" });
          return false;
        }

        // Update password
        credentials[normalizedEmail].password = newPassword;
        await saveCredentials();

        set({ isLoading: false, error: null });
        return true;
      },

      deleteAccount: async () => {
        set({ isLoading: true, error: null });

        const user = get().user;
        if (!user) {
          set({ isLoading: false, error: "Not logged in" });
          return false;
        }

        await loadCredentials();

        const normalizedEmail = user.email.toLowerCase().trim();

        // Delete credentials
        if (credentials[normalizedEmail]) {
          delete credentials[normalizedEmail];
          await saveCredentials();
        }

        // Clear user state
        set({ user: null, isLoading: false, error: null });
        return true;
      },
    }),
    {
      name: "waitlist-auth",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ user: state.user }),
    }
  )
);

export default useAuthStore;
