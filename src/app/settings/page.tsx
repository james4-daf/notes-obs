import { AppShell } from '@/components/layout/AppShell';
import { createClient } from '@/lib/supabase-server';
import { redirect } from 'next/navigation';
import { logout } from './actions';
import { LogOut } from 'lucide-react';

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const params = await searchParams;
  const error = params.error;

  return (
    <AppShell>
      <div className="flex h-full flex-col bg-[#0d1117]">
        <div className="border-b border-zinc-800 px-8 py-6">
          <h1 className="text-3xl font-bold text-zinc-100">Settings</h1>
        </div>

        <div className="flex-1 overflow-y-auto px-8 py-6">
          <div className="mx-auto max-w-2xl">
            {error && (
              <div className="mb-4 rounded border border-red-500/50 bg-red-900/20 px-4 py-3 text-sm text-red-400">
                {error}
              </div>
            )}

            <div className="space-y-6">
              <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-6">
                <h2 className="mb-4 text-lg font-semibold text-zinc-100">
                  Account
                </h2>
                <div className="space-y-4">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-zinc-400">
                      Email
                    </label>
                    <div className="text-zinc-300">{user.email}</div>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-6">
                <h2 className="mb-4 text-lg font-semibold text-zinc-100">
                  Actions
                </h2>
                <form action={logout}>
                  <button
                    type="submit"
                    className="flex items-center gap-2 rounded bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700"
                  >
                    <LogOut size={16} />
                    Log out
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

