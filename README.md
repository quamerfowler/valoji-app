# Waitlist Builder

A Linktree-style mobile app for creating waitlist landing pages. Create beautiful, customizable landing pages for your product ideas, collect subscriber information, send messages to your waitlist, and track analytics.

## Features

- **User Authentication**: Sign up and log in with email/password
- **Profile & Account Management** (NEW - Apple/Google Compliance)
  - Profile icon accessible from all main screens (Dashboard, Edit, Analytics, Subscribers)
  - View account email and creation date
  - Change password functionality
  - Log out
  - **Delete Account**: Full account deletion with confirmation modal
    - Permanently deletes: user account, all pages, all subscribers, all analytics, all campaigns, all test data
    - Compliant with Apple App Store and Google Play account deletion requirements
- **Create Landing Pages**: Design beautiful waitlist pages with customizable branding
  - Logo upload via image picker (stored locally)
  - Social media integration with tappable links
  - **Custom color picker**: Choose from preset colors or use a rainbow color wheel modal with brightness slider and HEX input
  - Optional name and phone collection
  - **Explainer video**: Optionally embed a YouTube video that plays inline (no redirect)
  - Bottom promo image upload via image picker
  - **Full-page preview** before publishing
- **Manage Subscribers**: View all subscribers with their details
- **Analytics Dashboard**: Track subscriber growth with visual charts
  - Per-waitlist analytics (today, last 7 days, this month, all time)
  - Bar chart visualization of subscriber trends
  - Average signups per day
  - **VALOJI Demand Funnel**: Advanced demand validation analytics
    - Funnel stages: Visitors → Signups → Demand Check Started → Completed
    - Demand signals with percentages (calculated from total signups)
    - Audience type breakdown (Founders, Creators, Students, etc.)
    - Key signals: Active problem, High pain, Actively looking, Tried before, Wants early access, Willing to pay
    - Validation verdict: BUILD / DON'T BUILD / BORDERLINE based on thresholds
- **Email Campaigns**: Send rich-text broadcast emails to all subscribers with batched delivery
  - **Rich text editor** with formatting toolbar (bold, italic, underline, headings, lists, quotes, links)
  - **HTML email output** styled like Substack newsletters
  - **Hero image support** for visual email headers
  - **Live email preview** before sending
  - One-click "Send to All" creates a queued campaign
  - Background worker processes batches of 50 recipients
  - Real-time progress tracking with animated progress bar
  - Daily sending limits per user (10,000 emails/day)
  - Personalization with {{name}} template variable
  - Cancel in-progress campaigns
- **URL Slugs**: Each page gets a unique shareable URL

## App Structure

```
src/
├── components/          # Reusable UI components
│   ├── ColorWheelPicker.tsx  # Custom color wheel picker with gesture support
│   ├── DemandCheckEditor.tsx # Page 2 Demand Check configuration UI
│   ├── EmptyState.tsx
│   ├── PageListItem.tsx
│   ├── PrimaryButton.tsx
│   ├── SubscriberListItem.tsx
│   ├── TextInputField.tsx
│   ├── CampaignProgressCard.tsx  # Real-time campaign progress display
│   ├── WaitlistLimitModal.tsx    # Premium mid-screen upgrade modal (matches paywall style)
│   └── WaitlistPageTemplate.tsx  # Shared Good Steward-style landing page template
├── navigation/          # Navigation configuration
│   ├── AppNavigator.tsx
│   ├── AuthNavigator.tsx
│   └── RootNavigator.tsx
├── screens/
│   ├── Auth/
│   │   ├── LoginScreen.tsx
│   │   └── SignupScreen.tsx
│   └── Pages/
│       ├── PageEditorScreen.tsx  # Segmented: Page 1 (Signup) + Page 2 (Demand Check)
│       ├── PagesListScreen.tsx
│       ├── SubscribersMessagingScreen.tsx
│       ├── WaitlistAnalyticsScreen.tsx
│       ├── EmailPreviewScreen.tsx    # HTML email preview with WebView
│       └── PageFullPreviewScreen.tsx
├── state/               # Zustand stores with AsyncStorage persistence
│   ├── authStore.ts
│   ├── pagesStore.ts
│   ├── subscribersStore.ts
│   ├── campaignStore.ts     # Campaign & batch management with background worker
│   └── validationStore.ts   # VALOJI demand validation data & signals
├── api/                 # Backend API services
│   └── email-provider.ts    # Email provider abstraction layer
├── types/
│   ├── models.ts        # TypeScript interfaces
│   └── demandCheck.ts   # Demand Check types (SignalType, OptionMeaning, DemandQuestion)
└── utils/
    ├── cn.ts            # Tailwind class merge utility
    ├── demandCheckDefaults.ts # Default Demand Check question templates
    ├── editorHelpers.ts     # Rich text editor formatting utilities
    ├── markdownToHtml.ts    # Markdown to HTML email converter
    └── markdownToText.ts    # Markdown to plain text converter
```

## Data Models

### Page
- id, ownerId, name, headline, subheadline
- buttonLabel, slug, primaryColor
- status (draft/published), subscriberCount
- createdAt, updatedAt
- **URL fields**: shortId, previewUrl, publishedUrl
- **Branding**: logoUrl, socialHandle, socialUrl, bottomImageUrl
- **Toggles**: showLogo, showBottomImage, collectName, collectPhone
- **Demand Check**: audienceOptions (deprecated), demandCheckConfig (new full config)

### DemandCheckConfig (NEW - Full Demand Check Configuration)
- **version**: Schema version for migrations
- **questions**: Array of 7 DemandQuestion objects

### DemandQuestion (NEW - Editable Question with Locked Analytics)
- **id**: Stable ID (q1-q7)
- **signalType**: Locked analytics category (AUDIENCE, REALITY_CHECK, PAIN, URGENCY, ACTION, INTENT, TRUTH)
- **systemLabel**: Display label for the signal type (e.g., "Reality Check")
- **description**: Helper text shown in editor
- **displayQuestion**: Editable question text (what respondents see)
- **options**: Array of DemandOption objects

### DemandOption (NEW - Editable Option with Locked Meaning)
- **id**: Unique option ID
- **displayText**: Editable label (what respondents see)
- **meaning**: Locked analytics bucket (e.g., PAIN_HIGH, PAIN_MED, PAIN_LOW)
  - **Question 5 Effort Signals**: EFFORT_HIGH, EFFORT_MEDIUM, EFFORT_LOW, EFFORT_NONE
  - Legacy signals (TRIED_YES, TRIED_NO) are still supported for backward compatibility
- **order**: Visual order (reorderable without changing meaning)

### URL System
- **Draft pages**: `https://valoji.com/preview/{internalId}`
- **Published pages**: `https://valoji.com/p/{slug}-{shortId}`
  - `slug` = URL-friendly version of waitlist name (e.g., "build-apps-with-ai")
  - `shortId` = 7-char alphanumeric ID for uniqueness (e.g., "a93kf2x")
- URLs are stable: once generated, shortId is reused even if page is re-published
- **Migration**: On app load, existing published pages without shortId/publishedUrl are automatically backfilled

### Subscriber
- id, pageId, email, createdAt
- **New**: name (optional), phone (optional)

### Message
- id, pageId, subject, body, sentAt, subscriberCount

### Campaign (NEW)
- id, ownerId, waitlistId
- subject, body (markdown-style, up to 8,000 chars)
- **heroImageUrl** (optional, appears at top of email)
- status: queued | sending | completed | failed | canceled
- totalRecipients, sentCount, failedCount
- batchSize (default: 50)
- replyToEmail, fromDisplayName
- createdAt, startedAt, completedAt
- lastError (for failed campaigns)

### CampaignBatch (NEW)
- id, campaignId, ownerId, waitlistId
- batchIndex (0, 1, 2...)
- recipients: array of {id, email, name?}
- status: pending | processing | sent | failed
- retryCount (max 3 retries)
- createdAt, processedAt

### ValidationResponse (VALOJI Demand Validation)
- id, subscriberId, pageId
- createdAt, completedAt
- **Audience**: audienceType (founder, creator, student, parent, professional, freelancer, other)
- **Problem signals**: hasActiveProblem, painLevel (low/medium/high), isActivelyLooking, hasTriedBefore
- **Intent signals**: intentLevel (browse/notify/early_access), willingToPay

### PageAnalytics (VALOJI Funnel Tracking)
- pageId
- visitors (landing page views)
- signups (email submissions)
- demandCheckStarted (began Step 2 form)
- demandCheckCompleted (finished Step 2 form)

### Validation Thresholds (Risk Assessment)
All percentages calculated from **total signups** (not completions):
- Active problem: ≥ 40% → good sign
- High pain: ≥ 25% → good sign
- Willing to pay: ≥ 5% → green light

**Risk Assessment Logic:**
- All three pass → **Low Risk to Build**
- Willing to pay fails → **High Risk to Build**
- Willing to pay passes but others fail → **Medium Risk to Build**

## Screens

1. **LoginScreen** - Email/password authentication
2. **SignupScreen** - Create new account
3. **PagesListScreen** - View all your waitlist pages
   - **Free tier limit**: Users can create up to 3 active waitlists
   - Tapping "New" when at limit shows centered mid-screen upgrade modal:
     - Dark theme matching paywall style
     - Headline: "You are outgrowing the free plan"
     - Subhead in emerald accent color
     - "Unlock Unlimited Validation" primary CTA
     - "Continue with free plan" secondary option
4. **PageEditorScreen** - Create/edit landing pages with segmented navigation
   - **Page 1: Signup** - Marketing configuration (flexible)
     - Product name, headline, subheadline
     - Button label and color customization
     - Logo and branding options
     - Social handle and links
     - Form field toggles (name, phone)
     - Live preview
   - **Page 2: Demand Check** - Demand validation configuration (controlled)
     - 7 customizable questions (Q1-Q7) with editable display text
     - Each question has locked signalType for analytics integrity
     - Each option has editable displayText but locked meaning bucket
     - **Question 5 (Behavior Proof)**: Special editable question
       - Supports 2-4 flexible answer options
       - Each option mapped to a system signal (High Effort, Medium Effort, Low Effort, None)
       - Default question: "How do you currently try to solve this problem?"
       - Creator can customize question text and option labels
       - System signals are not editable by users - they drive analytics
       - Analytics interpretation: High/Medium/Low Effort = "Tried to solve before: Yes", None = "No"
       - Backward compatible with existing analytics
     - Drag-to-reorder options (visual order only, analytics unaffected)
     - Per-question "Reset to defaults" action
     - Global "Reset All to Defaults" action
     - Validation scoring rules transparency card
   - Testing section with "Preview" and "Test Flow" buttons
5. **PageFullPreviewScreen** - Full-page preview of landing page with current form values (unsaved changes included)
6. **SubscribersMessagingScreen** - View subscribers with qualification colors, search, and send messages with rich text editor
   - Tappable link text to copy URL
   - Subscriber list shows qualification color dots (green/yellow/red based on demand signals)
   - Tap subscriber to view detailed profile
7. **SubscriberProfileScreen** (NEW) - Detailed view of individual subscriber
   - Email, timestamp, test/real badge
   - All demand check answers with signal indicators
   - Qualification summary (Strong/Mixed/Weak buyer signal)
   - Color-coded qualification badge
8. **EmailPreviewScreen** - Preview HTML email before sending (WebView)
9. **WaitlistAnalyticsScreen** - Detailed analytics with bar chart visualization and VALOJI demand funnel
10. **TestFlowScreen** - Test mode landing page for simulating full signup flow (test data excluded from analytics)
11. **DemandCheckScreen** - Part 2 demand validation questions with progress bar
    - Uses page-specific demandCheckConfig for customized questions
    - Stores responses with meaning buckets for analytics integrity
    - Converts meaning buckets to legacy format for backward-compatible analytics
12. **ValidationConfirmationScreen** - Final confirmation after completing demand check
13. **ProfileScreen** (NEW) - Account management screen
    - Profile icon accessible from top-right of Dashboard, Edit, Analytics, Subscribers screens
    - Shows user email and account creation date
    - Change password with current password verification
    - Log out action
    - Delete account with full data cleanup (Apple/Google compliant)
14. **PaywallScreen** - Full-screen Pro subscription paywall
    - Dark-themed, conversion-optimized design (full-screen takeover, not modal)
    - **Top Conversion Zone** (above the fold):
      - Headline: "Stop guessing. Start validating."
      - Billing toggle (Monthly/Annual) with animated sliding indicator
      - Plan card with dynamic pricing
      - "Compare what is included" scroll link
    - **Scrollable Content**:
      - Problem framing section
      - 9 feature sections with icons
    - **Bottom Conversion Zone** (synced with top):
      - "Choose your plan" title
      - Synced billing toggle (changes reflect at top)
      - Synced plan card (same selection state)
      - Single "Continue" CTA button (disabled until plan selected)
      - Trust text: Cancel anytime, Restore purchases, Terms/Privacy
    - State synchronization: Top and bottom selectors share single state
    - Pricing: $9.99/month or $5.67/month ($68/year annual)

## Current Implementation

This MVP uses local storage (Zustand + AsyncStorage) to demonstrate the full app flow. Data persists on device.

## Template Features

The app uses a shared **WaitlistPageTemplate** component (Good Steward-style layout) for:
- **Embedded preview** in PageEditorScreen (scaled down)
- **Full-page preview** in PageFullPreviewScreen
- Future: Public web pages at /p/{slug}

Template layout structure:
1. **Brand header**: Logo (40px, rounded) + Product name as wordmark
2. **Headline**: Bold, centered, large text (clamp 28-36px)
3. **Subheadline**: Muted, centered (hidden if empty)
4. **Form card**: Vertical stack with 14px radius inputs
   - Name field (if collectName is ON)
   - Email field (always shown)
   - Phone field (if collectPhone is ON)
   - CTA button (custom color, 18px bold white text)
5. **Follow section**: "Follow @handle for updates ↗" with clickable link
6. **Bottom promo image**: Full width, 16:9 aspect ratio, rounded with shadow
7. **Footer**: "Powered by VALOJI" (muted gray)

## Image Storage

Images for logos and bottom promo images are:
- Selected via the native image picker
- Stored locally in the app's document directory
- Persisted with the waitlist data in AsyncStorage

## Future: Firebase Backend

To make this production-ready with real web landing pages and email sending:

1. Set up Firebase project with Firestore, Auth, Functions, and Hosting
2. Deploy Cloud Functions for:
   - `renderLandingPage` - Serves HTML at /p/{slug}
   - `subscribeToPage` - Handles email submissions (with name/phone support)
   - `sendMessageToWaitlist` - Sends emails via SendGrid
3. Configure Firebase Hosting rewrites for landing page routes
4. Set up Firestore security rules for user data isolation
5. **Integrate SendGrid for transactional emails**

## Firebase Integration (Current)

Firebase Firestore is now connected using the Firebase Web SDK.

### Files
- `src/lib/firebase.ts` - Firebase initialization (Firestore + Auth exports)
- `src/services/firestore/waitlists.ts` - Waitlist CRUD operations
- `src/services/firestore/subscribers.ts` - Subscriber operations

### Environment Variables Required
```
EXPO_PUBLIC_FIREBASE_API_KEY=your-api-key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
EXPO_PUBLIC_FIREBASE_APP_ID=your-app-id
```

### Testing Firebase Connection
1. Go to Profile screen (tap profile icon in top-right)
2. Tap "Firebase Test" button
3. Success toast shows doc ID if connection works
4. Check Firebase Console > Firestore > waitlists collection for test document

## Campaign System Architecture

The email campaign system uses a batched queue architecture designed to scale:

### How It Works
1. **User taps "Send to All"** - Creates a campaign + splits recipients into batches of 50
2. **Campaign queued** - Status shows "Queued" with progress bar
3. **Background worker** - Processes batches every 2 seconds
4. **Progress updates** - Real-time sentCount/failedCount updates
5. **Completion** - Status changes to "Completed" or "Failed"

### Key Components
- **campaignStore.ts** - Zustand store with campaigns, batches, and worker logic
- **email-provider.ts** - Abstraction layer (MockEmailProvider for dev, swap for SendGrid/SES)
- **CampaignProgressCard** - Animated progress UI with pulse effect

### Email Provider Configuration
Environment variables (for production):
```
EMAIL_FROM_ADDRESS=updates@valoji.com
EMAIL_FROM_NAME=Valoji Updates
EMAIL_PROVIDER_API_KEY=your-sendgrid-api-key
```

### Rate Limiting
- 10,000 emails per user per day
- 50 recipients per batch
- 20 batches per worker run
- 3 retry attempts for failed batches

### Personalization
Use `{{name}}` in message body to insert subscriber names.

## Rich Text Email Editor

The compose message screen includes a Gmail-style formatting toolbar:

### Supported Formatting
- **Bold** (`**text**`)
- *Italic* (`_text_`)
- <u>Underline</u> (`<u>text</u>`)
- # Heading 1 (`# text`)
- ## Heading 2 (`## text`)
- Bullet lists (`- item`)
- Numbered lists (`1. item`)
- Block quotes (`> text`)
- Links (`[text](url)`)

### Toolbar Behavior
- Appears above keyboard when typing (subject or message)
- Only applies formatting to the message field
- Haptic feedback on button press
- Selection-aware formatting (wraps selected text)

### Email Output
- **HTML version**: Styled like Substack newsletters (clean typography, proper spacing)
- **Plain text fallback**: Markdown stripped for email clients that don't support HTML
- **Hero image**: Optional full-width image at top of email
- **Footer**: "Sent via Valoji" link

### Preview
Tap "Preview email" to see exactly how the formatted email will appear in Gmail/Outlook.


