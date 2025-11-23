import { signup } from './actions'
import { Gem } from 'lucide-react'
import Link from 'next/link'

export default async function SignupPage({
    searchParams,
}: {
    searchParams: Promise<{ error?: string; success?: string }>
}) {
    const params = await searchParams
    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#0a0a0a] text-zinc-100">
            <div className="w-full max-w-[400px] space-y-6 px-4">
                <div className="flex flex-col items-center text-center">
                    <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-600 shadow-lg shadow-purple-500/20">
                        <Gem size={32} className="text-white" />
                    </div>
                    <h2 className="text-2xl font-semibold tracking-tight text-white">
                        Create your account
                    </h2>
                    <p className="mt-2 text-sm text-zinc-400">
                        Start taking notes and organizing your thoughts
                    </p>
                </div>

                {params.error && (
                    <div className="rounded-md bg-red-500/10 border border-red-500/20 px-4 py-3 text-sm text-red-400">
                        {params.error}
                    </div>
                )}

                {params.success && (
                    <div className="rounded-md bg-green-500/10 border border-green-500/20 px-4 py-3 text-sm text-green-400">
                        {params.success}
                    </div>
                )}

                <form className="space-y-4">
                    <div className="space-y-2">
                        <label htmlFor="email-address" className="block text-sm font-medium text-zinc-300">
                            Email
                        </label>
                        <input
                            id="email-address"
                            name="email"
                            type="email"
                            autoComplete="email"
                            required
                            className="block w-full rounded-md border border-zinc-800 bg-zinc-900/50 px-3 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500"
                            placeholder="you@example.com"
                        />
                    </div>

                    <div className="space-y-2">
                        <label htmlFor="password" className="block text-sm font-medium text-zinc-300">
                            Password
                        </label>
                        <input
                            id="password"
                            name="password"
                            type="password"
                            autoComplete="new-password"
                            required
                            minLength={6}
                            className="block w-full rounded-md border border-zinc-800 bg-zinc-900/50 px-3 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500"
                            placeholder="At least 6 characters"
                        />
                        <p className="text-xs text-zinc-500">Password must be at least 6 characters</p>
                    </div>

                    <button
                        formAction={signup}
                        className="mt-6 w-full rounded-md bg-[#8b5cf6] px-3 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#7c3aed] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600"
                    >
                        Create account
                    </button>

                    <p className="text-center text-sm text-zinc-400">
                        Already have an account?{' '}
                        <Link href="/login" className="font-medium text-purple-400 hover:text-purple-300">
                            Sign in
                        </Link>
                    </p>
                </form>
            </div>
        </div>
    )
}

