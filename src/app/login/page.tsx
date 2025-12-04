import { login } from './actions'
import { Gem } from 'lucide-react'
import Link from 'next/link'

export default async function LoginPage({
    searchParams,
}: {
    searchParams: Promise<{ error?: string }>
}) {
    const params = await searchParams
    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-primary)] text-[var(--text-primary)]">
            <div className="w-full max-w-[400px] space-y-6 px-4">
                <div className="flex flex-col items-center text-center">
                    <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--accent-primary)] to-[var(--accent-secondary)] shadow-lg">
                        <Gem size={32} className="text-white" />
                    </div>
                    <h2 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                        Sign in to your account
                    </h2>
                </div>

                {params.error && (
                    <div className="rounded-md bg-[var(--error-bg)] border border-[var(--error-border)] px-4 py-3 text-sm text-[var(--error-text)]">
                        {params.error}
                    </div>
                )}

                <form className="space-y-4">
                    <div className="space-y-2">
                        <label htmlFor="email-address" className="block text-sm font-medium text-[var(--text-secondary)]">
                            Email
                        </label>
                        <input
                            id="email-address"
                            name="email"
                            type="email"
                            autoComplete="email"
                            required
                            className="block w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-focus)] focus:outline-none focus:ring-1 focus:ring-[var(--border-focus)]"
                            placeholder="you@example.com"
                        />
                    </div>

                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <label htmlFor="password" className="block text-sm font-medium text-[var(--text-secondary)]">
                                Password
                            </label>
                            <Link href="#" className="text-sm font-medium text-[var(--accent-primary)] hover:text-[var(--accent-primary-hover)]">
                                Forgot password?
                            </Link>
                        </div>
                        <input
                            id="password"
                            name="password"
                            type="password"
                            autoComplete="current-password"
                            required
                            className="block w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-focus)] focus:outline-none focus:ring-1 focus:ring-[var(--border-focus)]"
                            placeholder="Enter your password"
                        />
                    </div>

                    <button
                        formAction={login}
                        className="mt-6 w-full rounded-md bg-[var(--accent-primary)] px-3 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[var(--accent-primary-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                    >
                        Sign in
                    </button>

                    <p className="text-center text-sm text-[var(--text-tertiary)]">
                        Don't have an account?{' '}
                        <Link href="/signup" className="font-medium text-[var(--accent-primary)] hover:text-[var(--accent-primary-hover)]">
                            Create an account
                        </Link>
                    </p>
                </form>
            </div>
        </div>
    )
}
