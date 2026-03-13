interface ChunkOptions {
  maxChars?: number
  overlap?: number
}

export function chunkText(
  text: string,
  { maxChars = 800, overlap = 100 }: ChunkOptions = {}
): string[] {
  // Split on sentence boundaries (. ! ?) or paragraph breaks
  const sentences = text.split(/(?<=[.!?])\s+|\n{2,}/).filter(Boolean)

  const chunks: string[] = []
  let current = ''

  for (const sentence of sentences) {
    if ((current + ' ' + sentence).trim().length <= maxChars) {
      current = current ? `${current} ${sentence}` : sentence
    } else {
      if (current) chunks.push(current.trim())
      // Start new chunk with overlap from end of previous
      const overlapText = current.slice(-overlap)
      current = overlapText ? `${overlapText} ${sentence}` : sentence
    }
  }

  if (current.trim()) chunks.push(current.trim())
  return chunks
}
