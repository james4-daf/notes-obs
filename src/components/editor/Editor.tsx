'use client'

import { markdown, markdownLanguage } from '@codemirror/lang-markdown'
import { languages } from '@codemirror/language-data'
import { githubDark } from '@uiw/codemirror-theme-github'
import CodeMirror from '@uiw/react-codemirror'
import { useCallback, useMemo } from 'react'

interface EditorProps {
    initialContent: string
    onChange?: (value: string) => void
}

export function Editor({ initialContent, onChange }: EditorProps) {
    // Memoize extensions to prevent recreation on every render
    const extensions = useMemo(
        () => [markdown({ base: markdownLanguage, codeLanguages: languages })],
        []
    )

    const handleChange = useCallback(
        (value: string) => {
            onChange?.(value)
        },
        [onChange]
    )

    return (
        <div className="h-full w-full overflow-hidden bg-[#0d1117]">
            <CodeMirror
                value={initialContent}
                height="100%"
                theme={githubDark}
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
    )
}
