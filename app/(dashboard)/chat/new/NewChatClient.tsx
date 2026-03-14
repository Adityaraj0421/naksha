'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import MessageThread from '@/components/chat/MessageThread'
import ChatInput from '@/components/chat/ChatInput'

export default function NewChatClient() {
  const router = useRouter()
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string; roleKey?: string }>>([])
  const [streaming, setStreaming] = useState('')
  const [streamingRole, setStreamingRole] = useState('')
  const [pendingConvId, setPendingConvId] = useState<string>('')

  return (
    <div className="flex flex-col h-full">
      <MessageThread messages={messages} streamingContent={streaming} streamingRole={streamingRole} />
      <ChatInput
        onStreamStart={(convId, roleKey, sentContent) => {
          setPendingConvId(convId)
          setStreamingRole(roleKey)
          setMessages(prev => [...prev, { role: 'user', content: sentContent }])
        }}
        onStreamChunk={(chunk) => setStreaming(prev => prev + chunk)}
        onStreamComplete={(fullText) => {
          setStreaming('')
          // Navigate AFTER stream is complete, so DB has the assistant message
          router.push(`/chat/${pendingConvId}`)
        }}
        onError={(err) => console.error(err)}
      />
    </div>
  )
}
