'use client'

import { useEffect, useMemo, useState } from 'react'
import { useHabitStore } from '@/stores/useHabitStore'
import { format, addDays, subDays, startOfWeek, isSameDay, isBefore, isAfter, startOfDay } from 'date-fns'
import { Check, X, Settings, ChevronLeft, ChevronRight, Trash2, Moon, Sun, XCircle } from 'lucide-react'
import { NewHabitInput } from './NewHabitInput'
import { clsx } from 'clsx'
import { useTheme } from 'next-themes'

export function HabitGrid() {
    const { habits, logs, currentWeekStart, fetchHabits, toggleHabit, setWeek, deleteHabit } = useHabitStore()
    const { theme, setTheme } = useTheme()

    const [mounted, setMounted] = useState(false)

    useEffect(() => {
        fetchHabits()
        setMounted(true)
    }, [])

    const weekDays = useMemo(() => {
        const start = startOfWeek(currentWeekStart, { weekStartsOn: 1 }) // Monday start
        return Array.from({ length: 7 }).map((_, i) => addDays(start, i))
    }, [currentWeekStart])

    const goToPrevWeek = () => setWeek(addDays(currentWeekStart, -7))
    const goToNextWeek = () => setWeek(addDays(currentWeekStart, 7))
    const goToToday = () => setWeek(new Date())

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between pb-2">
                <div className="flex items-center gap-2">
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {format(weekDays[0], 'MMM d')} — {format(weekDays[6], 'MMM d, yyyy')}
                    </h2>
                </div>
                <div className="flex items-center bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-1 shadow-sm">
                    <button
                        onClick={() => {
                            const newTheme = theme === 'dark' ? 'light' : 'dark'
                            console.log('Switching theme to:', newTheme)
                            setTheme(newTheme)
                        }}
                        className="p-1.5 hover:bg-gray-100 dark:hover:bg-white/10 rounded-md transition-colors mr-1 border-r border-gray-100 dark:border-white/10"
                        title="Toggle Theme"
                    >
                        {!mounted ? (
                            <div className="w-4 h-4" />
                        ) : theme === 'dark' ? (
                            <Sun className="w-4 h-4 text-yellow-500" />
                        ) : (
                            <Moon className="w-4 h-4 text-gray-600" />
                        )}
                    </button>
                    <button
                        onClick={goToPrevWeek}
                        className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md transition-colors"
                        title="Previous Week"
                    >
                        <ChevronLeft className="w-4 h-4 text-gray-600 dark:text-white" />
                    </button>
                    <button
                        onClick={goToToday}
                        className="px-3 py-1 text-xs font-medium hover:bg-gray-100 dark:hover:bg-white/10 rounded-md transition-colors border-x border-gray-100 dark:border-white/10 text-gray-700 dark:text-white"
                    >
                        Today
                    </button>
                    <button
                        onClick={goToNextWeek}
                        className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md transition-colors"
                        title="Next Week"
                    >
                        <ChevronRight className="w-4 h-4 text-gray-600 dark:text-white" />
                    </button>
                </div>
            </div>

            <div className="w-full overflow-x-auto pb-4 scrollbar-hide">
                <div className="min-w-[800px]">
                    {/* Header */}
                    <div className="grid grid-cols-[200px_repeat(7,1fr)] gap-px bg-gray-200 dark:bg-white/20 border border-gray-200 dark:border-white/20 rounded-t-md overflow-hidden">
                        <div className="bg-gray-50 dark:bg-black p-3 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-white/70">
                            Habit
                        </div>
                        {weekDays.map((day) => (
                            <div key={day.toString()} className="bg-gray-50 dark:bg-gray-900 p-3 text-center">
                                <div className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-white/70">
                                    {format(day, 'EEE')}
                                </div>
                                <div className={clsx("text-sm font-medium mt-1",
                                    isSameDay(day, new Date()) ? "text-blue-600 dark:text-blue-400" : "text-gray-900 dark:text-gray-100"
                                )}>
                                    {format(day, 'd')}
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Rows */}
                    <div className="border-x border-b border-gray-200 dark:border-white/20 bg-white dark:bg-black rounded-b-md shadow-sm">
                        {habits.map((habit) => {
                            const habitLogs = logs[habit.id] || []
                            const doneThisWeek = weekDays.filter(day =>
                                habitLogs.some(l => l.date === format(day, 'yyyy-MM-dd') && l.status === 'completed')
                            ).length
                            const scorePercent = Math.round((doneThisWeek / 7) * 100)

                            return (
                                <div key={habit.id} className="grid grid-cols-[200px_repeat(7,1fr)] gap-px bg-gray-200 dark:bg-white/20 border-t first:border-t-0 border-gray-200 dark:border-white/20 group">
                                    <div className="bg-white dark:bg-black p-3 flex flex-col justify-center gap-1 text-sm font-medium text-gray-900 dark:text-gray-100 group-hover:bg-gray-50 dark:group-hover:bg-gray-900/50 transition-colors">
                                        <div className="flex items-center justify-between w-full">
                                            <span className="truncate flex-1" title={habit.title}>{habit.title}</span>
                                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                                                <button
                                                    onClick={() => {
                                                        if (confirm(`Delete "${habit.title}"?`)) deleteHabit(habit.id)
                                                    }}
                                                    className="p-1 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors text-gray-400 hover:text-red-500 dark:hover:text-red-400"
                                                    title="Delete Habit"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2 mt-0.5">
                                            <div className="flex-1 h-1 bg-gray-100 dark:bg-white/10 rounded-full overflow-hidden">
                                                <div
                                                    className="h-full bg-green-500 dark:bg-green-600 transition-all duration-500"
                                                    style={{ width: `${scorePercent}%` }}
                                                />
                                            </div>
                                            <span className="text-[10px] text-gray-400 dark:text-white/40 font-mono flex-shrink-0">
                                                {doneThisWeek}/7 • {scorePercent}%
                                            </span>
                                        </div>
                                    </div>
                                    {weekDays.map((day) => {
                                        const dateStr = format(day, 'yyyy-MM-dd')
                                        const log = logs[habit.id]?.find(l => l.date === dateStr)
                                        const isCompleted = log?.status === 'completed'
                                        const isToday = isSameDay(day, new Date())
                                        const isPast = isBefore(day, startOfDay(new Date())) && !isToday
                                        const isMissed = !isCompleted && isPast

                                        // Lock logic: tomorrow and beyond, or older than 7 days
                                        const isFuture = isAfter(startOfDay(day), startOfDay(new Date()))
                                        const isTooOld = isBefore(startOfDay(day), startOfDay(subDays(new Date(), 7)))
                                        const isLocked = isFuture || isTooOld

                                        return (
                                            <div
                                                key={day.toString()}
                                                className={clsx(
                                                    "bg-white dark:bg-black p-0 relative transition-colors",
                                                    isToday && "bg-blue-50/30 dark:bg-blue-900/10",
                                                    isLocked && "opacity-60 grayscale-[0.3]"
                                                )}
                                            >
                                                <button
                                                    onClick={() => !isLocked && toggleHabit(habit.id, day)}
                                                    disabled={isLocked}
                                                    title={isLocked ? (isFuture ? "Tomorrow/Future" : "Locked (older than 7 days)") : ""}
                                                    className={clsx(
                                                        "w-full h-full flex items-center justify-center transition-all min-h-[56px] border-2 border-transparent",
                                                        isCompleted ? "bg-green-500 dark:bg-green-600 hover:bg-green-600 dark:hover:bg-green-500" :
                                                            isMissed ? "bg-red-50/50 dark:bg-red-900/10 hover:bg-gray-50 dark:hover:bg-gray-900" :
                                                                "hover:bg-gray-50 dark:hover:bg-gray-900",
                                                        isToday && !isCompleted && "border-blue-200 dark:border-blue-800",
                                                        isLocked && "cursor-not-allowed"
                                                    )}
                                                >
                                                    {isCompleted && <Check className={clsx("w-6 h-6 stroke-[3px]", isLocked ? "text-white/70" : "text-white")} />}
                                                    {isMissed && <X className="w-5 h-5 text-red-400/50 dark:text-red-500/30 font-bold" />}
                                                    {isLocked && !isCompleted && !isMissed && <div className="w-1 h-1 rounded-full bg-gray-300 dark:bg-gray-700" />}
                                                </button>
                                            </div>
                                        )
                                    })}
                                </div>
                            )
                        })}

                        {/* Empty state or loader */}
                        {habits.length === 0 && (
                            <div className="p-8 text-center text-gray-500 dark:text-white/50 text-sm">
                                No habits yet. Add one below!
                            </div>
                        )}
                    </div>

                    <NewHabitInput />
                </div>
            </div>
        </div>
    )
}
