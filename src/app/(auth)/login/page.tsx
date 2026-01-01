'use client'

import { useState } from 'react'
import Link from 'next/link'
import { login } from '@/app/auth/actions'
import { Loader2 } from 'lucide-react'
import Image from 'next/image'

export default function LoginPage() {
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    async function handleSubmit(formData: FormData) {
        setLoading(true)
        setError(null)
        const res = await login(formData)
        if (res?.error) {
            setError(res.error)
            setLoading(false)
        }
        // If success, the action redirects, so no need to setLoading(false)
    }

    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 text-gray-900 p-4">
            <div className="w-full max-w-sm space-y-8">
                <div className="text-center">
                    <div className="flex justify-center mb-4">
                        <Image src="/logo.png" alt="Trace Logo" width={48} height={48} className="rounded-full shadow-md" />
                    </div>
                    <h1 className="text-2xl font-bold tracking-tight">Trace</h1>
                    <p className="mt-2 text-sm text-gray-500">Enter your credentials to continue</p>
                </div>

                <form action={handleSubmit} className="mt-8 space-y-6">
                    <div className="-space-y-px rounded-md shadow-sm">
                        <div>
                            <label htmlFor="username" className="sr-only">
                                Username
                            </label>
                            <input
                                id="username"
                                name="username"
                                type="text"
                                required
                                className="relative block w-full rounded-t-md border-0 py-2.5 px-3 ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:z-10 focus:ring-2 focus:ring-inset focus:ring-black sm:text-sm sm:leading-6"
                                placeholder="Username"
                                autoComplete="off"
                                autoFocus
                            />
                        </div>
                        <div>
                            <label htmlFor="password" className="sr-only">
                                Passphrase
                            </label>
                            <input
                                id="password"
                                name="password"
                                type="password"
                                required
                                className="relative block w-full rounded-b-md border-0 py-2.5 px-3 ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:z-10 focus:ring-2 focus:ring-inset focus:ring-black sm:text-sm sm:leading-6"
                                placeholder="Passphrase"
                            />
                        </div>
                    </div>

                    {error && (
                        <div className="text-sm text-red-500 text-center">
                            {error}
                        </div>
                    )}

                    <div>
                        <button
                            type="submit"
                            disabled={loading}
                            className="group relative flex w-full justify-center rounded-md bg-black px-3 py-2.5 text-sm font-semibold text-white hover:bg-gray-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black disabled:opacity-70 disabled:cursor-not-allowed transition-all"
                        >
                            {loading ? <Loader2 className="animate-spin h-5 w-5" /> : 'Sign in'}
                        </button>
                    </div>
                </form>

                <p className="text-center text-sm text-gray-500">
                    New here?{' '}
                    <Link href="/signup" className="font-semibold text-black hover:underline">
                        Create an account
                    </Link>
                </p>
            </div>
        </div>
    )
}
