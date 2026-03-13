import OpenAI from 'openai'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
// Fixed at 1536 dimensions — do NOT pass dimensions param (no reduction)
const MODEL = 'text-embedding-3-small'

export async function embedText(text: string): Promise<number[]> {
  const res = await openai.embeddings.create({ model: MODEL, input: text })
  return res.data[0].embedding
}

export async function embedBatch(texts: string[]): Promise<number[][]> {
  const res = await openai.embeddings.create({ model: MODEL, input: texts })
  return res.data.map(d => d.embedding)
}
