'use client'

import { useParams } from 'next/navigation'
import NotePageClientWrapper from './page-client'

export default function NotePage() {
    const params = useParams()
    const noteId = params.id as string
    
    // Fully client-side - no server rendering, instant navigation
    return <NotePageClientWrapper noteId={noteId} />
}
