import { auth } from '@clerk/nextjs/server'
import { put } from '@vercel/blob'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { knowledgeDocument } from '@/lib/db/schema'
import { getWorkspaceByClerkOrgId } from '@/lib/workspace'

// v1: only plain-text file types supported. PDF/DOCX text extraction is v2.
const ALLOWED_TYPES = ['text/plain', 'text/markdown', 'text/x-markdown']
const ALLOWED_EXTENSIONS = ['.txt', '.md']

export async function POST(req: Request) {
  const { userId, orgId } = await auth()
  if (!userId || !orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const ws = await getWorkspaceByClerkOrgId(orgId)
  if (!ws) return NextResponse.json({ error: 'Workspace not found' }, { status: 404 })

  const formData = await req.formData()
  const file = formData.get('file') as File
  if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 })

  // Validate file type (v1: text/markdown only; PDF/DOCX deferred to v2)
  const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase()
  if (!ALLOWED_EXTENSIONS.includes(ext) && !ALLOWED_TYPES.includes(file.type)) {
    return NextResponse.json(
      { error: 'Only .txt and .md files are supported in v1. PDF/DOCX support is coming in v2.' },
      { status: 415 }
    )
  }

  // Upload to Vercel Blob
  const blob = await put(`knowledge/${ws.id}/${file.name}`, file, { access: 'public' })
  // Note: using 'public' so the ingest route can fetch the URL without auth headers.
  // For production with sensitive docs, use signed URLs or stream directly from the upload buffer.

  // Create document record (status: processing)
  const [doc] = await db
    .insert(knowledgeDocument)
    .values({
      workspaceId: ws.id,
      title: file.name,
      sourceType: 'upload',
      fileUrl: blob.url,
      status: 'processing',
    })
    .returning()

  // Trigger ingest synchronously in v1 (acceptable latency for small text files).
  // In a production queue setup, replace with a background job (e.g. Inngest, QStash).
  // Intentionally does NOT propagate ingest failure — the upload still returns 201
  // and the document remains in "processing" status so the user can re-upload to retry.
  try {
    // Use VERCEL_URL for server-side self-calls (automatically set on Vercel)
    // Fall back to localhost for local development
    const baseUrl = process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : (process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000')

    await fetch(`${baseUrl}/api/knowledge/ingest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ documentId: doc.id }),
    })
  } catch (err) {
    console.error('[upload] ingest trigger failed:', err)
  }

  return NextResponse.json(doc, { status: 201 })
}
