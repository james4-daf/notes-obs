'use client';

import { createClient } from '@/lib/supabase-client';
import { localDB, type Folder, type Note } from './local-db';

class SyncManager {
  private isSyncing = false;
  private syncQueue: Set<string> = new Set();
  private syncInterval: NodeJS.Timeout | null = null;

  async syncNoteToServer(noteId: string): Promise<void> {
    const note = await localDB.getNote(noteId);
    if (!note) return;

    const supabase = createClient();

    // If note has a folder_id, ensure the folder exists on server first
    let validFolderId: string | null = null;
    if (note.folder_id) {
      const folder = await localDB.getFolder(note.folder_id);
      if (folder) {
        // Sync folder to server first
        const { error: folderError } = await supabase.from('folders').upsert({
          id: folder.id,
          user_id: folder.user_id,
          name: folder.name,
          created_at: folder.created_at,
          updated_at: folder.updated_at,
        });

        if (!folderError) {
          // Verify folder exists on server
          const { data: serverFolder } = await supabase
            .from('folders')
            .select('id')
            .eq('id', note.folder_id)
            .maybeSingle();

          if (serverFolder) {
            validFolderId = note.folder_id;
          }
        }
      }
    }

    // Check if note exists on server first
    const { data: existingNote } = await supabase
      .from('notes')
      .select('id')
      .eq('id', noteId)
      .maybeSingle();

    const updateData: any = {
      title: note.title,
      content: note.content,
      updated_at: note.updated_at,
    };

    // Include folder_id only if valid (can be null to remove from folder)
    updateData.folder_id = validFolderId;

    let error;
    if (existingNote) {
      // Note exists - use update
      const result = await supabase
        .from('notes')
        .update(updateData)
        .eq('id', noteId);
      error = result.error;
    } else {
      // Note doesn't exist - use insert with all fields
      const insertData: any = {
        id: note.id,
        user_id: note.user_id,
        title: note.title,
        content: note.content,
        created_at: note.created_at,
        updated_at: note.updated_at,
      };

      // Only include folder_id if valid
      if (validFolderId) {
        insertData.folder_id = validFolderId;
      }

      const result = await supabase.from('notes').insert(insertData);
      error = result.error;
    }

    if (error) {
      throw error;
    }
  }

  async syncAllNotesFromServer(userId: string): Promise<void> {
    const supabase = createClient();
    const { data } = await supabase
      .from('notes')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });

    if (data) {
      await localDB.saveNotes(data);
    }
  }

  async syncAllFoldersFromServer(userId: string): Promise<void> {
    const supabase = createClient();
    const { data } = await supabase
      .from('folders')
      .select('*')
      .eq('user_id', userId)
      .order('name', { ascending: true });

    if (data) {
      await localDB.saveFolders(data);
    }
  }

  async syncFolderToServer(folderId: string): Promise<void> {
    const folder = await localDB.getFolder(folderId);
    if (!folder) return;

    const supabase = createClient();
    await supabase.from('folders').upsert({
      id: folder.id,
      user_id: folder.user_id,
      name: folder.name,
      created_at: folder.created_at,
      updated_at: folder.updated_at,
    });
  }

  async syncPendingChanges(userId: string): Promise<void> {
    if (this.isSyncing) return;
    this.isSyncing = true;

    try {
      // Sync any pending changes to server
      const notes = await localDB.getAllNotes(userId);
      const supabase = createClient();

      for (const note of notes) {
        await supabase
          .from('notes')
          .update({
            title: note.title,
            content: note.content,
            updated_at: note.updated_at,
          })
          .eq('id', note.id);
      }

      // Pull latest changes from server
      await this.syncAllNotesFromServer(userId);
    } finally {
      this.isSyncing = false;
    }
  }

  startAutoSync(userId: string, intervalMs: number = 5000): void {
    this.stopAutoSync();
    this.syncInterval = setInterval(() => {
      this.syncPendingChanges(userId).catch(() => {
        // Silently handle sync errors
      });
    }, intervalMs);
  }

  stopAutoSync(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
  }

  queueSync(noteId: string): void {
    this.syncQueue.add(noteId);
    // Debounce sync - wait a bit before syncing
    setTimeout(() => {
      this.syncQueue.delete(noteId);
    }, 2000);
  }
}

export const syncManager = new SyncManager();
