// Waitlist Builder - Data Models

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
  publicId?: string; // Generated when published, used in public URL
  // New optional fields for Good Steward template
  logoUrl?: string;
  socialHandle?: string;
  socialUrl?: string;
  bottomImageUrl?: string;
  showLogo?: boolean;
  showBottomImage?: boolean;
  collectName?: boolean;
  collectPhone?: boolean;
}

export interface Subscriber {
  id: string;
  pageId: string;
  email: string;
  createdAt: number; // Unix timestamp
  name?: string;
  phone?: string;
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
  };
};
