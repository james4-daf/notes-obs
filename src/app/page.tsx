import { AppShell } from '@/components/layout/AppShell'

export default function Home() {
  return (
    <AppShell>
      <div className="flex h-full items-center justify-center text-zinc-500">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-zinc-300">No note open</h1>
          <p className="mt-2">Select a note from the sidebar or create a new one.</p>
        </div>
      </div>
    </AppShell>
  )
}
