'use client';

import { useTabs } from '@/contexts/TabsContext';
import { X } from 'lucide-react';
import { useRouter } from 'next/navigation';

export function TabsBar() {
  const { tabs, activeTabId, closeTab, setActiveTab } = useTabs();
  const router = useRouter();

  if (tabs.length === 0) {
    return null;
  }

  return (
    <div className="flex items-center gap-1 border-b border-[var(--border-primary)] bg-[var(--bg-tertiary)] px-2 overflow-x-auto scrollbar-thin snap-x snap-mandatory touch-pan-x">
      {tabs.map((tab) => {
        const isActive = tab.id === activeTabId;
        return (
          <div
            key={tab.id}
            className={`group flex items-center gap-2 rounded-t-lg px-3 py-2 text-sm transition-colors flex-shrink-0 snap-start ${
              isActive
                ? 'bg-[var(--bg-primary)] text-[var(--text-primary)] border-t border-x border-[var(--border-primary)]'
                : 'bg-[var(--bg-secondary)] text-[var(--text-tertiary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
            }`}
          >
            <button
              onClick={() => setActiveTab(tab.id)}
              className="flex-1 truncate max-w-[200px] text-left whitespace-nowrap"
              title={tab.title || 'Untitled'}
            >
              {tab.title || 'Untitled'}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                closeTab(tab.id);
              }}
              className="md:opacity-0 md:group-hover:opacity-100 opacity-100 p-0.5 rounded hover:bg-[var(--bg-active)] transition-opacity"
              title="Close tab"
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

