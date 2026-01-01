export interface User {
    id: string
    username: string
}

export interface Habit {
    id: string
    user_id: string
    title: string
    description?: string | null
    reminder_time?: string | null
    missed_streak: number
    archived: boolean
    created_at: string
}

export interface HabitLog {
    id: string
    habit_id: string
    date: string // YYYY-MM-DD
    status: 'completed' | 'skipped'
    created_at: string
}

export type WeekView = 'current' | 'prev' | 'next'
