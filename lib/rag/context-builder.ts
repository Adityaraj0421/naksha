import { ROLES, type RoleKey } from '@/lib/ai/roles'
import { type RetrievedChunk } from './retrieve'

/**
 * Builds the system prompt string for an Anthropic API call.
 *
 * Conversation history (last 10 turns) is NOT assembled here — the caller is
 * responsible for passing the messages array to the Anthropic SDK with history
 * prepended. This function produces only: role instructions + retrieved
 * knowledge context.
 */
export function buildSystemPrompt({
  roleKey,
  chunks,
}: {
  roleKey: RoleKey
  chunks: RetrievedChunk[]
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
