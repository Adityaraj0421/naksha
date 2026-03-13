import { sql } from 'drizzle-orm'
import { db } from '@/lib/db'

export interface RetrievedChunk {
  id: string
  content: string
  score: number
}

export async function retrieveChunks({
  workspaceId,
  queryEmbedding,
  topK = 5,
  threshold = 0.75,
}: {
  workspaceId: string
  queryEmbedding: number[]
  topK?: number
  threshold?: number
}): Promise<RetrievedChunk[]> {
  const embeddingStr = `[${queryEmbedding.join(',')}]`

  const rows = await db.execute(sql`
    SELECT
      id,
      content,
      1 - (embedding <=> ${embeddingStr}::vector) AS score
    FROM knowledge_chunk
    WHERE workspace_id = ${workspaceId}
    ORDER BY embedding <=> ${embeddingStr}::vector
    LIMIT ${topK}
  `)

  return (rows as RetrievedChunk[])
    .map(r => ({ ...r, score: Number(r.score) }))
    .filter(r => r.score >= threshold)
}
