import Anthropic from '@anthropic-ai/sdk'
import { ROLE_KEYS, type RoleKey } from './roles'

export async function routeToRole(userMessage: string): Promise<RoleKey> {
  const client = new Anthropic()
  const response = await client.messages.create({
    model: 'claude-haiku-4-5', // cheap model for routing — no RAG needed
    max_tokens: 20,
    system: `You are a routing assistant. Given a user message, output ONLY the role key that should handle it.
Available roles: ${ROLE_KEYS.join(', ')}.
Default to "design-manager" for broad or unclear requests.
Output only the role key, nothing else.`,
    messages: [{ role: 'user', content: userMessage }],
  })

  const raw = response.content[0].type === 'text' ? response.content[0].text.trim() : ''
  const matched = ROLE_KEYS.find(k => k === raw)
  return matched ?? 'design-manager'
}
