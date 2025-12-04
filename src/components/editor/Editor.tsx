'use client';

import { wikilinksExtension } from '@/lib/wikilinks';
import { markdown, markdownLanguage } from '@codemirror/lang-markdown';
import { LanguageSupport } from '@codemirror/language';
import { languages } from '@codemirror/language-data';
import { Extension } from '@codemirror/state';
import { githubLight } from '@uiw/codemirror-theme-github';
import CodeMirror from '@uiw/react-codemirror';
import { useCallback, useMemo } from 'react';

interface EditorProps {
  initialContent: string;
  onChange?: (value: string) => void;
  onWikilinkClick?: (noteId: string) => void;
  userId?: string;
}

export function Editor({
  initialContent,
  onChange,
  onWikilinkClick,
  userId,
}: EditorProps) {
  // Memoize extensions to prevent recreation on every render
  const extensions = useMemo(() => {
    const baseExtensions: (LanguageSupport | Extension)[] = [
      markdown({ base: markdownLanguage, codeLanguages: languages }),
    ];

    // Add wikilinks extension if callback and userId are provided
    if (onWikilinkClick && userId) {
      baseExtensions.push(wikilinksExtension(onWikilinkClick, userId));
    }

    return baseExtensions;
  }, [onWikilinkClick, userId]);

  const handleChange = useCallback(
    (value: string) => {
      onChange?.(value);
    },
    [onChange],
  );

  return (
    <div className="h-full w-full overflow-hidden bg-[var(--bg-primary)]">
      <CodeMirror
        value={initialContent}
        height="100%"
        theme={githubLight}
        extensions={extensions}
        onChange={handleChange}
        className="h-full text-base"
        basicSetup={{
          lineNumbers: false,
          foldGutter: false,
          highlightActiveLine: false,
        }}
      />
    </div>
  );
}
