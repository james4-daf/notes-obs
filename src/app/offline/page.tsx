import { AppShell } from '@/components/layout/AppShell';
import { WifiOff } from 'lucide-react';

export default function OfflinePage() {
  return (
    <AppShell>
      <div className="flex h-full items-center justify-center text-zinc-500">
        <div className="text-center">
          <WifiOff size={48} className="mx-auto mb-4 text-zinc-600" />
          <h1 className="text-2xl font-bold text-zinc-300">You're offline</h1>
          <p className="mt-2">
            Please check your internet connection and try again.
          </p>
          <p className="mt-4 text-sm text-zinc-600">
            Your notes are saved locally and will sync when you're back online.
          </p>
        </div>
      </div>
    </AppShell>
  );
}

