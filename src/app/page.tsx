import { HabitGrid } from '@/components/HabitGrid'
import { createClient } from '@/lib/supabase/server'
import { signout } from '@/app/auth/actions'
import { LogOut, Settings } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'

export default async function Dashboard() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  return (
    <div className="min-h-screen bg-background text-foreground font-sans transition-colors duration-300">
      <header className="bg-white dark:bg-black border-b border-gray-200 dark:border-white/10 transition-colors duration-300">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Image src="/logo.png" alt="Trace Logo" width={28} height={28} className="rounded-full shadow-sm" />
            <h1 className="text-xl font-bold tracking-tight">Trace</h1>
            <span className="text-xs bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 px-2 py-0.5 rounded-full border border-gray-200 dark:border-gray-700">Weekly</span>
          </div>

          <div className="flex items-center gap-4">
            <Link href="/reports" className="text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white transition-colors">
              Reports
            </Link>
            <span className="text-sm text-gray-500 dark:text-gray-400 font-medium">
              {user?.user_metadata?.username}
            </span>
            <form action={signout}>
              <button title="Sign out" className="text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md">
                <LogOut className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <HabitGrid />
      </main>
    </div>
  )
}
