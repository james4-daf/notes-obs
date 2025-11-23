'use client'

import { localDB, type Note } from './local-db'

interface CachedNote extends Note {
    lastAccessed: number
}

class NoteCache {
    private cache: Map<string, CachedNote> = new Map()
    private readonly MAX_CACHE_SIZE = 10

    get(noteId: string): Note | null {
        const cached = this.cache.get(noteId)
        if (cached) {
            // Update last accessed time
            cached.lastAccessed = Date.now()
            return cached
        }
        return null
    }

    set(note: Note): void {
        // If cache is full, remove least recently accessed
        if (this.cache.size >= this.MAX_CACHE_SIZE && !this.cache.has(note.id)) {
            const entries = Array.from(this.cache.entries())
            entries.sort((a, b) => a[1].lastAccessed - b[1].lastAccessed)
            // Remove the least recently accessed note
            this.cache.delete(entries[0][0])
        }

        this.cache.set(note.id, {
            ...note,
            lastAccessed: Date.now(),
        })
    }

    async getOrLoad(noteId: string): Promise<Note | null> {
        // Check cache first (instant!)
        const cached = this.get(noteId)
        if (cached) {
            return cached
        }

        // Load from IndexedDB
        const note = await localDB.getNote(noteId)
        if (note) {
            this.set(note)
        }
        return note
    }

    invalidate(noteId: string): void {
        this.cache.delete(noteId)
    }

    clear(): void {
        this.cache.clear()
    }

    // Preload notes into cache
    async preloadNotes(noteIds: string[]): Promise<void> {
        const loadPromises = noteIds.map(async (id) => {
            if (!this.cache.has(id)) {
                const note = await localDB.getNote(id)
                if (note) {
                    this.set(note)
                }
            }
        })
        await Promise.all(loadPromises)
    }
}

export const noteCache = new NoteCache()

