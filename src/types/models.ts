// Waitlist Builder - Data Models

// Import Demand Check types for use in this file
import { DemandCheckConfig } from "./demandCheck";

// Re-export Demand Check types for backward compatibility
export * from "./demandCheck";

// ============================================
// VALOJI Demand Validation Types (moved to top for dependencies)
// ============================================

export type AudienceType =
  | "founder"
  | "creator"
  | "student"
  | "parent"
  | "professional"
  | "freelancer"
  | "other";

export type PainLevel = "low" | "medium" | "high";

export type IntentLevel = "browse" | "notify" | "early_access";

/**
 * AudienceOption - Customizable audience type option for Demand Check Q1
 * @deprecated Use DemandQuestion from demandCheck.ts instead
 */
export interface AudienceOption {
  id: string;
  label: string;
  value: AudienceType;
}

/**
 * Default audience options for new pages
 * @deprecated Use createDefaultDemandQuestions from demandCheckDefaults.ts instead
 */
export const DEFAULT_AUDIENCE_OPTIONS: AudienceOption[] = [
  { id: "1", label: "Founder / Entrepreneur", value: "founder" },
  { id: "2", label: "Creator / Content maker", value: "creator" },
  { id: "3", label: "Professional / Employee", value: "professional" },
  { id: "4", label: "Freelancer / Consultant", value: "freelancer" },
  { id: "5", label: "Student", value: "student" },
  { id: "6", label: "Parent", value: "parent" },
];

export interface Page {
  id: string;
  ownerId: string;
  name: string;
  headline: string;
  subheadline: string;
  buttonLabel: string;
  slug: string;
  primaryColor?: string;
  status: "draft" | "published";
  createdAt: number; // Unix timestamp
  updatedAt: number; // Unix timestamp
  subscriberCount: number;
  // URL fields
  shortId?: string; // 7-char unique ID for public URL (generated on publish)
  previewUrl?: string; // e.g., https://valoji.com/preview/{id}
  publishedUrl?: string; // e.g., https://valoji.com/p/{slug}-{shortId}
  publicId?: string; // Legacy field - keeping for backward compatibility
  // New optional fields for Good Steward template
  logoUrl?: string;
  socialHandle?: string;
  socialUrl?: string;
  bottomImageUrl?: string;
  showLogo?: boolean;
  showBottomImage?: boolean;
  collectName?: boolean;
  collectPhone?: boolean;
  // Explainer video
  showExplainerVideo?: boolean;
  explainerVideoId?: string; // YouTube video ID
  // Demand Check configuration
  audienceOptions?: AudienceOption[]; // Customizable Q1 options (max 6) - DEPRECATED
  demandCheckConfig?: DemandCheckConfig; // New full Demand Check configuration
  enableDemandCheck?: boolean; // Whether to show Page 2 (Demand Check) after signup
}

export interface Subscriber {
  id: string;
  pageId: string;
  email: string;
  createdAt: number; // Unix timestamp
  name?: string;
  phone?: string;
  isTest?: boolean; // Test submissions excluded from analytics
}

export interface Message {
  id: string;
  pageId: string;
  subject: string;
  body: string;
  sentAt: number; // Unix timestamp
  subscriberCount: number;
}

export interface User {
  id: string;
  email: string;
  createdAt: number;
}

// Form types
export interface PageFormData {
  name: string;
  headline: string;
  subheadline: string;
  buttonLabel: string;
  slug: string;
  primaryColor: string;
}

export interface MessageFormData {
  subject: string;
  body: string;
}

// ============================================
// Campaign System Types
// ============================================

export type CampaignStatus = "queued" | "sending" | "completed" | "failed" | "canceled";

export type BatchStatus = "pending" | "processing" | "sent" | "failed";

/**
 * Recipient info used in batches
 */
export interface CampaignRecipient {
  id: string;
  email: string;
  name?: string;
}

/**
 * Campaign - A broadcast email to all subscribers of a waitlist
 */
export interface Campaign {
  id: string;
  ownerId: string;
  waitlistId: string;
  subject: string;
  body: string; // Now contains markdown-style content
  heroImageUrl?: string; // Optional hero image at top of email
  createdAt: number;
  createdBy: string;
  status: CampaignStatus;
  totalRecipients: number;
  sentCount: number;
  failedCount: number;
  batchSize: number;
  replyToEmail?: string;
  fromDisplayName?: string;
  lastError?: string;
  startedAt?: number;
  completedAt?: number;
}

/**
 * CampaignBatch - A chunk of recipients to process in one operation
 */
export interface CampaignBatch {
  id: string;
  campaignId: string;
  ownerId: string;
  waitlistId: string;
  batchIndex: number;
  recipients: CampaignRecipient[];
  status: BatchStatus;
  createdAt: number;
  processedAt?: number;
  retryCount: number;
  error?: string;
}

/**
 * Campaign creation input
 */
export interface CreateCampaignInput {
  waitlistId: string;
  ownerId: string;
  subject: string;
  body: string; // Markdown-style content
  heroImageUrl?: string; // Optional hero image URL
  replyToEmail?: string;
  fromDisplayName?: string;
}

/**
 * Email sending result for a single recipient
 */
export interface EmailSendResult {
  email: string;
  success: boolean;
  error?: string;
}

/**
 * Email provider configuration
 */
export interface EmailProviderConfig {
  fromAddress: string;
  fromName: string;
  apiKey: string;
}

/**
 * User daily limits tracking
 */
export interface UserDailyEmailUsage {
  ownerId: string;
  date: string; // YYYY-MM-DD
  emailsSent: number;
  lastUpdated: number;
}

/**
 * ValidationResponse - Captures demand validation data from Step 2 form
 */
export interface ValidationResponse {
  id: string;
  subscriberId: string;
  pageId: string;
  createdAt: number;
  completedAt?: number; // When they finished the form

  // Audience segmentation
  audienceType: AudienceType;

  // Problem validation signals
  hasActiveProblem: boolean; // "Are you dealing with this right now?"
  painLevel: PainLevel; // "How frustrating is it?"
  isActivelyLooking: boolean; // "Are you actively looking for a solution?"
  hasTriedBefore: boolean; // "Have you tried solving this already?"

  // Intent signals
  intentLevel: IntentLevel; // "What would you want next?"
  willingToPay: boolean; // "If this solved your problem, would you pay?"
}

/**
 * PageAnalytics - Aggregated analytics for a page
 */
export interface PageAnalytics {
  pageId: string;
  visitors: number; // Landing page views
  signups: number; // Email submissions (Step 1)
  demandCheckStarted: number; // Started Step 2 form
  demandCheckCompleted: number; // Completed Step 2 form
}

// Navigation types
export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
};

export type AuthStackParamList = {
  Login: undefined;
  Signup: undefined;
};

export type MainStackParamList = {
  PagesList: undefined;
  PageEditor: { pageId?: string };
  SubscribersMessaging: { pageId: string };
  WaitlistAnalytics: { pageId: string };
  Profile: undefined;
  EmailPreview: {
    subject: string;
    bodyMarkdown: string;
    heroImageUrl?: string;
  };
  PageFullPreview: {
    name: string;
    headline: string;
    subheadline: string;
    buttonLabel: string;
    primaryColor: string;
    logoUrl: string;
    socialHandle: string;
    socialUrl: string;
    bottomImageUrl: string;
    showLogo: boolean;
    showBottomImage: boolean;
    collectName: boolean;
    collectPhone: boolean;
    showExplainerVideo?: boolean;
    explainerVideoId?: string;
  };
  TestFlow: {
    pageId: string;
    name: string;
    headline: string;
    subheadline: string;
    buttonLabel: string;
    primaryColor: string;
    logoUrl: string;
    socialHandle: string;
    socialUrl: string;
    bottomImageUrl: string;
    showLogo: boolean;
    showBottomImage: boolean;
    collectName: boolean;
    collectPhone: boolean;
    showExplainerVideo?: boolean;
    explainerVideoId?: string;
    enableDemandCheck?: boolean;
  };
  DemandCheck: {
    pageId: string;
    subscriberId: string;
    isTest: boolean;
  };
  ValidationConfirmation: {
    isTest: boolean;
  };
  SubscriberProfile: {
    pageId: string;
    subscriberId: string;
  };
  Paywall: undefined;
};
