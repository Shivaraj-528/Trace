'use client'

import { useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Habit, HabitLog } from '@/types'
import { format, subDays, startOfWeek, endOfWeek, isWithinInterval, startOfMonth, endOfMonth } from 'date-fns'
import Link from 'next/link'
import { ArrowLeft, TrendingUp, Calendar, CheckCircle } from 'lucide-react'
import { clsx } from 'clsx'

// Separate client mostly to avoid store complexity for just this page, 
// or reuse store? Reusing store is better if data is already there.
// But store only fetches "active" or "recent" usually?
// Let's implement a specific fetch here for now or use the store if convenient.
// We'll fetch all logs for reports to be accurate.

export default function ReportsPage() {
    const [habits, setHabits] = useState<Habit[]>([])
    const [logs, setLogs] = useState<HabitLog[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        async function loadData() {
            // const supabase = createClient()

            const { data: habitsData } = await supabase.from('habits').select('*').eq('archived', false)
            const { data: logsData } = await supabase.from('habit_logs').select('*')

            if (habitsData) setHabits(habitsData)
            if (logsData) setLogs(logsData)
            setLoading(false)
        }
        loadData()
    }, [])

    const stats = useMemo(() => {
        if (!habits.length) return []

        const now = new Date()
        const thisWeekStart = startOfWeek(now)
        const thisWeekEnd = endOfWeek(now)
        const thisMonthStart = startOfMonth(now)
        const thisMonthEnd = endOfMonth(now)

        return habits.map(habit => {
            const habitLogs = logs.filter(l => l.habit_id === habit.id)

            // Weekly Completion
            const weekLogs = habitLogs.filter(l => isWithinInterval(new Date(l.date), { start: thisWeekStart, end: thisWeekEnd }))
            const weeklyRate = Math.round((weekLogs.length / 7) * 100)

            // Monthly Completion
            const monthLogs = habitLogs.filter(l => isWithinInterval(new Date(l.date), { start: thisMonthStart, end: thisMonthEnd }))
            const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() // Simple approx or exact
            const monthlyRate = Math.round((monthLogs.length / daysInMonth) * 100)

            // Total
            const total = habitLogs.length

            // Current Streak (Simplified: check consecutive days backwards from yesterday/today)
            let streak = 0
            let checkDate = now
            // Check today
            if (habitLogs.some(l => l.date === format(checkDate, 'yyyy-MM-dd'))) {
                streak++
            }
            // Check backwards
            for (let i = 1; i < 365; i++) {
                checkDate = subDays(now, i)
                if (habitLogs.some(l => l.date === format(checkDate, 'yyyy-MM-dd'))) {
                    streak++
                } else {
                    // Allow today to be missed if checking yesterday? 
                    // If today is missed and yesterday is done, streak is valid.
                    // If today is done, include it.
                    // If today is missed, streak starts from yesterday?
                    // Logic: If today has log, good. If not, check yesterday. 
                    // Wait, the loop checks simply.
                    // Let's rely on "missed_streak" from DB if we implemented it, otherwise calc.
                    break
                }
            }

            return {
                ...habit,
                weeklyRate,
                monthlyRate,
                total,
                streak
            }
        })
    }, [habits, logs])

    if (loading) {
        return <div className="min-h-screen flex items-center justify-center p-8 bg-background text-foreground transition-colors duration-300">Loading reports...</div>
    }

    return (
        <div className="min-h-screen bg-background text-foreground font-sans p-4 sm:p-8 transition-colors duration-300">
            <div className="max-w-4xl mx-auto">
                <div className="flex items-center gap-4 mb-8">
                    <Link href="/" className="p-2 hover:bg-gray-200 dark:hover:bg-gray-800 rounded-full transition-colors">
                        <ArrowLeft className="w-5 h-5" />
                    </Link>
                    <h1 className="text-2xl font-bold tracking-tight">Weekly & Monthly Reports</h1>
                </div>

                {stats.length > 0 && (
                    <div className="bg-black dark:bg-[#111] text-white p-6 rounded-xl mb-8 shadow-lg flex items-center justify-between overflow-hidden relative border border-gray-800">
                        <div className="relative z-10">
                            <h2 className="text-lg font-semibold opacity-80 uppercase tracking-widest text-xs mb-1">Weekly Summary</h2>
                            <p className="text-xl font-medium">
                                You completed <span className="text-green-400 font-bold">{Math.round(stats.reduce((acc, s) => acc + s.weeklyRate, 0) / stats.length)}%</span> of your habits this week.
                            </p>
                            <p className="text-sm text-gray-400 dark:text-white/60 mt-1">Keep it up! Your longest streak is {Math.max(...stats.map(s => s.streak))} days.</p>
                        </div>
                        <CheckCircle className="w-24 h-24 absolute -right-4 -bottom-4 text-white opacity-5 rotate-12" />
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {stats.map(stat => (
                        <div key={stat.id} className="bg-white dark:bg-black p-6 rounded-lg shadow-sm border border-gray-100 dark:border-white/10 flex flex-col gap-4">
                            <div>
                                <h3 className="text-lg font-semibold">{stat.title}</h3>
                                <p className="text-sm text-gray-500 dark:text-gray-400">Started {format(new Date(stat.created_at), 'MMM d, yyyy')}</p>
                            </div>

                            <div className="space-y-2 mt-2">
                                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 px-1">
                                    <span>Last 7 Days Trend</span>
                                    <span>{stat.weeklyRate}%</span>
                                </div>
                                <div className="flex items-end gap-1.5 h-12 px-1">
                                    {Array.from({ length: 7 }).map((_, i) => {
                                        const d = subDays(new Date(), 6 - i)
                                        const dStr = format(d, 'yyyy-MM-dd')
                                        const hasLog = logs.some(l => l.habit_id === stat.id && l.date === dStr)
                                        return (
                                            <div
                                                key={i}
                                                title={format(d, 'MMM d')}
                                                className={clsx(
                                                    "flex-1 rounded-t-sm transition-all animate-in fade-in slide-in-from-bottom-2 duration-500",
                                                    hasLog ? "bg-green-500 h-full" : "bg-gray-100 dark:bg-white/5 h-2"
                                                )}
                                                style={{ transitionDelay: `${i * 100}ms` }}
                                            />
                                        )
                                    })}
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4 mt-2">
                                <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-md text-center border border-blue-100 dark:border-blue-900/30">
                                    <span className="block text-xs uppercase tracking-wider text-blue-500 dark:text-blue-400 font-semibold mb-1">Week</span>
                                    <span className="text-xl font-bold text-blue-700 dark:text-blue-300">{stat.weeklyRate}%</span>
                                </div>
                                <div className="bg-purple-50 dark:bg-purple-900/20 p-3 rounded-md text-center border border-purple-100 dark:border-purple-900/30">
                                    <span className="block text-xs uppercase tracking-wider text-purple-500 dark:text-purple-400 font-semibold mb-1">Month</span>
                                    <span className="text-xl font-bold text-purple-700 dark:text-purple-300">{stat.monthlyRate}%</span>
                                </div>
                            </div>

                            <div className="flex items-center justify-between text-sm pt-4 border-t border-gray-100 dark:border-white/10 mt-2">
                                <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                                    <TrendingUp className="w-4 h-4" />
                                    <span>Streak: {stat.streak} days</span>
                                </div>
                                <div className="flex items-center gap-2 text-gray-600 dark:text-white/60">
                                    <CheckCircle className="w-4 h-4" />
                                    <span>Total: {stat.total}</span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {stats.length === 0 && (
                    <div className="text-center text-gray-500 py-12">
                        No habits found to report on.
                    </div>
                )}
            </div>
        </div>
    )
}
