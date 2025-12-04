'use client';

import { Editor } from '@/components/editor/Editor';
import { useTabs } from '@/contexts/TabsContext';
import { localDB, type Folder } from '@/lib/local-db';
import { noteCache } from '@/lib/note-cache';
import { createClient } from '@/lib/supabase-client';
import { syncManager } from '@/lib/sync-manager';
import { Folder as FolderIcon, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useDebouncedCallback } from 'use-debounce';

interface NotePageClientProps {
  note: {
    id: string;
    title: string | null;
    content: string | null;
  };
}

export default function NotePageClient({ note }: NotePageClientProps) {
  const [content, setContent] = useState(note.content || '');
  const [title, setTitle] = useState(note.title || '');
  const [folderId, setFolderId] = useState<string | null>(null);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [hasBeenCreated, setHasBeenCreated] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const supabase = createClient();
  const { openTab } = useTabs();

  // Check if this is a new note (empty title and content)
  const isNewNote = !note.title && !note.content;

  // Load folders and note folder
  useEffect(() => {
    const loadData = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      setUserId(user.id);

      const [allFolders, localNote] = await Promise.all([
        localDB.getAllFolders(user.id),
        noteCache.getOrLoad(note.id),
      ]);

      setFolders(allFolders);
      if (localNote) {
        setFolderId(localNote.folder_id);
      }
    };
    loadData();

    // Listen for folder updates
    const handleFolderUpdate = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const updatedFolders = await localDB.getAllFolders(user.id);
        setFolders(updatedFolders);
      }
    };

    window.addEventListener('folder-updated', handleFolderUpdate);
    return () => {
      window.removeEventListener('folder-updated', handleFolderUpdate);
    };
  }, [note.id, supabase]);

  // Update local state when note prop changes (e.g., from server sync)
  useEffect(() => {
    setContent(note.content || '');
    setTitle(note.title || '');
    // If note has content, it's been created
    if (note.title || note.content) {
      setHasBeenCreated(true);
    }
    // Update tab title (only if title changed to avoid unnecessary updates)
    if (note.title) {
      openTab(note.id, note.title);
    }
  }, [note.id, note.content, note.title, openTab]);

  // Auto-focus title input for new notes
  useEffect(() => {
    if (isNewNote && titleInputRef.current) {
      // Small delay to ensure the input is rendered
      setTimeout(() => {
        titleInputRef.current?.focus();
      }, 0);
    }
  }, [isNewNote]);

  const saveNote = useDebouncedCallback(
    async (newContent: string, newTitle: string) => {
      setIsSaving(true);

      // Check if note exists, create if it doesn't
      let localNote = await noteCache.getOrLoad(note.id);

      if (!localNote) {
        // Create note lazily - user started typing
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) {
          setIsSaving(false);
          return;
        }

        localNote = {
          id: note.id,
          user_id: user.id,
          folder_id: null,
          title: newTitle || null,
          content: newContent,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        setHasBeenCreated(true);

        // Notify sidebar to add this note
        window.dispatchEvent(
          new CustomEvent('note-created', { detail: localNote }),
        );
      }

      // Update note
      const updatedNote = {
        ...localNote,
        content: newContent,
        title: newTitle || null,
        folder_id: folderId,
        updated_at: new Date().toISOString(),
      };

      // Update cache immediately (instant!)
      noteCache.set(updatedNote);
      // Then save to IndexedDB
      await localDB.saveNote(updatedNote);

      // Notify sidebar to update
      window.dispatchEvent(
        new CustomEvent('note-updated', { detail: updatedNote }),
      );

      setIsSaving(false);

      // Sync to server in background (non-blocking)
      if (hasBeenCreated || newTitle || newContent) {
        syncManager.queueSync(note.id);
        syncManager.syncNoteToServer(note.id).catch(() => {
          // Silently handle sync errors
        });
      }
    },
    500,
  ); // Reduced debounce for faster local saves

  const handleContentChange = (value: string) => {
    setContent(value);
    saveNote(value, title);
  };

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTitle = e.target.value;
    setTitle(newTitle);
    // Update tab title immediately
    openTab(note.id, newTitle || null);
    saveNote(content, newTitle);
  };

  const handleFolderChange = async (newFolderId: string | null) => {
    setFolderId(newFolderId);

    // Update note immediately
    const localNote = await noteCache.getOrLoad(note.id);
    if (localNote) {
      const updatedNote = {
        ...localNote,
        folder_id: newFolderId,
        updated_at: new Date().toISOString(),
      };
      noteCache.set(updatedNote);
      await localDB.saveNote(updatedNote);

      // Notify sidebar
      window.dispatchEvent(
        new CustomEvent('note-updated', { detail: updatedNote }),
      );

      // Sync to server
      syncManager.queueSync(note.id);
      syncManager.syncNoteToServer(note.id).catch(() => {
        // Silently handle sync errors
      });
    }
  };

  const handleDelete = async () => {
    if (
      !confirm(
        'Are you sure you want to delete this note? This action cannot be undone.',
      )
    ) {
      return;
    }

    setIsDeleting(true);

    try {
      // Delete from cache
      noteCache.invalidate(note.id);

      // Delete from local DB
      await localDB.deleteNote(note.id);

      // Delete from server
      const { error } = await supabase.from('notes').delete().eq('id', note.id);

      // Notify sidebar to remove note
      window.dispatchEvent(
        new CustomEvent('note-deleted', { detail: { id: note.id } }),
      );

      // Navigate to home
      router.push('/');
    } catch (error) {
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex h-full flex-col bg-[var(--bg-primary)]">
      <div className="border-b border-[var(--border-primary)] px-4 md:px-8 py-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-4">
          <input
            ref={titleInputRef}
            type="text"
            value={title}
            onChange={handleTitleChange}
            placeholder="Note title"
            className="flex-1 bg-transparent text-xl md:text-2xl font-bold text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <div className="flex items-center gap-2 flex-shrink-0">
            <select
              value={folderId || ''}
              onChange={(e) => handleFolderChange(e.target.value || null)}
              className="rounded bg-[var(--bg-tertiary)] border border-[var(--border-primary)] px-2 md:px-3 py-1 text-xs md:text-sm text-[var(--text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--border-focus)]"
            >
              <option value="">No folder</option>
              {folders.map((folder) => (
                <option key={folder.id} value={folder.id}>
                  {folder.name}
                </option>
              ))}
            </select>
            <span className="text-xs text-[var(--text-tertiary)] whitespace-nowrap">
              {isSaving ? 'Saving...' : 'Saved'}
            </span>
            <button
              onClick={handleDelete}
              disabled={isDeleting}
              className="rounded p-2 text-[var(--text-tertiary)] hover:bg-[var(--error-bg)] hover:text-[var(--error-text)] disabled:opacity-50"
              title="Delete note"
            >
              <Trash2 size={18} />
            </button>
          </div>
        </div>
      </div>
      <div className="flex-1 overflow-hidden">
        <Editor
          initialContent={content}
          onChange={handleContentChange}
          onWikilinkClick={async (noteId: string) => {
            // Look up note title
            const linkedNote = await noteCache.getOrLoad(noteId);
            openTab(noteId, linkedNote?.title || null);
          }}
          userId={userId || undefined}
        />
      </div>
    </div>
  );
}
