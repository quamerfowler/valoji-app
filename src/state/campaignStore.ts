/**
 * Campaign Store - Manages email campaigns and batched sending
 *
 * This store handles:
 * - Creating campaigns with batched recipients
 * - Processing batches in the background
 * - Tracking progress and status
 * - Rate limiting per user
 */

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { v4 as uuidv4 } from "uuid";
import {
  Campaign,
  CampaignBatch,
  CampaignRecipient,
  CreateCampaignInput,
  CampaignStatus,
  BatchStatus,
  UserDailyEmailUsage,
  Subscriber,
} from "../types/models";
import {
  getEmailProvider,
  buildEmailContent,
  EmailContent,
} from "../api/email-provider";

// ============================================
// Constants
// ============================================

const BATCH_SIZE = 50; // Recipients per batch
const MAX_EMAILS_PER_DAY_PER_USER = 10000; // Daily limit per user
const MAX_BODY_LENGTH = 8000; // Max characters for email body
const MAX_BATCHES_PER_RUN = 20; // Batches to process per worker run
const MAX_RETRY_COUNT = 3; // Max retries for failed batches
const WORKER_INTERVAL_MS = 2000; // How often the worker runs (2 seconds)

// ============================================
// State Types
// ============================================

interface CampaignState {
  campaigns: Campaign[];
  batches: CampaignBatch[];
  dailyUsage: UserDailyEmailUsage[];
  isCreating: boolean;
  isWorkerRunning: boolean;
  error: string | null;
}

interface CampaignActions {
  // Campaign CRUD
  createCampaign: (
    input: CreateCampaignInput,
    subscribers: Subscriber[]
  ) => Promise<{ success: boolean; campaignId?: string; error?: string }>;
  getCampaignById: (campaignId: string) => Campaign | undefined;
  getCampaignsByWaitlistId: (waitlistId: string) => Campaign[];
  getCampaignsByOwnerId: (ownerId: string) => Campaign[];
  cancelCampaign: (campaignId: string) => void;
  deleteAllUserCampaigns: (ownerId: string) => Promise<void>;

  // Batch management
  getBatchesByCampaignId: (campaignId: string) => CampaignBatch[];
  getNextPendingBatch: (campaignId: string) => CampaignBatch | undefined;

  // Worker controls
  startWorker: () => void;
  stopWorker: () => void;
  processBatches: () => Promise<void>;

  // Rate limiting
  checkDailyLimit: (ownerId: string, emailCount: number) => boolean;
  getDailyUsage: (ownerId: string) => number;
  incrementDailyUsage: (ownerId: string, count: number) => void;

  // Internal updates
  updateCampaign: (campaignId: string, updates: Partial<Campaign>) => void;
  updateBatch: (batchId: string, updates: Partial<CampaignBatch>) => void;
  clearError: () => void;
}

type CampaignStore = CampaignState & CampaignActions;

// ============================================
// Helper Functions
// ============================================

/**
 * Split subscribers into chunks of specified size
 */
function chunkArray<T>(array: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
}

/**
 * Get today's date string in YYYY-MM-DD format
 */
function getTodayDateString(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

/**
 * Convert subscriber to campaign recipient
 */
function subscriberToRecipient(subscriber: Subscriber): CampaignRecipient {
  return {
    id: subscriber.id,
    email: subscriber.email,
    name: subscriber.name,
  };
}

// ============================================
// Worker Instance (module-level)
// ============================================

let workerIntervalId: ReturnType<typeof setInterval> | null = null;

// ============================================
// Store Definition
// ============================================

const useCampaignStore = create<CampaignStore>()(
  persist(
    (set, get) => ({
      // Initial state
      campaigns: [],
      batches: [],
      dailyUsage: [],
      isCreating: false,
      isWorkerRunning: false,
      error: null,

      // ============================================
      // Campaign CRUD
      // ============================================

      createCampaign: async (input, subscribers) => {
        set({ isCreating: true, error: null });

        // Validation
        if (!input.subject.trim()) {
          set({ isCreating: false, error: "Subject is required" });
          return { success: false, error: "Subject is required" };
        }

        if (!input.body.trim()) {
          set({ isCreating: false, error: "Message body is required" });
          return { success: false, error: "Message body is required" };
        }

        if (input.body.length > MAX_BODY_LENGTH) {
          const error = `Message body exceeds ${MAX_BODY_LENGTH} characters`;
          set({ isCreating: false, error });
          return { success: false, error };
        }

        if (subscribers.length === 0) {
          set({ isCreating: false, error: "No subscribers to send to" });
          return { success: false, error: "No subscribers to send to" };
        }

        // Check daily limit
        if (!get().checkDailyLimit(input.ownerId, subscribers.length)) {
          const currentUsage = get().getDailyUsage(input.ownerId);
          const remaining = MAX_EMAILS_PER_DAY_PER_USER - currentUsage;
          const error = `Daily email limit reached. You can send ${remaining} more emails today. Try again tomorrow or upgrade your plan.`;
          set({ isCreating: false, error });
          return { success: false, error };
        }

        const now = Date.now();
        const campaignId = uuidv4();

        // Create campaign
        const campaign: Campaign = {
          id: campaignId,
          ownerId: input.ownerId,
          waitlistId: input.waitlistId,
          subject: input.subject.trim(),
          body: input.body.trim(),
          heroImageUrl: input.heroImageUrl,
          createdAt: now,
          createdBy: input.ownerId,
          status: "queued",
          totalRecipients: subscribers.length,
          sentCount: 0,
          failedCount: 0,
          batchSize: BATCH_SIZE,
          replyToEmail: input.replyToEmail,
          fromDisplayName: input.fromDisplayName,
        };

        // Convert subscribers to recipients and chunk into batches
        const recipients = subscribers.map(subscriberToRecipient);
        const recipientChunks = chunkArray(recipients, BATCH_SIZE);

        // Create batches
        const newBatches: CampaignBatch[] = recipientChunks.map((chunk, index) => ({
          id: uuidv4(),
          campaignId,
          ownerId: input.ownerId,
          waitlistId: input.waitlistId,
          batchIndex: index,
          recipients: chunk,
          status: "pending" as BatchStatus,
          createdAt: now,
          retryCount: 0,
        }));

        // Update state
        set(state => ({
          campaigns: [...state.campaigns, campaign],
          batches: [...state.batches, ...newBatches],
          isCreating: false,
          error: null,
        }));

        // Start the worker if not already running
        get().startWorker();

        return { success: true, campaignId };
      },

      getCampaignById: (campaignId) => {
        return get().campaigns.find(c => c.id === campaignId);
      },

      getCampaignsByWaitlistId: (waitlistId) => {
        return get()
          .campaigns.filter(c => c.waitlistId === waitlistId)
          .sort((a, b) => b.createdAt - a.createdAt);
      },

      getCampaignsByOwnerId: (ownerId) => {
        return get()
          .campaigns.filter(c => c.ownerId === ownerId)
          .sort((a, b) => b.createdAt - a.createdAt);
      },

      cancelCampaign: (campaignId) => {
        const campaign = get().getCampaignById(campaignId);
        if (!campaign || campaign.status === "completed" || campaign.status === "canceled") {
          return;
        }

        // Update campaign status
        get().updateCampaign(campaignId, { status: "canceled" });

        // Cancel all pending batches
        const batches = get().getBatchesByCampaignId(campaignId);
        batches.forEach(batch => {
          if (batch.status === "pending") {
            get().updateBatch(batch.id, { status: "failed", error: "Campaign canceled" });
          }
        });
      },

      deleteAllUserCampaigns: async (ownerId: string) => {
        // Get all campaign IDs owned by this user
        const userCampaignIds = get().campaigns
          .filter(c => c.ownerId === ownerId)
          .map(c => c.id);

        set(state => ({
          campaigns: state.campaigns.filter(c => c.ownerId !== ownerId),
          batches: state.batches.filter(b => !userCampaignIds.includes(b.campaignId)),
          dailyUsage: state.dailyUsage.filter(u => u.ownerId !== ownerId),
        }));
      },

      // ============================================
      // Batch Management
      // ============================================

      getBatchesByCampaignId: (campaignId) => {
        return get()
          .batches.filter(b => b.campaignId === campaignId)
          .sort((a, b) => a.batchIndex - b.batchIndex);
      },

      getNextPendingBatch: (campaignId) => {
        return get()
          .batches.filter(b => b.campaignId === campaignId && b.status === "pending")
          .sort((a, b) => a.batchIndex - b.batchIndex)[0];
      },

      // ============================================
      // Background Worker
      // ============================================

      startWorker: () => {
        if (workerIntervalId !== null) {
          return; // Already running
        }

        set({ isWorkerRunning: true });

        // Process immediately, then at intervals
        get().processBatches();

        workerIntervalId = setInterval(() => {
          get().processBatches();
        }, WORKER_INTERVAL_MS);
      },

      stopWorker: () => {
        if (workerIntervalId !== null) {
          clearInterval(workerIntervalId);
          workerIntervalId = null;
        }
        set({ isWorkerRunning: false });
      },

      processBatches: async () => {
        const state = get();

        // Find campaigns that need processing
        const activeCampaigns = state.campaigns.filter(
          c => c.status === "queued" || c.status === "sending"
        );

        if (activeCampaigns.length === 0) {
          // No work to do - stop the worker
          get().stopWorker();
          return;
        }

        let batchesProcessed = 0;

        for (const campaign of activeCampaigns) {
          if (batchesProcessed >= MAX_BATCHES_PER_RUN) {
            break;
          }

          // Get next pending batch for this campaign
          const batch = get().getNextPendingBatch(campaign.id);
          if (!batch) {
            // No more batches - check if campaign is complete
            const allBatches = get().getBatchesByCampaignId(campaign.id);
            const allComplete = allBatches.every(
              b => b.status === "sent" || b.status === "failed"
            );

            if (allComplete) {
              const hasFailed = allBatches.some(b => b.status === "failed");
              get().updateCampaign(campaign.id, {
                status: hasFailed && campaign.failedCount > campaign.sentCount ? "failed" : "completed",
                completedAt: Date.now(),
              });
            }
            continue;
          }

          // Mark batch as processing
          get().updateBatch(batch.id, { status: "processing" });

          // Update campaign to "sending" if still "queued"
          if (campaign.status === "queued") {
            get().updateCampaign(campaign.id, {
              status: "sending",
              startedAt: Date.now(),
            });
          }

          try {
            // Build email contents for all recipients in this batch
            const emailContents: EmailContent[] = batch.recipients.map(recipient =>
              buildEmailContent(recipient, campaign.subject, campaign.body, {
                replyTo: campaign.replyToEmail,
                fromDisplayName: campaign.fromDisplayName,
                heroImageUrl: campaign.heroImageUrl,
              })
            );

            // Send batch via email provider
            const emailProvider = getEmailProvider();
            const results = await emailProvider.sendBatch(emailContents);

            // Count successes and failures
            const successCount = results.filter(r => r.success).length;
            const failCount = results.filter(r => !r.success).length;

            // Update campaign counts
            const currentCampaign = get().getCampaignById(campaign.id);
            if (currentCampaign) {
              get().updateCampaign(campaign.id, {
                sentCount: currentCampaign.sentCount + successCount,
                failedCount: currentCampaign.failedCount + failCount,
              });

              // Update daily usage
              get().incrementDailyUsage(campaign.ownerId, successCount);
            }

            // Mark batch as sent
            get().updateBatch(batch.id, {
              status: "sent",
              processedAt: Date.now(),
            });
          } catch (error) {
            // Handle batch failure
            const errorMessage = error instanceof Error ? error.message : "Unknown error";

            if (batch.retryCount < MAX_RETRY_COUNT) {
              // Retry the batch
              get().updateBatch(batch.id, {
                status: "pending",
                retryCount: batch.retryCount + 1,
                error: errorMessage,
              });
            } else {
              // Max retries exceeded
              get().updateBatch(batch.id, {
                status: "failed",
                processedAt: Date.now(),
                error: `Max retries exceeded: ${errorMessage}`,
              });

              // Update campaign with error
              get().updateCampaign(campaign.id, {
                failedCount: (get().getCampaignById(campaign.id)?.failedCount || 0) + batch.recipients.length,
                lastError: errorMessage,
              });
            }
          }

          batchesProcessed++;
        }
      },

      // ============================================
      // Rate Limiting
      // ============================================

      checkDailyLimit: (ownerId, emailCount) => {
        const currentUsage = get().getDailyUsage(ownerId);
        return currentUsage + emailCount <= MAX_EMAILS_PER_DAY_PER_USER;
      },

      getDailyUsage: (ownerId) => {
        const today = getTodayDateString();
        const usage = get().dailyUsage.find(
          u => u.ownerId === ownerId && u.date === today
        );
        return usage?.emailsSent || 0;
      },

      incrementDailyUsage: (ownerId, count) => {
        const today = getTodayDateString();
        const now = Date.now();

        set(state => {
          const existingIndex = state.dailyUsage.findIndex(
            u => u.ownerId === ownerId && u.date === today
          );

          if (existingIndex >= 0) {
            // Update existing record
            const updated = [...state.dailyUsage];
            updated[existingIndex] = {
              ...updated[existingIndex],
              emailsSent: updated[existingIndex].emailsSent + count,
              lastUpdated: now,
            };
            return { dailyUsage: updated };
          } else {
            // Create new record (also clean up old records)
            const cleanedUsage = state.dailyUsage.filter(u => u.date === today);
            return {
              dailyUsage: [
                ...cleanedUsage,
                {
                  ownerId,
                  date: today,
                  emailsSent: count,
                  lastUpdated: now,
                },
              ],
            };
          }
        });
      },

      // ============================================
      // Internal Updates
      // ============================================

      updateCampaign: (campaignId, updates) => {
        set(state => ({
          campaigns: state.campaigns.map(c =>
            c.id === campaignId ? { ...c, ...updates } : c
          ),
        }));
      },

      updateBatch: (batchId, updates) => {
        set(state => ({
          batches: state.batches.map(b =>
            b.id === batchId ? { ...b, ...updates } : b
          ),
        }));
      },

      clearError: () => {
        set({ error: null });
      },
    }),
    {
      name: "valoji-campaigns",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        campaigns: state.campaigns,
        batches: state.batches,
        dailyUsage: state.dailyUsage,
      }),
      onRehydrateStorage: () => {
        return (state) => {
          if (state) {
            // Check if there are any active campaigns that need processing
            const hasActiveCampaigns = state.campaigns.some(
              c => c.status === "queued" || c.status === "sending"
            );
            if (hasActiveCampaigns) {
              // Start the worker after a short delay to allow full hydration
              setTimeout(() => {
                useCampaignStore.getState().startWorker();
              }, 1000);
            }
          }
        };
      },
    }
  )
);

export default useCampaignStore;

// ============================================
// Exported Constants
// ============================================

export {
  BATCH_SIZE,
  MAX_EMAILS_PER_DAY_PER_USER,
  MAX_BODY_LENGTH,
};
