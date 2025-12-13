// Validation Store - Manages VALOJI demand validation data
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  ValidationResponse,
  PageAnalytics,
  AudienceType,
  PainLevel,
  IntentLevel,
} from "../types/models";
import { v4 as uuidv4 } from "uuid";

// ============================================
// Validation Thresholds (Risk Assessment)
// ============================================

export const VALIDATION_THRESHOLDS = {
  activeProblem: 0.4, // 40% must have active problem
  highPain: 0.25, // 25% must have high pain
  willingToPay: 0.05, // 5% must be willing to pay
};

export type ValidationVerdict = "LOW_RISK" | "HIGH_RISK" | "MEDIUM_RISK";

// ============================================
// State Types
// ============================================

interface ValidationState {
  validationResponses: ValidationResponse[];
  pageAnalytics: PageAnalytics[];
  isLoading: boolean;
  error: string | null;
}

interface ValidationActions {
  // Response management
  getResponsesByPageId: (pageId: string) => ValidationResponse[];
  getCompletedResponsesByPageId: (pageId: string) => ValidationResponse[];
  addValidationResponse: (
    pageId: string,
    subscriberId: string,
    data: Omit<ValidationResponse, "id" | "subscriberId" | "pageId" | "createdAt" | "completedAt">
  ) => ValidationResponse;
  startValidation: (pageId: string, subscriberId: string) => string;
  completeValidation: (
    responseId: string,
    data: Omit<ValidationResponse, "id" | "subscriberId" | "pageId" | "createdAt" | "completedAt">
  ) => void;

  // Analytics management
  getPageAnalytics: (pageId: string) => PageAnalytics;
  incrementVisitors: (pageId: string) => void;
  incrementDemandCheckStarted: (pageId: string) => void;

  // Demand signals calculation (all calculated from total signups)
  getDemandSignals: (pageId: string, totalSignups: number) => DemandSignals;
  getValidationVerdict: (signals: DemandSignals) => ValidationVerdict;

  // User data deletion
  deleteAllUserValidations: (ownerId: string) => Promise<void>;

  clearError: () => void;
}

export interface DemandSignals {
  // Funnel counts
  visitors: number;
  signups: number;
  demandCheckStarted: number;
  demandCheckCompleted: number;

  // Audience breakdown (counts)
  audienceBreakdown: Record<AudienceType, number>;

  // Signal counts (raw numbers)
  activeProblemCount: number;
  highPainCount: number;
  activelyLookingCount: number;
  triedBeforeCount: number;
  wantsEarlyAccessCount: number;
  willingToPayCount: number;

  // Signal percentages (calculated from total signups)
  activeProblemPercent: number;
  highPainPercent: number;
  activelyLookingPercent: number;
  triedBeforePercent: number;
  wantsEarlyAccessPercent: number;
  willingToPayPercent: number;
}

type ValidationStore = ValidationState & ValidationActions;

// ============================================
// Store Definition
// ============================================

const useValidationStore = create<ValidationStore>()(
  persist(
    (set, get) => ({
      validationResponses: [],
      pageAnalytics: [],
      isLoading: false,
      error: null,

      getResponsesByPageId: (pageId: string) => {
        return get().validationResponses.filter((r) => r.pageId === pageId);
      },

      getCompletedResponsesByPageId: (pageId: string) => {
        return get().validationResponses.filter(
          (r) => r.pageId === pageId && r.completedAt !== undefined
        );
      },

      addValidationResponse: (pageId, subscriberId, data) => {
        const now = Date.now();
        const newResponse: ValidationResponse = {
          id: uuidv4(),
          subscriberId,
          pageId,
          createdAt: now,
          completedAt: now,
          ...data,
        };

        set((state) => ({
          validationResponses: [...state.validationResponses, newResponse],
        }));

        return newResponse;
      },

      startValidation: (pageId, subscriberId) => {
        const responseId = uuidv4();
        const now = Date.now();

        // Create a partial response (started but not completed)
        const partialResponse: ValidationResponse = {
          id: responseId,
          subscriberId,
          pageId,
          createdAt: now,
          // Default values - will be updated on completion
          audienceType: "other",
          hasActiveProblem: false,
          painLevel: "low",
          isActivelyLooking: false,
          hasTriedBefore: false,
          intentLevel: "browse",
          willingToPay: false,
        };

        set((state) => ({
          validationResponses: [...state.validationResponses, partialResponse],
        }));

        // Increment demand check started
        get().incrementDemandCheckStarted(pageId);

        return responseId;
      },

      completeValidation: (responseId, data) => {
        const now = Date.now();

        set((state) => ({
          validationResponses: state.validationResponses.map((r) =>
            r.id === responseId
              ? {
                  ...r,
                  ...data,
                  completedAt: now,
                }
              : r
          ),
        }));
      },

      getPageAnalytics: (pageId: string) => {
        const existing = get().pageAnalytics.find((a) => a.pageId === pageId);
        if (existing) return existing;

        // Return default analytics
        return {
          pageId,
          visitors: 0,
          signups: 0,
          demandCheckStarted: 0,
          demandCheckCompleted: 0,
        };
      },

      incrementVisitors: (pageId: string) => {
        set((state) => {
          const existing = state.pageAnalytics.find((a) => a.pageId === pageId);
          if (existing) {
            return {
              pageAnalytics: state.pageAnalytics.map((a) =>
                a.pageId === pageId ? { ...a, visitors: a.visitors + 1 } : a
              ),
            };
          }
          return {
            pageAnalytics: [
              ...state.pageAnalytics,
              {
                pageId,
                visitors: 1,
                signups: 0,
                demandCheckStarted: 0,
                demandCheckCompleted: 0,
              },
            ],
          };
        });
      },

      incrementDemandCheckStarted: (pageId: string) => {
        set((state) => {
          const existing = state.pageAnalytics.find((a) => a.pageId === pageId);
          if (existing) {
            return {
              pageAnalytics: state.pageAnalytics.map((a) =>
                a.pageId === pageId
                  ? { ...a, demandCheckStarted: a.demandCheckStarted + 1 }
                  : a
              ),
            };
          }
          return {
            pageAnalytics: [
              ...state.pageAnalytics,
              {
                pageId,
                visitors: 0,
                signups: 0,
                demandCheckStarted: 1,
                demandCheckCompleted: 0,
              },
            ],
          };
        });
      },

      getDemandSignals: (pageId: string, totalSignups: number): DemandSignals => {
        const analytics = get().getPageAnalytics(pageId);
        const completedResponses = get().getCompletedResponsesByPageId(pageId);

        // Count audience breakdown
        const audienceBreakdown: Record<AudienceType, number> = {
          founder: 0,
          creator: 0,
          student: 0,
          parent: 0,
          professional: 0,
          freelancer: 0,
          other: 0,
        };

        completedResponses.forEach((r) => {
          audienceBreakdown[r.audienceType]++;
        });

        // Count demand signals
        const activeProblemCount = completedResponses.filter(
          (r) => r.hasActiveProblem
        ).length;
        const highPainCount = completedResponses.filter(
          (r) => r.painLevel === "high"
        ).length;
        const activelyLookingCount = completedResponses.filter(
          (r) => r.isActivelyLooking
        ).length;
        const triedBeforeCount = completedResponses.filter(
          (r) => r.hasTriedBefore
        ).length;
        const wantsEarlyAccessCount = completedResponses.filter(
          (r) => r.intentLevel === "early_access"
        ).length;
        const willingToPayCount = completedResponses.filter(
          (r) => r.willingToPay
        ).length;

        // Calculate percentages from TOTAL SIGNUPS (critical for VALOJI)
        const safeTotal = totalSignups > 0 ? totalSignups : 1;

        return {
          visitors: analytics.visitors,
          signups: totalSignups,
          demandCheckStarted: analytics.demandCheckStarted,
          demandCheckCompleted: completedResponses.length,

          audienceBreakdown,

          activeProblemCount,
          highPainCount,
          activelyLookingCount,
          triedBeforeCount,
          wantsEarlyAccessCount,
          willingToPayCount,

          // All percentages calculated from TOTAL SIGNUPS
          activeProblemPercent: (activeProblemCount / safeTotal) * 100,
          highPainPercent: (highPainCount / safeTotal) * 100,
          activelyLookingPercent: (activelyLookingCount / safeTotal) * 100,
          triedBeforePercent: (triedBeforeCount / safeTotal) * 100,
          wantsEarlyAccessPercent: (wantsEarlyAccessCount / safeTotal) * 100,
          willingToPayPercent: (willingToPayCount / safeTotal) * 100,
        };
      },

      getValidationVerdict: (signals: DemandSignals): ValidationVerdict => {
        const activeProblemPass =
          signals.activeProblemPercent >= VALIDATION_THRESHOLDS.activeProblem * 100;
        const highPainPass =
          signals.highPainPercent >= VALIDATION_THRESHOLDS.highPain * 100;
        const willingToPayPass =
          signals.willingToPayPercent >= VALIDATION_THRESHOLDS.willingToPay * 100;

        // Risk assessment logic:
        // - If all three pass → LOW_RISK
        // - If willingness to pay fails → HIGH_RISK
        // - If willingness to pay passes but others fail → MEDIUM_RISK

        if (!willingToPayPass) {
          return "HIGH_RISK";
        }

        if (activeProblemPass && highPainPass && willingToPayPass) {
          return "LOW_RISK";
        }

        return "MEDIUM_RISK";
      },

      deleteAllUserValidations: async (ownerId: string) => {
        // Get all page IDs owned by this user from pagesStore
        const usePagesStore = (await import("./pagesStore")).default;
        const userPageIds = usePagesStore.getState().pages
          .filter(p => p.ownerId === ownerId)
          .map(p => p.id);

        set(state => ({
          validationResponses: state.validationResponses.filter(r => !userPageIds.includes(r.pageId)),
          pageAnalytics: state.pageAnalytics.filter(a => !userPageIds.includes(a.pageId)),
        }));
      },

      clearError: () => {
        set({ error: null });
      },
    }),
    {
      name: "valoji-validation",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        validationResponses: state.validationResponses,
        pageAnalytics: state.pageAnalytics,
      }),
    }
  )
);

export default useValidationStore;
