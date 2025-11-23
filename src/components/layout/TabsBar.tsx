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
    <div className="flex items-center gap-1 border-b border-zinc-800 bg-zinc-950 px-2 overflow-x-auto">
      {tabs.map((tab) => {
        const isActive = tab.id === activeTabId;
        return (
          <div
            key={tab.id}
            className={`group flex items-center gap-2 rounded-t-lg px-3 py-2 text-sm transition-colors ${
              isActive
                ? 'bg-[#0d1117] text-zinc-100 border-t border-x border-zinc-700'
                : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-300'
            }`}
          >
            <button
              onClick={() => setActiveTab(tab.id)}
              className="flex-1 truncate max-w-[200px] text-left"
              title={tab.title || 'Untitled'}
            >
              {tab.title || 'Untitled'}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                closeTab(tab.id);
              }}
              className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-zinc-700 transition-opacity"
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

