import { Extension } from '@codemirror/state';
import {
  Decoration,
  DecorationSet,
  EditorView,
  ViewPlugin,
  ViewUpdate,
} from '@codemirror/view';
import { localDB } from './local-db';

export function wikilinksExtension(
  onNoteClick: (noteId: string) => void,
  userId: string,
): Extension {
  // Shared note cache
  const noteCache = new Map<string, string | null>();

  // Load notes into cache
  const loadNotes = async () => {
    try {
      const notes = await localDB.getAllNotes(userId);
      noteCache.clear();
      notes.forEach((note) => {
        if (note.title) {
          noteCache.set(note.title.toLowerCase(), note.id);
        }
      });
    } catch {
      // Silently handle errors
    }
  };

  const wikilinkMark = Decoration.mark({
    class:
      'wikilink cursor-pointer text-indigo-400 hover:text-indigo-300 hover:underline font-medium',
  });

  const wikilinkMarkDisabled = Decoration.mark({
    class: 'wikilink opacity-50 cursor-not-allowed text-indigo-400',
  });

  // Initial load
  loadNotes();

  return [
    ViewPlugin.fromClass(
      class {
        decorations: DecorationSet;
        private initialized = false;

        constructor(view: EditorView) {
          this.decorations = Decoration.set([]);
          // Don't try to build decorations in constructor - wait for first update
          // The view might not be fully initialized yet
          loadNotes();

          // Listen for note updates to refresh cache
          const handleNoteUpdate = () => {
            loadNotes().then(() => {
              // Use setTimeout to ensure view is ready
              setTimeout(() => {
                try {
                  if (
                    view &&
                    view.state &&
                    view.state.doc &&
                    typeof view.state.doc.toString === 'function' &&
                    view.dom &&
                    view.dom.isConnected
                  ) {
                    this.decorations = this.buildDecorations(view);
                    view.dispatch();
                  }
                } catch (error) {
                  // Silently handle errors
                }
              }, 0);
            });
          };

          window.addEventListener('note-updated', handleNoteUpdate);
          window.addEventListener('note-created', handleNoteUpdate);

          // Cleanup listener when view is destroyed
          view.dom.addEventListener('destroy', () => {
            window.removeEventListener('note-updated', handleNoteUpdate);
            window.removeEventListener('note-created', handleNoteUpdate);
          });
        }

        update(update: ViewUpdate) {
          try {
            // Very defensive checks - ensure view is fully initialized
            const view = update.view;
            if (
              !view ||
              !view.state ||
              !view.state.doc ||
              typeof view.state.doc.toString !== 'function' ||
              !view.dom ||
              !view.dom.isConnected
            ) {
              // View not ready, keep empty decorations
              this.decorations = Decoration.set([]);
              return;
            }

            // Skip first update to let view fully initialize
            if (!this.initialized) {
              this.initialized = true;
              // Defer first decoration build
              setTimeout(() => {
                try {
                  if (view && view.state && view.state.doc) {
                    this.decorations = this.buildDecorations(view);
                    view.dispatch();
                  }
                } catch (error) {
                  this.decorations = Decoration.set([]);
                }
              }, 0);
              return;
            }

            // Only rebuild on doc changes or viewport changes
            if (update.docChanged || update.viewportChanged) {
              this.decorations = this.buildDecorations(view);
            }
          } catch (error) {
            // Silently handle errors - return empty decorations
            this.decorations = Decoration.set([]);
          }
        }

        buildDecorations(view: EditorView): DecorationSet {
          const decorations: any[] = [];

          // Safety check for view state - be very defensive
          try {
            // Check view exists and is valid
            if (!view) {
              return Decoration.set([]);
            }

            // Check state exists
            if (!view.state) {
              return Decoration.set([]);
            }

            // Check doc exists and is valid
            if (!view.state.doc) {
              return Decoration.set([]);
            }

            // Check doc has toString method
            if (typeof view.state.doc.toString !== 'function') {
              return Decoration.set([]);
            }

            // Try to get text - if this fails, return empty
            let text: string;
            try {
              text = view.state.doc.toString();
            } catch (e) {
              return Decoration.set([]);
            }

            if (!text || typeof text !== 'string') {
              return Decoration.set([]);
            }

            // Match [[note title]] patterns
            const wikilinkRegex = /\[\[([^\]]+)\]\]/g;
            let match;

            while ((match = wikilinkRegex.exec(text)) !== null) {
              const noteTitle = match[1].trim();
              const noteId = noteCache.get(noteTitle.toLowerCase()) || null;

              const from = match.index;
              const to = match.index + match[0].length;

              // Mark the text (don't replace it)
              decorations.push(
                noteId
                  ? wikilinkMark.range(from, to)
                  : wikilinkMarkDisabled.range(from, to),
              );
            }

            return Decoration.set(decorations);
          } catch (error) {
            // If anything goes wrong, return empty decorations
            return Decoration.set([]);
          }
        }
      },
      {
        decorations: (v) => v.decorations,
      },
    ),
    // Click handler extension
    EditorView.domEventHandlers({
      click(event, view) {
        const pos = view.posAtCoords({
          x: event.clientX,
          y: event.clientY,
        });
        if (pos === null) return false;

        const text = view.state.doc.toString();
        const wikilinkRegex = /\[\[([^\]]+)\]\]/g;
        let match;

        while ((match = wikilinkRegex.exec(text)) !== null) {
          const from = match.index;
          const to = match.index + match[0].length;

          if (pos >= from && pos <= to) {
            const noteTitle = match[1].trim();
            const noteId = noteCache.get(noteTitle.toLowerCase());

            if (noteId) {
              event.preventDefault();
              event.stopPropagation();
              onNoteClick(noteId);
              return true;
            }
            break;
          }
        }

        return false;
      },
    }),
  ];
}
