import { AppShell } from '@/components/layout/AppShell'

export default function NoteLayout({
    children,
}: {
    children: React.ReactNode
}) {
    // AppShell persists across note route changes - no remounting!
    return <AppShell>{children}</AppShell>
}

