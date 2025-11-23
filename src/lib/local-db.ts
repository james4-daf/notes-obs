'use client'

interface Note {
    id: string
    title: string | null
    content: string | null
    user_id: string
    folder_id: string | null
    created_at: string
    updated_at: string
}

interface Folder {
    id: string
    name: string
    user_id: string
    created_at: string
    updated_at: string
}

const DB_NAME = 'obsidian-clone-db'
const DB_VERSION = 2
const STORE_NAME = 'notes'
const FOLDER_STORE_NAME = 'folders'

class LocalDB {
    private db: IDBDatabase | null = null

    async init(): Promise<void> {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, DB_VERSION)

            request.onerror = () => reject(request.error)
            request.onsuccess = () => {
                this.db = request.result
                resolve()
            }

            request.onupgradeneeded = (event) => {
                const db = (event.target as IDBOpenDBRequest).result
                const transaction = (event.target as IDBOpenDBRequest).transaction!
                
                // Create notes store
                if (!db.objectStoreNames.contains(STORE_NAME)) {
                    const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' })
                    store.createIndex('user_id', 'user_id', { unique: false })
                    store.createIndex('folder_id', 'folder_id', { unique: false })
                    store.createIndex('updated_at', 'updated_at', { unique: false })
                } else {
                    // Add folder_id index if upgrading
                    const store = transaction.objectStore(STORE_NAME)
                    if (!store.indexNames.contains('folder_id')) {
                        store.createIndex('folder_id', 'folder_id', { unique: false })
                    }
                }
                
                // Create folders store
                if (!db.objectStoreNames.contains(FOLDER_STORE_NAME)) {
                    const folderStore = db.createObjectStore(FOLDER_STORE_NAME, { keyPath: 'id' })
                    folderStore.createIndex('user_id', 'user_id', { unique: false })
                }
            }
        })
    }

    async getAllNotes(userId: string): Promise<Note[]> {
        await this.ensureInit()
        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction([STORE_NAME], 'readonly')
            const store = transaction.objectStore(STORE_NAME)
            const index = store.index('user_id')
            const request = index.getAll(userId)

            request.onerror = () => reject(request.error)
            request.onsuccess = () => {
                const notes = request.result.sort(
                    (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
                )
                resolve(notes)
            }
        })
    }

    async getNote(id: string): Promise<Note | null> {
        await this.ensureInit()
        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction([STORE_NAME], 'readonly')
            const store = transaction.objectStore(STORE_NAME)
            const request = store.get(id)

            request.onerror = () => reject(request.error)
            request.onsuccess = () => resolve(request.result || null)
        })
    }

    async saveNote(note: Note): Promise<void> {
        await this.ensureInit()
        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction([STORE_NAME], 'readwrite')
            const store = transaction.objectStore(STORE_NAME)
            const request = store.put(note)

            request.onerror = () => reject(request.error)
            request.onsuccess = () => resolve()
        })
    }

    async saveNotes(notes: Note[]): Promise<void> {
        await this.ensureInit()
        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction([STORE_NAME], 'readwrite')
            const store = transaction.objectStore(STORE_NAME)
            let completed = 0
            let hasError = false

            notes.forEach((note) => {
                const request = store.put(note)
                request.onerror = () => {
                    if (!hasError) {
                        hasError = true
                        reject(request.error)
                    }
                }
                request.onsuccess = () => {
                    completed++
                    if (completed === notes.length && !hasError) {
                        resolve()
                    }
                }
            })
        })
    }

    async deleteNote(id: string): Promise<void> {
        await this.ensureInit()
        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction([STORE_NAME], 'readwrite')
            const store = transaction.objectStore(STORE_NAME)
            const request = store.delete(id)

            request.onerror = () => reject(request.error)
            request.onsuccess = () => resolve()
        })
    }

    async clearUserNotes(userId: string): Promise<void> {
        await this.ensureInit()
        const notes = await this.getAllNotes(userId)
        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction([STORE_NAME], 'readwrite')
            const store = transaction.objectStore(STORE_NAME)
            let completed = 0
            let hasError = false

            notes.forEach((note) => {
                const request = store.delete(note.id)
                request.onerror = () => {
                    if (!hasError) {
                        hasError = true
                        reject(request.error)
                    }
                }
                request.onsuccess = () => {
                    completed++
                    if (completed === notes.length && !hasError) {
                        resolve()
                    }
                }
            })
        })
    }

    // Folder methods
    async getAllFolders(userId: string): Promise<Folder[]> {
        await this.ensureInit()
        return new Promise((resolve, reject) => {
            // Check if folders store exists
            if (!this.db!.objectStoreNames.contains(FOLDER_STORE_NAME)) {
                resolve([]) // Return empty array if folders store doesn't exist yet
                return
            }

            const transaction = this.db!.transaction([FOLDER_STORE_NAME], 'readonly')
            const store = transaction.objectStore(FOLDER_STORE_NAME)
            const index = store.index('user_id')
            const request = index.getAll(userId)

            request.onerror = () => reject(request.error)
            request.onsuccess = () => {
                const folders = request.result.sort(
                    (a, b) => a.name.localeCompare(b.name)
                )
                resolve(folders)
            }
        })
    }

    async getFolder(id: string): Promise<Folder | null> {
        await this.ensureInit()
        return new Promise((resolve, reject) => {
            if (!this.db!.objectStoreNames.contains(FOLDER_STORE_NAME)) {
                resolve(null)
                return
            }

            const transaction = this.db!.transaction([FOLDER_STORE_NAME], 'readonly')
            const store = transaction.objectStore(FOLDER_STORE_NAME)
            const request = store.get(id)

            request.onerror = () => reject(request.error)
            request.onsuccess = () => resolve(request.result || null)
        })
    }

    async saveFolder(folder: Folder): Promise<void> {
        await this.ensureInit()
        return new Promise((resolve, reject) => {
            // If folders store doesn't exist, we need to upgrade the database
            if (!this.db!.objectStoreNames.contains(FOLDER_STORE_NAME)) {
                reject(new Error('Folders store does not exist. Database needs upgrade.'))
                return
            }

            const transaction = this.db!.transaction([FOLDER_STORE_NAME], 'readwrite')
            const store = transaction.objectStore(FOLDER_STORE_NAME)
            const request = store.put(folder)

            request.onerror = () => reject(request.error)
            request.onsuccess = () => resolve()
        })
    }

    async saveFolders(folders: Folder[]): Promise<void> {
        await this.ensureInit()
        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction([FOLDER_STORE_NAME], 'readwrite')
            const store = transaction.objectStore(FOLDER_STORE_NAME)
            let completed = 0
            let hasError = false

            folders.forEach((folder) => {
                const request = store.put(folder)
                request.onerror = () => {
                    if (!hasError) {
                        hasError = true
                        reject(request.error)
                    }
                }
                request.onsuccess = () => {
                    completed++
                    if (completed === folders.length && !hasError) {
                        resolve()
                    }
                }
            })
        })
    }

    async deleteFolder(id: string): Promise<void> {
        await this.ensureInit()
        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction([FOLDER_STORE_NAME], 'readwrite')
            const store = transaction.objectStore(FOLDER_STORE_NAME)
            const request = store.delete(id)

            request.onerror = () => reject(request.error)
            request.onsuccess = () => resolve()
        })
    }

    async getNotesByFolder(folderId: string | null, userId: string): Promise<Note[]> {
        await this.ensureInit()
        const allNotes = await this.getAllNotes(userId)
        return allNotes.filter((note) => note.folder_id === folderId)
    }

    private async ensureInit(): Promise<void> {
        if (!this.db) {
            await this.init()
        }
    }
}

export const localDB = new LocalDB()
export type { Note, Folder }

