import OpenAI from 'openai'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
// Fixed at 1536 dimensions — do NOT pass dimensions param (no reduction)
const MODEL = 'text-embedding-3-small'

export async function embedText(text: string): Promise<number[]> {
  try {
    const res = await openai.embeddings.create({ model: MODEL, input: text })
    return res.data[0].embedding
  } catch (err) {
    throw new Error(`Embedding request failed: ${err instanceof Error ? err.message : String(err)}`)
  }
}

export async function embedBatch(texts: string[]): Promise<number[][]> {
  try {
    const res = await openai.embeddings.create({ model: MODEL, input: texts })
    return res.data.map(d => d.embedding)
  } catch (err) {
    throw new Error(`Embedding request failed: ${err instanceof Error ? err.message : String(err)}`)
  }
}
