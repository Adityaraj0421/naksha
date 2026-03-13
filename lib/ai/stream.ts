import Anthropic from '@anthropic-ai/sdk'
import type { RoleKey } from './roles'
import { buildSystemPrompt } from '@/lib/rag/context-builder'
import type { RetrievedChunk } from '@/lib/rag/retrieve'

const client = new Anthropic()

interface StreamChatOptions {
  roleKey: RoleKey
  chunks: RetrievedChunk[]
  messages: Array<{ role: 'user' | 'assistant'; content: string }>
}

export async function streamChat({ roleKey, chunks, messages }: StreamChatOptions) {
  const systemPrompt = buildSystemPrompt({ roleKey, chunks })

  return client.messages.stream({
    model: 'claude-sonnet-4-5', // verify model ID at build time
    max_tokens: 4096,
    system: systemPrompt,
    messages,
  })
}
