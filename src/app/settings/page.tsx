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
      <div className="flex h-full flex-col bg-[var(--bg-primary)]">
        <div className="border-b border-[var(--border-primary)] px-8 py-6">
          <h1 className="text-3xl font-bold text-[var(--text-primary)]">Settings</h1>
        </div>

        <div className="flex-1 overflow-y-auto px-8 py-6">
          <div className="mx-auto max-w-2xl">
            {error && (
              <div className="mb-4 rounded border border-[var(--error-border)] bg-[var(--error-bg)] px-4 py-3 text-sm text-[var(--error-text)]">
                {error}
              </div>
            )}

            <div className="space-y-6">
              <div className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-tertiary)] p-6">
                <h2 className="mb-4 text-lg font-semibold text-[var(--text-primary)]">
                  Account
                </h2>
                <div className="space-y-4">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-[var(--text-tertiary)]">
                      Email
                    </label>
                    <div className="text-[var(--text-primary)]">{user.email}</div>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-tertiary)] p-6">
                <h2 className="mb-4 text-lg font-semibold text-[var(--text-primary)]">
                  Actions
                </h2>
                <form action={logout}>
                  <button
                    type="submit"
                    className="flex items-center gap-2 rounded bg-[var(--error-indicator)] px-4 py-2 text-sm font-medium text-white transition-colors hover:opacity-90"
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

