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
  const [errorMsg, setErrorMsg] = useState('')

  return (
    <div className="flex flex-col h-full">
      <MessageThread messages={messages} streamingContent={streaming} streamingRole={streamingRole} />
      {errorMsg && (
        <div className="px-4 py-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg mx-4 mb-2">
          {errorMsg}
        </div>
      )}
      <ChatInput
        onStreamStart={(convId, roleKey, sentContent) => {
          setPendingConvId(convId)
          setStreamingRole(roleKey)
          setErrorMsg('')
          setMessages(prev => [...prev, { role: 'user', content: sentContent }])
        }}
        onStreamChunk={(chunk) => setStreaming(prev => prev + chunk)}
        onStreamComplete={(fullText) => {
          void fullText
          setStreaming('')
          // Navigate AFTER stream is complete, so DB has the assistant message
          router.push(`/chat/${pendingConvId}`)
        }}
        onError={(err) => {
          console.error(err)
          setErrorMsg(err)
        }}
      />
    </div>
  )
}
