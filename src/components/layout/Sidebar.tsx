'use client';

import { useTabs } from '@/contexts/TabsContext';
import { localDB, type Folder, type Note } from '@/lib/local-db';
import { noteCache } from '@/lib/note-cache';
import { createClient } from '@/lib/supabase-client';
import { syncManager } from '@/lib/sync-manager';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileText,
  Folder as FolderIcon,
  FolderPlus,
  Plus,
  Search,
  Settings,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, useTransition } from 'react';

interface NoteItem {
  id: string;
  title: string | null;
  folder_id: string | null;
}

export function Sidebar() {
  const [mounted, setMounted] = useState(false);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(
    new Set(),
  );
  const [isLoading, setIsLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<
    'synced' | 'syncing' | 'pending'
  >('synced');
  const [showNewFolderInput, setShowNewFolderInput] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();
  const supabase = useMemo(() => createClient(), []);
  const { openTab } = useTabs();

  // Load minimized state from localStorage
  const [isMinimized, setIsMinimized] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // Set mounted after client hydration to prevent SSR mismatch
  useEffect(() => {
    setMounted(true);
    // Load minimized state from localStorage
    const savedMinimized = localStorage.getItem('sidebar-minimized');
    if (savedMinimized === 'true') {
      setIsMinimized(true);
    }

    // Check if mobile
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const toggleMinimize = () => {
    const newMinimized = !isMinimized;
    setIsMinimized(newMinimized);
    localStorage.setItem('sidebar-minimized', String(newMinimized));
  };

  const handleNoteClick = (noteId: string, title: string | null) => {
    openTab(noteId, title);
    // Auto-minimize sidebar on mobile when opening a note
    if (isMobile && !isMinimized) {
      setIsMinimized(true);
      localStorage.setItem('sidebar-minimized', 'true');
    }
  };

  useEffect(() => {
    // Load notes and folders from local DB instantly
    const loadData = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push('/login');
        return;
      }

      // Load from local DB first (instant)
      try {
        const localNotes = await localDB.getAllNotes(user.id);

        // Handle notes that might not have folder_id (backwards compatibility)
        const mappedNotes = localNotes.map((n) => ({
          id: n.id,
          title: n.title,
          folder_id: n.folder_id || null,
        }));
        setNotes(mappedNotes);

        // Try to load folders, but don't fail if folders don't exist yet
        try {
          const localFolders = await localDB.getAllFolders(user.id);
          setFolders(localFolders);
        } catch (folderError) {
          setFolders([]);
        }

        setIsLoading(false);
      } catch (error) {
        setIsLoading(false);
      }

      // Preload last 10 notes into cache
      try {
        const localNotesForCache = await localDB.getAllNotes(user.id);
        const recentNoteIds = localNotesForCache.slice(0, 10).map((n) => n.id);
        noteCache.preloadNotes(recentNoteIds).catch(() => {
          // Silently handle preload errors
        });
      } catch (error) {
        // Silently handle preload errors
      }

      // Then sync from server in background
      setSyncStatus('syncing');
      try {
        // Sync notes first (required)
        await syncManager.syncAllNotesFromServer(user.id);

        // Try to sync folders (optional - might not exist yet)
        try {
          await syncManager.syncAllFoldersFromServer(user.id);
        } catch (folderSyncError) {
          // Silently handle folder sync errors
        }

        const updatedNotes = await localDB.getAllNotes(user.id);
        const mappedUpdatedNotes = updatedNotes.map((n) => ({
          id: n.id,
          title: n.title,
          folder_id: n.folder_id || null,
        }));
        setNotes(mappedUpdatedNotes);

        // Try to load folders
        try {
          const updatedFolders = await localDB.getAllFolders(user.id);
          setFolders(updatedFolders);
        } catch (folderError) {
          // Folders might not exist yet, that's okay
        }

        // Update cache
        updatedNotes.slice(0, 10).forEach((n) => noteCache.set(n));

        setSyncStatus('synced');
      } catch (error) {
        setSyncStatus('pending');
      }

      // Start auto-sync
      syncManager.startAutoSync(user.id, 10000);
    };

    loadData();

    // Listen for updates
    const handleNoteUpdate = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        try {
          const updatedNotes = await localDB.getAllNotes(user.id);
          setNotes(
            updatedNotes.map((n) => ({
              id: n.id,
              title: n.title,
              folder_id: n.folder_id || null,
            })),
          );
        } catch (error) {
          // Silently handle update errors
        }
      }
    };

    const handleNoteCreated = async (event: CustomEvent) => {
      const newNote = event.detail;
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user && newNote.user_id === user.id) {
        setNotes((prev) => {
          if (prev.some((n) => n.id === newNote.id)) {
            return prev;
          }
          return [
            {
              id: newNote.id,
              title: newNote.title,
              folder_id: newNote.folder_id || null,
            },
            ...prev,
          ];
        });
      }
    };

    const handleNoteDeleted = async (event: CustomEvent) => {
      const { id } = event.detail;
      setNotes((prev) => prev.filter((n) => n.id !== id));
    };

    const handleFolderUpdate = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        try {
          const updatedFolders = await localDB.getAllFolders(user.id);
          setFolders(updatedFolders);
        } catch (error) {
          // Silently handle folder update errors
        }
      }
    };

    window.addEventListener('note-updated', handleNoteUpdate);
    window.addEventListener(
      'note-created',
      handleNoteCreated as unknown as EventListener,
    );
    window.addEventListener(
      'note-deleted',
      handleNoteDeleted as unknown as EventListener,
    );
    window.addEventListener('folder-updated', handleFolderUpdate);

    // Set up real-time subscriptions
    const notesChannel = supabase
      .channel('notes-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notes' },
        async () => {
          const {
            data: { user },
          } = await supabase.auth.getUser();
          if (user) {
            try {
              await syncManager.syncAllNotesFromServer(user.id);
              const updatedNotes = await localDB.getAllNotes(user.id);
              setNotes(
                updatedNotes.map((n) => ({
                  id: n.id,
                  title: n.title,
                  folder_id: n.folder_id || null,
                })),
              );
            } catch (error) {
              // Silently handle sync errors
            }
          }
        },
      )
      .subscribe();

    const foldersChannel = supabase
      .channel('folders-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'folders' },
        async () => {
          const {
            data: { user },
          } = await supabase.auth.getUser();
          if (user) {
            await syncManager.syncAllFoldersFromServer(user.id);
            const updatedFolders = await localDB.getAllFolders(user.id);
            setFolders(updatedFolders);
          }
        },
      )
      .subscribe();

    return () => {
      window.removeEventListener('note-updated', handleNoteUpdate);
      window.removeEventListener(
        'note-created',
        handleNoteCreated as unknown as EventListener,
      );
      window.removeEventListener(
        'note-deleted',
        handleNoteDeleted as unknown as EventListener,
      );
      window.removeEventListener('folder-updated', handleFolderUpdate);
      supabase.removeChannel(notesChannel);
      supabase.removeChannel(foldersChannel);
      syncManager.stopAutoSync();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleNewNote = () => {
    const newNoteId = crypto.randomUUID();
    router.push(`/note/${newNoteId}`);
  };

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) {
      setShowNewFolderInput(false);
      setNewFolderName('');
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const newFolder: Folder = {
      id: crypto.randomUUID(),
      user_id: user.id,
      name: newFolderName.trim(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    // Save locally
    await localDB.saveFolder(newFolder);
    setFolders((prev) =>
      [...prev, newFolder].sort((a, b) => a.name.localeCompare(b.name)),
    );
    setExpandedFolders((prev) => new Set(prev).add(newFolder.id));
    setShowNewFolderInput(false);
    setNewFolderName('');

    // Sync to server
    syncManager.syncFolderToServer(newFolder.id).catch(() => {
      // Silently handle sync errors
    });
  };

  const toggleFolder = (folderId: string) => {
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(folderId)) {
        next.delete(folderId);
      } else {
        next.add(folderId);
      }
      return next;
    });
  };

  const handleDragStart = (e: React.DragEvent, noteId: string) => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', noteId);
    e.currentTarget.classList.add('opacity-50');
  };

  const handleDragEnd = (e: React.DragEvent) => {
    e.currentTarget.classList.remove('opacity-50');
  };

  const handleDragOver = (e: React.DragEvent, folderId?: string) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';
    e.currentTarget.classList.add('!bg-[var(--accent-light)]', 'ring-1', 'ring-[var(--accent-primary)]');

    // Auto-expand folder when dragging over it
    if (folderId && !expandedFolders.has(folderId)) {
      setExpandedFolders((prev) => new Set(prev).add(folderId));
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.currentTarget.classList.remove(
      '!bg-[var(--accent-light)]',
      'ring-1',
      'ring-[var(--accent-primary)]',
    );
  };

  const handleDrop = async (
    e: React.DragEvent,
    targetFolderId: string | null,
  ) => {
    e.preventDefault();
    e.currentTarget.classList.remove('!bg-[var(--accent-light)]');

    const noteId = e.dataTransfer.getData('text/plain');
    if (!noteId) return;

    try {
      // Update note's folder_id
      const localNote = await noteCache.getOrLoad(noteId);
      if (!localNote) {
        return;
      }

      const updatedNote = {
        ...localNote,
        folder_id: targetFolderId,
        updated_at: new Date().toISOString(),
      };

      // Update cache and local DB
      noteCache.set(updatedNote);
      await localDB.saveNote(updatedNote);

      // Update sidebar state
      setNotes((prev) =>
        prev.map((n) =>
          n.id === noteId ? { ...n, folder_id: targetFolderId } : n,
        ),
      );

      // Notify sidebar to update
      window.dispatchEvent(
        new CustomEvent('note-updated', { detail: updatedNote }),
      );

      // Sync to server (with error handling)
      syncManager.queueSync(noteId);
      syncManager.syncNoteToServer(noteId).catch(() => {
        // Silently handle sync errors
      });
    } catch (error) {
      // Silently handle drop errors
    }
  };

  const handleDropOnNoFolder = async (e: React.DragEvent) => {
    await handleDrop(e, null);
  };

  const notesWithoutFolder = notes.filter((n) => !n.folder_id);
  const notesByFolder = folders.reduce((acc, folder) => {
    acc[folder.id] = notes.filter((n) => n.folder_id === folder.id);
    return acc;
  }, {} as Record<string, NoteItem[]>);

  // Prevent hydration mismatch by not rendering until mounted
  if (!mounted) {
    return (
      <div className="flex h-screen w-64 flex-col border-r border-[var(--border-primary)] bg-[var(--bg-primary)] text-[var(--text-tertiary)]">
        <div className="flex items-center justify-between p-4">
          <span className="font-semibold text-[var(--text-primary)]">My Vault</span>
        </div>
        <div className="px-2">
          <div className="relative">
            <Search
              className="absolute left-2 top-2.5 text-[var(--text-muted)]"
              size={16}
            />
            <input
              type="text"
              placeholder="Search..."
              className="w-full rounded bg-[var(--bg-tertiary)] py-2 pl-8 pr-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--border-focus)]"
              readOnly
            />
          </div>
        </div>
        <nav className="flex-1 overflow-y-auto px-2 py-4">
          <div className="px-2 text-xs text-[var(--text-muted)]">Loading...</div>
        </nav>
        <div className="border-t border-[var(--border-primary)] p-2">
          <div className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-sm text-[var(--text-tertiary)]">
            <Settings size={16} />
            <span>Settings</span>
          </div>
        </div>
      </div>
    );
  }

  // If minimized, show only expand button
  if (isMinimized) {
    return (
      <div className="flex h-screen w-12 flex-col border-r border-[var(--border-primary)] bg-[var(--bg-primary)] text-[var(--text-tertiary)] transition-all duration-200">
        <div className="flex flex-col items-center justify-end flex-1 p-2">
          <button
            onClick={toggleMinimize}
            className="flex items-center justify-center rounded p-2 hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            title="Expand sidebar"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-64 flex-col border-r border-[var(--border-primary)] bg-[var(--bg-primary)] text-[var(--text-tertiary)] transition-all duration-200">
      <div className="flex items-center justify-between p-4">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-[var(--text-primary)]">My Vault</span>
          {syncStatus === 'syncing' && (
            <span
              className="h-2 w-2 animate-pulse rounded-full bg-[var(--warning-indicator)]"
              title="Syncing..."
            />
          )}
          {syncStatus === 'pending' && (
            <span
              className="h-2 w-2 rounded-full bg-[var(--warning-indicator)]"
              title="Sync pending"
            />
          )}
          {syncStatus === 'synced' && (
            <span
              className="h-2 w-2 rounded-full bg-[var(--success-indicator)]"
              title="Synced"
            />
          )}
        </div>
        <div className="flex gap-1">
          <button
            onClick={() => setShowNewFolderInput(true)}
            className="rounded p-1 hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            title="New folder"
          >
            <FolderPlus size={16} />
          </button>
          <button
            onClick={handleNewNote}
            disabled={isPending}
            className="rounded p-1 hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-50"
            title="New note"
          >
            <Plus size={18} />
          </button>
        </div>
      </div>

      <div className="px-2">
        <div className="relative">
          <Search className="absolute left-2 top-2.5 text-[var(--text-muted)]" size={16} />
          <input
            type="text"
            placeholder="Search..."
            className="w-full rounded bg-[var(--bg-tertiary)] py-2 pl-8 pr-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--border-focus)]"
          />
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-4">
        <div className="space-y-1">
          {isLoading ? (
            <div className="px-2 text-xs text-[var(--text-muted)]">Loading...</div>
          ) : (
            <>
              {/* New folder input */}
              {showNewFolderInput && (
                <div className="mb-2 rounded bg-[var(--bg-tertiary)] p-2">
                  <input
                    type="text"
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        handleCreateFolder();
                      } else if (e.key === 'Escape') {
                        setShowNewFolderInput(false);
                        setNewFolderName('');
                      }
                    }}
                    placeholder="Folder name"
                    autoFocus
                    className="w-full rounded bg-[var(--bg-primary)] border border-[var(--border-primary)] px-2 py-1 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--border-focus)]"
                  />
                </div>
              )}

              {/* Drop zone for "no folder" */}
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDropOnNoFolder}
                className="mb-1 rounded px-2 py-1 text-xs font-medium text-[var(--text-muted)] transition-colors"
              >
                No Folder
              </div>

              {/* Notes without folder */}
              {notesWithoutFolder.map((note) => {
                const isActive = pathname === `/note/${note.id}`;
                return (
                  <div
                    key={note.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, note.id)}
                    onDragEnd={handleDragEnd}
                    className="cursor-move"
                  >
                    <button
                      onClick={() => handleNoteClick(note.id, note.title)}
                      className={`flex w-full items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] ${
                        isActive ? 'bg-[var(--accent-light)] text-[var(--accent-primary)] font-medium' : ''
                      }`}
                    >
                      <FileText size={16} />
                      <span className="truncate">
                        {note.title || 'Untitled'}
                      </span>
                    </button>
                  </div>
                );
              })}

              {/* Folders with notes */}
              {folders.map((folder) => {
                const folderNotes = notesByFolder[folder.id] || [];
                const isExpanded = expandedFolders.has(folder.id);

                return (
                  <div key={folder.id}>
                    <div
                      onDragOver={(e) => handleDragOver(e, folder.id)}
                      onDragLeave={handleDragLeave}
                      onDrop={(e) => handleDrop(e, folder.id)}
                      className="transition-colors"
                    >
                      <button
                        onClick={() => toggleFolder(folder.id)}
                        className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                      >
                        {isExpanded ? (
                          <ChevronDown size={16} />
                        ) : (
                          <ChevronRight size={16} />
                        )}
                        <FolderIcon size={16} />
                        <span className="flex-1 truncate text-left">
                          {folder.name}
                        </span>
                        <span className="text-xs text-[var(--text-muted)]">
                          {folderNotes.length}
                        </span>
                      </button>
                    </div>
                    {isExpanded && (
                      <div className="ml-4 space-y-1 border-l border-[var(--border-primary)] pl-2">
                        {folderNotes.map((note) => {
                          const isActive = pathname === `/note/${note.id}`;
                          return (
                            <div
                              key={note.id}
                              draggable
                              onDragStart={(e) => handleDragStart(e, note.id)}
                              onDragEnd={handleDragEnd}
                              className="cursor-move"
                            >
                              <button
                                onClick={() => handleNoteClick(note.id, note.title)}
                                className={`flex w-full items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] ${
                                  isActive ? 'bg-[var(--accent-light)] text-[var(--accent-primary)] font-medium' : ''
                                }`}
                              >
                                <FileText size={16} />
                                <span className="truncate">
                                  {note.title || 'Untitled'}
                                </span>
                              </button>
                            </div>
                          );
                        })}
                        {folderNotes.length === 0 && (
                          <div className="px-2 text-xs text-[var(--text-muted)]">
                            Drop notes here
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {notes.length === 0 && folders.length === 0 && (
                <div className="px-2 text-xs text-[var(--text-muted)]">No notes yet</div>
              )}
            </>
          )}
        </div>
      </nav>

      <div className="border-t border-[var(--border-primary)] p-2">
        <div className="flex items-center gap-1">
          <Link
            href="/settings"
            className={`flex flex-1 items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] ${
              pathname === '/settings' ? 'bg-[var(--accent-light)] text-[var(--accent-primary)] font-medium' : ''
            }`}
          >
            <Settings size={16} />
            <span>Settings</span>
          </Link>
          <button
            onClick={toggleMinimize}
            className="flex items-center justify-center rounded p-1.5 hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            title="Minimize sidebar"
          >
            <ChevronLeft size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
