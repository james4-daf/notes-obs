import { createClient } from '@/lib/supabase-server'
import { FileText, Plus, Search, Settings } from 'lucide-react'
import Link from 'next/link'
import { redirect } from 'next/navigation'

export async function Sidebar() {
    const supabase = await createClient()
    const {
        data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
        redirect('/login')
    }

    const { data: notes } = await supabase
        .from('notes')
        .select('id, title')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false })

    return (
        <div className="flex h-screen w-64 flex-col border-r border-zinc-800 bg-zinc-950 text-zinc-400">
            <div className="flex items-center justify-between p-4">
                <span className="font-semibold text-zinc-100">My Vault</span>
                <form action="/note/new" method="POST">
                    <button type="submit" className="rounded p-1 hover:bg-zinc-800 hover:text-zinc-100">
                        <Plus size={18} />
                    </button>
                </form>
            </div>

            <div className="px-2">
                <div className="relative">
                    <Search
                        className="absolute left-2 top-2.5 text-zinc-500"
                        size={16}
                    />
                    <input
                        type="text"
                        placeholder="Search..."
                        className="w-full rounded bg-zinc-900 py-2 pl-8 pr-4 text-sm text-zinc-300 placeholder:text-zinc-600 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                </div>
            </div>

            <nav className="flex-1 overflow-y-auto px-2 py-4">
                <div className="space-y-1">
                    {notes?.map((note) => (
                        <Link
                            key={note.id}
                            href={`/note/${note.id}`}
                            className="flex items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-zinc-900 hover:text-zinc-100"
                        >
                            <FileText size={16} />
                            <span className="truncate">{note.title || 'Untitled'}</span>
                        </Link>
                    ))}
                    {notes?.length === 0 && (
                        <div className="px-2 text-xs text-zinc-600">No notes yet</div>
                    )}
                </div>
            </nav>

            <div className="border-t border-zinc-800 p-2">
                <button className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-zinc-900 hover:text-zinc-100">
                    <Settings size={16} />
                    <span>Settings</span>
                </button>
            </div>
        </div>
    )
}
