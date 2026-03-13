import { NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { knowledgeDocument, knowledgeChunk } from '@/lib/db/schema'
import { chunkText } from '@/lib/rag/chunk'
import { embedBatch } from '@/lib/rag/embed'

// TODO(auth): This endpoint is intentionally unprotected in v1 — it is only called by
// the upload route within the same Vercel deployment. Before exposing it externally,
// add a shared-secret check (e.g. compare a CRON_SECRET header) to prevent abuse.
export async function POST(req: Request) {
  const body: unknown = await req.json()
  const documentId = typeof body === 'object' && body !== null && 'documentId' in body
    ? (body as { documentId: unknown }).documentId
    : undefined

  if (typeof documentId !== 'string' || !documentId.trim()) {
    return NextResponse.json({ error: 'documentId required' }, { status: 400 })
  }

  const doc = await db.query.knowledgeDocument.findFirst({
    where: eq(knowledgeDocument.id, documentId),
  })

  if (!doc || !doc.fileUrl) {
    return NextResponse.json({ error: 'Document not found' }, { status: 404 })
  }

  try {
    // Fetch file content (text extraction for v1 — PDF parsing deferred)
    const res = await fetch(doc.fileUrl)
    const text = await res.text()

    // Chunk
    const chunks = chunkText(text, { maxChars: 800, overlap: 100 })

    // Embed in batches of 20
    const BATCH = 20
    for (let i = 0; i < chunks.length; i += BATCH) {
      const batch = chunks.slice(i, i + BATCH)
      const embeddings = await embedBatch(batch)

      await db.insert(knowledgeChunk).values(
        batch.map((content, j) => ({
          documentId: doc.id,
          workspaceId: doc.workspaceId,
          content,
          embedding: embeddings[j],
          // metadata (page, section) intentionally omitted for text/md sources in v1
          // — no meaningful page/section data is available from plain text files.
          // PDF/DOCX ingestion in v2 will populate this field.
        }))
      )
    }

    // Mark document ready
    await db
      .update(knowledgeDocument)
      .set({ status: 'ready' })
      .where(eq(knowledgeDocument.id, documentId))

    return NextResponse.json({ ok: true, chunks: chunks.length })
  } catch (err) {
    await db
      .update(knowledgeDocument)
      .set({ status: 'error' })
      .where(eq(knowledgeDocument.id, documentId))
    return NextResponse.json({ error: 'Ingest failed' }, { status: 500 })
  }
}
