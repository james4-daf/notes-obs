import { SidebarClient } from './SidebarClient'

export function AppShell({ children }: { children: React.ReactNode }) {
    return (
        <div className="flex h-screen w-full bg-black text-white">
            <SidebarClient />
            <main className="flex-1 overflow-hidden">{children}</main>
        </div>
    )
}
