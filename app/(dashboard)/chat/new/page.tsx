'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import MessageThread from '@/components/chat/MessageThread'
import ChatInput from '@/components/chat/ChatInput'

interface Message {
  role: 'user' | 'assistant'
  content: string
  roleKey?: string
}

export default function NewChatPage() {
  const router = useRouter()
  const [messages, setMessages] = useState<Message[]>([])
  const [streamingContent, setStreamingContent] = useState('')
  const [streamingRole, setStreamingRole] = useState<string | undefined>()
  const [convId, setConvId] = useState<string | undefined>()
  const [hasNavigated, setHasNavigated] = useState(false)

  function handleStreamStart(newConvId: string, roleKey: string, sentContent: string) {
    setConvId(newConvId)
    setStreamingRole(roleKey)
    setStreamingContent('')
    setMessages((prev) => [...prev, { role: 'user', content: sentContent }])

    // Navigate to the conversation page once we have the ID
    if (!hasNavigated && newConvId) {
      setHasNavigated(true)
      router.push(`/chat/${newConvId}`)
    }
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
        conversationId={convId}
        onStreamStart={handleStreamStart}
        onStreamChunk={handleStreamChunk}
        onStreamComplete={handleStreamComplete}
        onError={handleError}
      />
    </div>
  )
}
