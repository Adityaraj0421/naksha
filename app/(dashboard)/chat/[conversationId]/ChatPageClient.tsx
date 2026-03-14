'use client'

import { useState } from 'react'
import MessageThread from '@/components/chat/MessageThread'
import ChatInput from '@/components/chat/ChatInput'

interface Message {
  role: 'user' | 'assistant'
  content: string
  roleKey?: string
}

interface ChatPageClientProps {
  conversationId: string
  initialMessages: Message[]
  workspaceId: string
}

export default function ChatPageClient({
  conversationId,
  initialMessages,
  workspaceId: _workspaceId,
}: ChatPageClientProps) {
  const [messages, setMessages] = useState<Message[]>(initialMessages)
  const [streamingContent, setStreamingContent] = useState('')
  const [streamingRole, setStreamingRole] = useState<string | undefined>()

  function handleStreamStart(convId: string, roleKey: string, sentContent: string) {
    void convId
    setStreamingRole(roleKey)
    setStreamingContent('')
    setMessages((prev) => [...prev, { role: 'user', content: sentContent }])
  }

  function handleStreamChunk(chunk: string) {
    setStreamingContent((prev) => prev + chunk)
  }

  function handleStreamComplete(fullText: string) {
    setMessages((prev) => [
      ...prev,
      { role: 'assistant', content: fullText, roleKey: streamingRole },
    ])
    setStreamingContent('')
    setStreamingRole(undefined)
  }

  function handleError(err: string) {
    console.error('Chat error:', err)
    setStreamingContent('')
    setStreamingRole(undefined)
  }

  return (
    <div className="flex flex-col h-full">
      <MessageThread
        messages={messages}
        streamingContent={streamingContent}
        streamingRole={streamingRole}
      />
      <ChatInput
        conversationId={conversationId}
        onStreamStart={handleStreamStart}
        onStreamChunk={handleStreamChunk}
        onStreamComplete={handleStreamComplete}
        onError={handleError}
      />
    </div>
  )
}
