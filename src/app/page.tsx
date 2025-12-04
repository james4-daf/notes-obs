import { AppShell } from '@/components/layout/AppShell'

export default function Home() {
  return (
    <AppShell>
      <div className="flex h-full items-center justify-center text-[var(--text-tertiary)]">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">No note open</h1>
          <p className="mt-2">Select a note from the sidebar or create a new one.</p>
        </div>
      </div>
    </AppShell>
  )
}
