'use client';

import { Sidebar } from './Sidebar';
import { TabsBar } from './TabsBar';
import { TabsProvider } from '@/contexts/TabsContext';

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <TabsProvider>
      <div className="flex h-screen w-full bg-[var(--bg-primary)] text-[var(--text-primary)]">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <TabsBar />
          <main className="flex-1 overflow-hidden">{children}</main>
        </div>
      </div>
    </TabsProvider>
  );
}
