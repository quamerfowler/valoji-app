# Waitlist Builder

A Linktree-style mobile app for creating waitlist landing pages. Create simple landing pages for your product ideas, collect email subscribers, and send messages to your waitlist.

## Features

- **User Authentication**: Sign up and log in with email/password
- **Create Landing Pages**: Design beautiful waitlist pages with customizable colors
- **Manage Subscribers**: View all email subscribers for each page
- **Send Messages**: Compose and send emails to all subscribers at once
- **URL Slugs**: Each page gets a unique shareable URL

## App Structure

```
src/
├── components/          # Reusable UI components
│   ├── EmptyState.tsx
│   ├── PageListItem.tsx
│   ├── PrimaryButton.tsx
│   ├── SubscriberListItem.tsx
│   └── TextInputField.tsx
├── navigation/          # Navigation configuration
│   ├── AppNavigator.tsx
│   ├── AuthNavigator.tsx
│   └── RootNavigator.tsx
├── screens/
│   ├── Auth/
│   │   ├── LoginScreen.tsx
│   │   └── SignupScreen.tsx
│   └── Pages/
│       ├── PageEditorScreen.tsx
│       ├── PagesListScreen.tsx
│       └── SubscribersMessagingScreen.tsx
├── state/               # Zustand stores with AsyncStorage persistence
│   ├── authStore.ts
│   ├── pagesStore.ts
│   └── subscribersStore.ts
├── types/
│   └── models.ts        # TypeScript interfaces
└── utils/
    └── cn.ts            # Tailwind class merge utility
```

## Data Models

### Page
- id, ownerId, name, headline, subheadline
- buttonLabel, slug, primaryColor
- status (draft/published), subscriberCount
- createdAt, updatedAt

### Subscriber
- id, pageId, email, createdAt

### Message
- id, pageId, subject, body, sentAt, subscriberCount

## Screens

1. **LoginScreen** - Email/password authentication
2. **SignupScreen** - Create new account
3. **PagesListScreen** - View all your waitlist pages
4. **PageEditorScreen** - Create/edit landing pages with live preview
5. **SubscribersMessagingScreen** - View subscribers and send messages

## Current Implementation

This MVP uses local storage (Zustand + AsyncStorage) to demonstrate the full app flow. Data persists on device.

## Future: Firebase Backend

To make this production-ready with real web landing pages and email sending:

1. Set up Firebase project with Firestore, Auth, Functions, and Hosting
2. Deploy Cloud Functions for:
   - `renderLandingPage` - Serves HTML at /p/{slug}
   - `subscribeToPage` - Handles email submissions
   - `sendMessageToWaitlist` - Sends emails via SendGrid
3. Configure Firebase Hosting rewrites for landing page routes
4. Set up Firestore security rules for user data isolation
5. Integrate SendGrid for transactional emails
