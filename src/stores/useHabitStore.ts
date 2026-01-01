import { create } from 'zustand'
import { supabase } from '@/lib/supabase' // Use client-side client
import { Habit, HabitLog } from '@/types'
import { format } from 'date-fns'

interface HabitState {
    habits: Habit[]
    logs: Record<string, HabitLog[]> // Key: habitId, Value: Logs
    currentWeekStart: Date
    isLoading: boolean

    fetchHabits: () => Promise<void>
    addHabit: (title: string) => Promise<void>
    deleteHabit: (habitId: string) => Promise<void>
    toggleHabit: (habitId: string, date: Date) => Promise<void>
    setWeek: (date: Date) => void
}

export const useHabitStore = create<HabitState>((set, get) => ({
    habits: [],
    logs: {},
    currentWeekStart: new Date(), // Logic to get start of week should be applied in component or here
    isLoading: false,

    fetchHabits: async () => {
        set({ isLoading: true })

        let { data: { user } } = await supabase.auth.getUser()

        // Fallback to session if getUser fails
        if (!user) {
            const { data: { session } } = await supabase.auth.getSession()
            user = session?.user || null
        }

        if (!user) {
            console.warn('No active session found in fetchHabits')
            set({ isLoading: false })
            return
        }

        // Ensure user profile exists (Self-healing for old accounts)
        const { data: profile } = await supabase.from('users').select('id').eq('id', user.id).single()
        if (!profile) {
            console.log('Profile missing, creating for:', user.id)
            await supabase.from('users').insert({
                id: user.id,
                username: user.user_metadata?.username || 'user'
            })
        }

        const { data: habits, error: habitsError } = await supabase
            .from('habits')
            .select('*')
            .eq('archived', false)
            .order('created_at', { ascending: true })

        if (habitsError) {
            console.error('Error fetching habits:', habitsError)
            set({ isLoading: false })
            return
        }

        // Fetch logs for these habits
        // Optimization: filter by date range if needed, but for now fetch all or recent
        const { data: logs, error: logsError } = await supabase
            .from('habit_logs')
            .select('*')
            .in('habit_id', habits.map(h => h.id))

        if (logsError) {
            console.error('Error fetching logs:', logsError)
            set({ isLoading: false })
            return
        }

        // Group logs by habitId
        const logsRecord: Record<string, HabitLog[]> = {}
        logs.forEach((log: HabitLog) => {
            if (!logsRecord[log.habit_id]) logsRecord[log.habit_id] = []
            logsRecord[log.habit_id].push(log)
        })

        set({ habits, logs: logsRecord, isLoading: false })
    },

    addHabit: async (title: string) => {
        let { data: { user } } = await supabase.auth.getUser()

        if (!user) {
            const { data: { session } } = await supabase.auth.getSession()
            user = session?.user || null
        }

        if (!user) {
            console.error('Action failed: No authenticated user found. Try refreshing the page.')
            alert('Please sign in again to add habits.')
            return
        }

        const { data, error } = await supabase
            .from('habits')
            .insert({ title, user_id: user.id })
            .select()
            .single()

        if (error) {
            console.error('Error adding habit:', error.message, error.details, error.hint)
            return
        }

        set((state) => ({ habits: [...state.habits, data] }))
    },

    deleteHabit: async (habitId: string) => {
        const { error } = await supabase
            .from('habits')
            .delete()
            .eq('id', habitId)

        if (error) {
            console.error('Error deleting habit:', error.message)
            return
        }

        set((state) => ({
            habits: state.habits.filter((h) => h.id !== habitId),
            logs: { ...state.logs, [habitId]: [] }
        }))
    },

    toggleHabit: async (habitId: string, date: Date) => {
        const dateStr = format(date, 'yyyy-MM-dd')
        const { logs } = get()

        const existingLog = logs[habitId]?.find((l) => l.date === dateStr)

        // Optimistic update
        if (existingLog) {
            // Remove logic
            set((state) => ({
                logs: {
                    ...state.logs,
                    [habitId]: state.logs[habitId].filter((l) => l.date !== dateStr)
                }
            }))

            await supabase
                .from('habit_logs')
                .delete()
                .eq('id', existingLog.id)
        } else {
            // Add completion logic
            // Fake ID for optimistic? simpler to just wait or handle ID later. 
            // For accurate optimistic, we need to know we can revert.

            // Let's do optimistic with fake ID then replace? Or just "fire and forget" if we assume success.
            // But we need the real ID to delete it later.

            // Simple approach: Immediate UI update (optimistic), then DB request. 
            // If we need the ID, we wait for DB, but that feels slow.
            // Solution: Fetch logs again? Or return data from insert.

            const tempId = crypto.randomUUID()
            const newLog: HabitLog = {
                id: tempId,
                habit_id: habitId,
                date: dateStr,
                status: 'completed',
                created_at: new Date().toISOString()
            }

            set((state) => ({
                logs: {
                    ...state.logs,
                    [habitId]: [...(state.logs[habitId] || []), newLog]
                }
            }))

            const { data, error } = await supabase
                .from('habit_logs')
                .insert({ habit_id: habitId, date: dateStr, status: 'completed' })
                .select()
                .single()

            if (error) {
                // Revert
                set((state) => ({
                    logs: {
                        ...state.logs,
                        [habitId]: state.logs[habitId].filter((l) => l.id !== tempId)
                    }
                }))
                console.error('Error toggling habit:', error)
            } else {
                // Update the optimistic log with real ID
                set((state) => ({
                    logs: {
                        ...state.logs,
                        [habitId]: state.logs[habitId].map(l => l.id === tempId ? data : l)
                    }
                }))
            }
        }
    },

    setWeek: (date: Date) => set({ currentWeekStart: date }),
}))
