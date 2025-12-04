'use client';

import NotePageClient from '@/components/editor/NotePageClient';
import { localDB } from '@/lib/local-db';
import { noteCache } from '@/lib/note-cache';
import { createClient } from '@/lib/supabase-client';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';

export default function NotePageClientWrapper({ noteId }: { noteId: string }) {
  const [mounted, setMounted] = useState(false);
  const [note, setNote] = useState<{
    id: string;
    title: string | null;
    content: string | null;
  } | null>(null);
  const previousNoteId = useRef<string | null>(null);
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  // Set mounted after client hydration to prevent SSR mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadNote = async () => {
      try {
        // Load from cache first (INSTANT - in-memory!)
        let localNote = noteCache.get(noteId);

        // If not in cache, load from IndexedDB
        if (!localNote) {
          localNote = await noteCache.getOrLoad(noteId);
        }

        if (cancelled) return;

        if (localNote) {
          // Update immediately - no loading state, instant!
          setNote({
            id: localNote.id,
            title: localNote.title,
            content: localNote.content,
          });
        }

        // Always verify with server (but don't block if we have local note)
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) {
          if (!localNote) {
            router.push('/login');
          }
          return;
        }

        // Use maybeSingle() to avoid 406 error when note doesn't exist
        const { data: serverNote, error } = await supabase
          .from('notes')
          .select('*')
          .eq('id', noteId)
          .eq('user_id', user.id)
          .maybeSingle();

        if (cancelled) return;

        // If note doesn't exist on server, create it locally if we don't have it
        if (error || !serverNote) {
          // Note doesn't exist on server - create it lazily as a new note
          if (!localNote) {
            // Create empty note locally
            const newNote = {
              id: noteId,
              user_id: user.id,
              folder_id: null,
              title: null,
              content: '',
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            };
            await localDB.saveNote(newNote);
            noteCache.set(newNote);
            setNote({
              id: newNote.id,
              title: newNote.title,
              content: newNote.content,
            });
            return;
          }
          // We have local note but not on server - that's fine, it will sync later
          return;
        }

        // Save server version to local DB and cache
        await localDB.saveNote(serverNote);
        noteCache.set(serverNote);

        // Update note if we didn't have local version or if server version is newer
        if (
          !localNote ||
          new Date(serverNote.updated_at) > new Date(localNote.updated_at)
        ) {
          if (!cancelled) {
            setNote({
              id: serverNote.id,
              title: serverNote.title,
              content: serverNote.content,
            });
          }
        }
      } catch (error) {
        // Try to load from cache/IndexedDB as fallback
        if (!cancelled) {
          try {
            const localNote = await noteCache.getOrLoad(noteId);
            if (localNote) {
              setNote({
                id: localNote.id,
                title: localNote.title,
                content: localNote.content,
              });
            }
          } catch (localError) {
            // Silently handle cache/DB errors
          }
        }
      }
    };

    // Always load when noteId changes (including initial mount)
    if (previousNoteId.current !== noteId) {
      previousNoteId.current = noteId;
      // Reset note state when switching to a new note
      setNote(null);
    }

    // Always run loadNote (handles both initial mount and noteId changes)
    loadNote();

    return () => {
      cancelled = true;
    };
  }, [noteId, router, supabase]);

  // Prevent hydration mismatch by not rendering until mounted
  if (!mounted) {
    return (
      <div className="flex h-full items-center justify-center text-[var(--text-tertiary)] bg-[var(--bg-primary)]">
        <div className="text-center">
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  // Show note - IndexedDB read is async but very fast (< 10ms typically)
  // If note is null briefly, it means we're loading from IndexedDB
  // In practice, this should be imperceptible
  if (!note) {
    return (
      <div className="flex h-full items-center justify-center text-[var(--text-tertiary)] bg-[var(--bg-primary)]">
        <div className="text-center">
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  return <NotePageClient note={note} />;
}
