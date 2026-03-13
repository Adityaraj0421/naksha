import { ROLES, type RoleKey } from '@/lib/ai/roles'

interface Chunk {
  id: string
  content: string
  score: number
}

export function buildSystemPrompt({
  roleKey,
  chunks,
}: {
  roleKey: RoleKey
  chunks: Chunk[]
}): string {
  const role = ROLES[roleKey]
  let prompt = role.prompt.trim()

  if (chunks.length > 0) {
    const contextBlock = chunks
      .map(c => c.content)
      .join('\n\n---\n\n')

    prompt += `\n\n<context>\nThe following is relevant knowledge from this agency's knowledge base. Use it to inform your responses:\n\n${contextBlock}\n</context>`
  }

  return prompt
}
