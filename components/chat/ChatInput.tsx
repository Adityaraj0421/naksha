'use client'

import { useState, useRef, useEffect } from 'react'
import { ROLE_KEYS, ROLE_LABELS } from '@/lib/ai/roles'

interface ChatInputProps {
  conversationId?: string
  onStreamStart: (convId: string, roleKey: string, sentContent: string) => void
  onStreamChunk: (chunk: string) => void
  onStreamComplete: (fullText: string) => void
  onError: (err: string) => void
  defaultRoleKey?: string
}

export default function ChatInput({
  conversationId,
  onStreamStart,
  onStreamChunk,
  onStreamComplete,
  onError,
  defaultRoleKey = '',
}: ChatInputProps) {
  const [content, setContent] = useState('')
  const [selectedRole, setSelectedRole] = useState(defaultRoleKey)
  const [isStreaming, setIsStreaming] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  // Auto-resize textarea up to 4 rows
  useEffect(() => {
    const ta = textareaRef.current
    if (!ta) return
    ta.style.height = 'auto'
    const lineHeight = 24
    const maxHeight = lineHeight * 4 + 24 // 4 rows + padding
    ta.style.height = `${Math.min(ta.scrollHeight, maxHeight)}px`
  }, [content])

  async function handleSubmit() {
    const trimmed = content.trim()
    if (!trimmed || isStreaming) return

    setContent('')
    setIsStreaming(true)

    const abortController = new AbortController()

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        signal: abortController.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: trimmed,
          conversationId,
          roleKey: selectedRole || undefined,
        }),
      })

      if (!res.ok) {
        const errorText = await res.text()
        onError(errorText || 'Request failed')
        setIsStreaming(false)
        return
      }

      const convId = res.headers.get('X-Conversation-Id') ?? ''
      const resolvedRole = res.headers.get('X-Role-Key') ?? 'design-manager'

      onStreamStart(convId, resolvedRole, trimmed)

      if (!res.body) {
        onError('No response body received')
        setIsStreaming(false)
        return
      }

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let fullText = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done || !mountedRef.current) break
        const chunk = decoder.decode(value, { stream: true })
        fullText += chunk
        if (mountedRef.current) onStreamChunk(chunk)
      }

      if (mountedRef.current) onStreamComplete(fullText)
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return // intentional abort
      onError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      if (mountedRef.current) setIsStreaming(false)
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  return (
    <div className="border-t border-[#E8DDD4] bg-white px-4 py-3">
      <div className="flex flex-col gap-2">
        {/* Role selector */}
        <div className="flex items-center gap-2">
          <label htmlFor="role-select" className="text-xs text-[#888] shrink-0">
            Route to:
          </label>
          <select
            id="role-select"
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            disabled={isStreaming}
            className="text-xs border border-[#E8DDD4] rounded px-2 py-1 bg-[#FAFAF8] text-[#1A1A2E] focus:outline-none focus:border-[#E8633A] disabled:opacity-50"
          >
            <option value="">Auto (route)</option>
            {ROLE_KEYS.map((key) => (
              <option key={key} value={key}>
                {ROLE_LABELS[key]}
              </option>
            ))}
          </select>
        </div>

        {/* Textarea + send button */}
        <div className="flex items-end gap-2">
          <textarea
            ref={textareaRef}
            rows={1}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isStreaming}
            placeholder="Ask your design team…"
            className="flex-1 resize-none border border-[#E8DDD4] rounded-lg px-3 py-2 text-sm text-[#1A1A2E] bg-[#FAFAF8] placeholder-[#aaa] focus:outline-none focus:border-[#E8633A] disabled:opacity-50 leading-6"
          />
          <button
            onClick={handleSubmit}
            disabled={isStreaming || !content.trim()}
            className="shrink-0 px-4 py-2 text-sm font-medium text-white bg-[#E8633A] rounded-lg disabled:opacity-50 hover:bg-[#C4522E] transition-colors"
          >
            {isStreaming ? (
              <span className="flex items-center gap-1.5">
                <span className="inline-flex gap-0.5">
                  <span className="w-1 h-1 bg-white rounded-full animate-bounce [animation-delay:0ms]" />
                  <span className="w-1 h-1 bg-white rounded-full animate-bounce [animation-delay:150ms]" />
                  <span className="w-1 h-1 bg-white rounded-full animate-bounce [animation-delay:300ms]" />
                </span>
              </span>
            ) : (
              'Send'
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
