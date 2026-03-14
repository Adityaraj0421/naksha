'use client'

import { useEffect, useRef } from 'react'
import MessageBubble from './MessageBubble'

interface Message {
  role: 'user' | 'assistant'
  content: string
  roleKey?: string
}

interface MessageThreadProps {
  messages: Message[]
  streamingContent?: string
  streamingRole?: string
}

export default function MessageThread({
  messages,
  streamingContent,
  streamingRole,
}: MessageThreadProps) {
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, streamingContent])

  if (messages.length === 0 && !streamingContent) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-[#888] text-sm">Start a conversation</p>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto px-6 py-4">
      {messages.map((msg, i) => (
        <MessageBubble
          key={i}
          role={msg.role}
          content={msg.content}
          roleKey={msg.roleKey}
        />
      ))}

      {streamingContent && (
        <div className="flex flex-col items-start mb-4 max-w-[70%]">
          {streamingRole && (
            <div className="mb-1.5">
              {/* Import inline to avoid circular; RoleChip is a server component — safe to use here */}
              <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-[20px] bg-[#FFF0EB] text-[#E8633A]">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#E8633A] shrink-0" aria-hidden="true" />
                {streamingRole}
              </span>
            </div>
          )}
          <div
            className="px-4 py-3 bg-white border border-[#E8DDD4] text-[#1A1A2E] text-sm leading-relaxed"
            style={{ borderRadius: '4px 16px 16px 16px' }}
          >
            {streamingContent}
            <span className="inline-block w-px h-4 bg-[#E8633A] ml-0.5 animate-pulse" aria-hidden="true" />
          </div>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  )
}
