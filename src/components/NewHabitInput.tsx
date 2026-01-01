'use client'

import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useHabitStore } from '@/stores/useHabitStore'

export function NewHabitInput() {
    const [title, setTitle] = useState('')
    const addHabit = useHabitStore((state) => state.addHabit)

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!title.trim()) return

        await addHabit(title)
        setTitle('')
    }

    return (
        <form onSubmit={handleSubmit} className="flex items-center gap-2 mt-4 text-sm">
            <Plus className="w-4 h-4 text-gray-400" />
            <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Add a new habit..."
                className="flex-1 bg-transparent border-none outline-none placeholder:text-gray-400 focus:ring-0 p-0"
            />
        </form>
    )
}
