'use client';

import { usePathname, useRouter } from 'next/navigation';
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';

interface Tab {
  id: string;
  title: string | null;
}

interface TabsContextType {
  tabs: Tab[];
  activeTabId: string | null;
  openTab: (noteId: string, title: string | null) => void;
  closeTab: (noteId: string) => void;
  setActiveTab: (noteId: string) => void;
}

const TabsContext = createContext<TabsContextType | undefined>(undefined);

const TABS_STORAGE_KEY = 'obsidian-tabs';

export function TabsProvider({ children }: { children: ReactNode }) {
  const [tabs, setTabs] = useState<Tab[]>([]);
  const [activeTabId, setActiveTabId] = useState<string | null>(null);
  const activeTabIdRef = useRef<string | null>(null);
  const tabsRef = useRef<Tab[]>([]);
  const router = useRouter();
  const pathname = usePathname();

  // Keep refs in sync with state
  useEffect(() => {
    activeTabIdRef.current = activeTabId;
  }, [activeTabId]);

  useEffect(() => {
    tabsRef.current = tabs;
  }, [tabs]);

  // Load tabs from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem(TABS_STORAGE_KEY);
    if (stored) {
      try {
        const parsedTabs = JSON.parse(stored) as Tab[];
        // Deduplicate tabs by ID (keep first occurrence)
        const uniqueTabs = parsedTabs.filter(
          (tab, index, self) =>
            index === self.findIndex((t) => t.id === tab.id),
        );
        setTabs(uniqueTabs);
      } catch {
        // Invalid storage, ignore
      }
    }
  }, []);

  // Save tabs to localStorage whenever they change
  useEffect(() => {
    if (tabs.length > 0) {
      localStorage.setItem(TABS_STORAGE_KEY, JSON.stringify(tabs));
    } else {
      localStorage.removeItem(TABS_STORAGE_KEY);
    }
  }, [tabs]);

  // Update active tab based on current route (but don't auto-create tabs)
  useEffect(() => {
    const noteIdMatch = pathname?.match(/^\/note\/([^/]+)$/);
    if (noteIdMatch) {
      const noteId = noteIdMatch[1];
      // Only set active tab if it exists in tabs (use ref to avoid dependency)
      if (tabsRef.current.some((tab) => tab.id === noteId)) {
        setActiveTabId(noteId);
      }
    } else {
      setActiveTabId(null);
    }
  }, [pathname]);

  const openTab = useCallback(
    (noteId: string, title: string | null) => {
      // Don't navigate if we're already on this note
      if (pathname === `/note/${noteId}`) {
        // Just update the tab and active state (defer to avoid render issues)
        setTimeout(() => {
          setTabs((prev) => {
            const deduplicated = prev.filter(
              (tab, index, self) =>
                index === self.findIndex((t) => t.id === tab.id),
            );
            const existingIndex = deduplicated.findIndex(
              (tab) => tab.id === noteId,
            );
            if (existingIndex >= 0) {
              const updated = [...deduplicated];
              updated[existingIndex] = {
                id: noteId,
                title: title || updated[existingIndex].title,
              };
              return updated;
            }
            return [...deduplicated, { id: noteId, title }];
          });
          setActiveTabId(noteId);
        }, 0);
        return;
      }

      // Defer all state updates and navigation to avoid updating Router during render
      setTimeout(() => {
        setTabs((prev) => {
          // Deduplicate first (safety check)
          const deduplicated = prev.filter(
            (tab, index, self) =>
              index === self.findIndex((t) => t.id === tab.id),
          );

          // If tab already exists, just update title if needed
          const existingIndex = deduplicated.findIndex(
            (tab) => tab.id === noteId,
          );
          if (existingIndex >= 0) {
            const updated = [...deduplicated];
            updated[existingIndex] = {
              id: noteId,
              title: title || updated[existingIndex].title,
            };
            return updated;
          }
          // Add new tab
          return [...deduplicated, { id: noteId, title }];
        });
        setActiveTabId(noteId);
        router.replace(`/note/${noteId}`);
      }, 0);
    },
    [router, pathname],
  );

  const closeTab = useCallback(
    (noteId: string) => {
      // Capture navigation target and next active tab before state update
      let navigateTo: string | null = null;
      let nextActiveTabId: string | null = null;
      let willHaveNoTabs = false;

      setTabs((prev) => {
        // Deduplicate first
        const deduplicated = prev.filter(
          (tab, index, self) =>
            index === self.findIndex((t) => t.id === tab.id),
        );

        const filtered = deduplicated.filter((tab) => tab.id !== noteId);
        willHaveNoTabs = filtered.length === 0;

        // If closing active tab, determine where to navigate and what should be active
        if (noteId === activeTabIdRef.current) {
          const currentIndex = deduplicated.findIndex(
            (tab) => tab.id === noteId,
          );
          if (filtered.length > 0) {
            // Navigate to next tab, or previous if closing last
            const nextTab =
              filtered[currentIndex] ||
              filtered[currentIndex - 1] ||
              filtered[0];
            nextActiveTabId = nextTab ? nextTab.id : null;
            navigateTo = nextTab ? `/note/${nextTab.id}` : null;
          } else {
            // No tabs left - don't navigate, just clear active tab
            nextActiveTabId = null;
            navigateTo = null;
          }
        }

        return filtered;
      });

      // Update active tab ID if closing the active tab
      setActiveTabId(nextActiveTabId);

      // Only navigate if there's a target and we're not already there
      if (navigateTo !== null && pathname !== navigateTo) {
        setTimeout(() => {
          router.replace(navigateTo!);
        }, 0);
      } else if (willHaveNoTabs && navigateTo === null) {
        // No tabs left - show empty state by navigating to home
        // But first check if we're already showing empty state
        if (!pathname?.match(/^\/note\/[^/]+$/)) {
          // Already on home or empty route, don't navigate
          return;
        }
        // Navigate to home to show empty state
        setTimeout(() => {
          router.replace('/');
        }, 0);
      }
    },
    [router, pathname],
  );

  const setActiveTab = useCallback(
    (noteId: string) => {
      setActiveTabId(noteId);
      router.push(`/note/${noteId}`);
    },
    [router],
  );

  // Update tab title when note data is available
  const updateTabTitle = (noteId: string, title: string | null) => {
    setTabs((prev) =>
      prev.map((tab) => (tab.id === noteId ? { ...tab, title } : tab)),
    );
  };

  return (
    <TabsContext.Provider
      value={{
        tabs,
        activeTabId,
        openTab,
        closeTab,
        setActiveTab,
      }}
    >
      {children}
    </TabsContext.Provider>
  );
}

export function useTabs() {
  const context = useContext(TabsContext);
  if (context === undefined) {
    throw new Error('useTabs must be used within a TabsProvider');
  }
  return context;
}
