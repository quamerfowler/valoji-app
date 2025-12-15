// Pages Store - Manages waitlist pages data
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Page, PageFormData, DemandCheckConfig } from "../types/models";
import { createDefaultDemandCheckConfig } from "../utils/demandCheckDefaults";
import { v4 as uuidv4 } from "uuid";

// Base URL for all waitlist links
const BASE_URL = "https://valoji.com";

interface PagesState {
  pages: Page[];
  isLoading: boolean;
  error: string | null;
}

interface PagesActions {
  fetchPages: (ownerId: string) => void;
  createPage: (ownerId: string, data: PageFormData) => Promise<Page | null>;
  updatePage: (pageId: string, data: Partial<PageFormData>) => Promise<boolean>;
  publishPage: (pageId: string) => Promise<boolean>;
  deletePage: (pageId: string) => Promise<boolean>;
  deleteAllUserPages: (ownerId: string) => Promise<void>;
  getPageById: (pageId: string) => Page | undefined;
  getPageBySlug: (slug: string) => Page | undefined;
  getPageByShortId: (shortId: string) => Page | undefined;
  isSlugUnique: (slug: string, excludePageId?: string) => boolean;
  incrementSubscriberCount: (pageId: string) => void;
  clearError: () => void;
}

type PagesStore = PagesState & PagesActions;

/**
 * Generate a URL-friendly slug from a name
 * Example: " Build apps with AI  " -> "build-apps-with-ai"
 */
const generateSlug = (name: string): string => {
  return name
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-") // Replace spaces with single dash
    .replace(/[^a-z0-9-]/g, "") // Remove non-alphanumeric except dashes
    .replace(/-+/g, "-") // Collapse multiple dashes
    .replace(/^-|-$/g, ""); // Trim dashes from start/end
};

/**
 * Generate a short alphanumeric ID for public URLs
 * Example: "a93kf2x"
 */
const generateShortId = (length = 7): string => {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

/**
 * Build the preview URL for draft waitlists
 */
const buildPreviewUrl = (internalId: string): string => {
  return `${BASE_URL}/preview/${internalId}`;
};

/**
 * Build the published URL for public waitlists
 */
const buildPublishedUrl = (slug: string, shortId: string): string => {
  return `${BASE_URL}/p/${slug}-${shortId}`;
};

/**
 * Migrate existing pages to ensure all published pages have shortId and publishedUrl,
 * all pages have previewUrl set, and demandCheckConfig is initialized.
 * This runs once when the store is rehydrated from AsyncStorage.
 */
const migratePages = (pages: Page[]): Page[] => {
  return pages.map(page => {
    let needsUpdate = false;
    const updates: Partial<Page> = {};

    // Ensure previewUrl is set for all pages
    if (!page.previewUrl) {
      updates.previewUrl = buildPreviewUrl(page.id);
      needsUpdate = true;
    }

    // Migrate to new demandCheckConfig if not present
    if (!page.demandCheckConfig) {
      updates.demandCheckConfig = createDefaultDemandCheckConfig();
      needsUpdate = true;
    }

    // For published pages, ensure shortId and publishedUrl are set
    if (page.status === "published") {
      if (!page.shortId) {
        updates.shortId = generateShortId(7);
        needsUpdate = true;
      }

      const shortIdToUse = updates.shortId || page.shortId;
      const slugToUse = page.slug || generateSlug(page.name);

      if (!page.publishedUrl && shortIdToUse) {
        updates.publishedUrl = buildPublishedUrl(slugToUse, shortIdToUse);
        needsUpdate = true;
      }
    }

    if (needsUpdate) {
      return { ...page, ...updates };
    }
    return page;
  });
};

const usePagesStore = create<PagesStore>()(
  persist(
    (set, get) => ({
      pages: [],
      isLoading: false,
      error: null,

      fetchPages: (ownerId: string) => {
        const userPages = get().pages.filter(p => p.ownerId === ownerId);
        set({ pages: get().pages, isLoading: false });
      },

      createPage: async (ownerId: string, data: PageFormData) => {
        set({ isLoading: true, error: null });

        // Validate slug uniqueness
        const slug = data.slug || generateSlug(data.name);
        if (!get().isSlugUnique(slug)) {
          set({ isLoading: false, error: "This URL slug is already taken. Please choose a different one." });
          return null;
        }

        const now = Date.now();
        const pageId = uuidv4();
        const newPage: Page = {
          id: pageId,
          ownerId,
          name: data.name,
          headline: data.headline,
          subheadline: data.subheadline,
          buttonLabel: data.buttonLabel || "Join Waitlist",
          slug,
          primaryColor: data.primaryColor || "#6C3BFF",
          status: "draft",
          createdAt: now,
          updatedAt: now,
          subscriberCount: 0,
          // Set preview URL for drafts
          previewUrl: buildPreviewUrl(pageId),
          // New optional fields with defaults
          logoUrl: (data as any).logoUrl || undefined,
          socialHandle: (data as any).socialHandle || undefined,
          socialUrl: (data as any).socialUrl || undefined,
          bottomImageUrl: (data as any).bottomImageUrl || undefined,
          showLogo: (data as any).showLogo !== undefined ? (data as any).showLogo : true,
          showBottomImage: (data as any).showBottomImage !== undefined ? (data as any).showBottomImage : false,
          collectName: (data as any).collectName || false,
          collectPhone: (data as any).collectPhone || false,
          showExplainerVideo: (data as any).showExplainerVideo || false,
          explainerVideoId: (data as any).explainerVideoId || undefined,
          enableDemandCheck: (data as any).enableDemandCheck !== undefined ? (data as any).enableDemandCheck : true,
          audienceOptions: (data as any).audienceOptions || undefined,
          demandCheckConfig: (data as any).demandCheckConfig || createDefaultDemandCheckConfig(),
        };

        set(state => ({
          pages: [...state.pages, newPage],
          isLoading: false,
          error: null,
        }));

        return newPage;
      },

      updatePage: async (pageId: string, data: Partial<PageFormData>) => {
        set({ isLoading: true, error: null });

        const page = get().getPageById(pageId);
        if (!page) {
          set({ isLoading: false, error: "Page not found" });
          return false;
        }

        // Validate slug uniqueness if slug is being changed
        if (data.slug && data.slug !== page.slug && !get().isSlugUnique(data.slug, pageId)) {
          set({ isLoading: false, error: "This URL slug is already taken. Please choose a different one." });
          return false;
        }

        set(state => ({
          pages: state.pages.map(p =>
            p.id === pageId
              ? {
                  ...p,
                  ...data,
                  updatedAt: Date.now(),
                }
              : p
          ),
          isLoading: false,
          error: null,
        }));

        return true;
      },

      publishPage: async (pageId: string) => {
        set({ isLoading: true, error: null });

        const page = get().getPageById(pageId);
        if (!page) {
          set({ isLoading: false, error: "Page not found" });
          return false;
        }

        // Generate shortId if not already set (reuse existing for URL stability)
        const shortId = page.shortId || generateShortId(7);

        // Generate slug from page name if not already set
        const urlSlug = page.slug || generateSlug(page.name);

        // Build the published URL
        const publishedUrl = buildPublishedUrl(urlSlug, shortId);

        // Keep legacy publicId for backward compatibility
        const publicId = page.publicId || shortId;

        set(state => ({
          pages: state.pages.map(p =>
            p.id === pageId
              ? {
                  ...p,
                  status: "published" as const,
                  shortId,
                  publishedUrl,
                  publicId,
                  updatedAt: Date.now(),
                }
              : p
          ),
          isLoading: false,
          error: null,
        }));

        return true;
      },

      deletePage: async (pageId: string) => {
        set({ isLoading: true, error: null });

        set(state => ({
          pages: state.pages.filter(p => p.id !== pageId),
          isLoading: false,
          error: null,
        }));

        return true;
      },

      deleteAllUserPages: async (ownerId: string) => {
        set(state => ({
          pages: state.pages.filter(p => p.ownerId !== ownerId),
        }));
      },

      getPageById: (pageId: string) => {
        return get().pages.find(p => p.id === pageId);
      },

      getPageBySlug: (slug: string) => {
        return get().pages.find(p => p.slug === slug);
      },

      getPageByShortId: (shortId: string) => {
        return get().pages.find(p => p.shortId === shortId);
      },

      isSlugUnique: (slug: string, excludePageId?: string) => {
        const existingPage = get().pages.find(p => p.slug === slug && p.id !== excludePageId);
        return !existingPage;
      },

      incrementSubscriberCount: (pageId: string) => {
        set(state => ({
          pages: state.pages.map(p =>
            p.id === pageId
              ? { ...p, subscriberCount: p.subscriberCount + 1 }
              : p
          ),
        }));
      },

      clearError: () => {
        set({ error: null });
      },
    }),
    {
      name: "waitlist-pages",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ pages: state.pages }),
      onRehydrateStorage: () => {
        // This runs after the state is rehydrated from AsyncStorage
        return (state, error) => {
          if (error) {
            console.error("Failed to rehydrate pages store:", error);
            return;
          }
          if (state && state.pages && state.pages.length > 0) {
            // Run migration for existing pages
            const migratedPages = migratePages(state.pages);
            // Check if any pages were actually migrated
            const hasMigrations = migratedPages.some((p, i) => p !== state.pages[i]);
            if (hasMigrations) {
              // Update state with migrated pages
              usePagesStore.setState({ pages: migratedPages });
            }
          }
        };
      },
    }
  )
);

export default usePagesStore;
