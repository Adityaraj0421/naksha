'use client'

import { useState, useRef } from 'react'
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
  const [errorMsg, setErrorMsg] = useState('')
  const streamingRoleRef = useRef<string>('')

  function handleStreamStart(convId: string, roleKey: string, sentContent: string) {
    void convId
    setStreamingRole(roleKey)
    streamingRoleRef.current = roleKey
    setStreamingContent('')
    setErrorMsg('')
    setMessages((prev) => [...prev, { role: 'user', content: sentContent }])
  }

  function handleStreamChunk(chunk: string) {
    setStreamingContent((prev) => prev + chunk)
  }

  function handleStreamComplete(fullText: string) {
    setMessages((prev) => [
      ...prev,
      { role: 'assistant', content: fullText, roleKey: streamingRoleRef.current },
    ])
    setStreamingContent('')
    setStreamingRole(undefined)
    streamingRoleRef.current = ''
  }

  function handleError(err: string) {
    console.error('Chat error:', err)
    setErrorMsg(err)
    setStreamingContent('')
    setStreamingRole(undefined)
    streamingRoleRef.current = ''
  }

  return (
    <div className="flex flex-col h-full">
      <MessageThread
        messages={messages}
        streamingContent={streamingContent}
        streamingRole={streamingRole}
      />
      {errorMsg && (
        <div className="px-4 py-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg mx-4 mb-2">
          {errorMsg}
        </div>
      )}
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
