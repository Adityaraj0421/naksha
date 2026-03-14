import RoleChip from './RoleChip'

interface MessageBubbleProps {
  role: 'user' | 'assistant'
  content: string
  roleKey?: string
}

function renderContent(content: string): React.ReactNode {
  // Split on fenced code blocks (``` ... ```)
  const parts = content.split(/(```[\s\S]*?```)/g)

  return parts.map((part, i) => {
    // Fenced code block
    if (part.startsWith('```') && part.endsWith('```')) {
      const inner = part.slice(3, -3).replace(/^\w+\n/, '') // strip optional language tag line
      return (
        <pre
          key={i}
          className="bg-[#F5F0EB] border border-[#E8DDD4] rounded p-3 text-sm font-mono overflow-x-auto my-2"
        >
          <code>{inner}</code>
        </pre>
      )
    }

    // Inline code spans within normal text
    const inlineParts = part.split(/(`[^`]+`)/g)
    return (
      <span key={i}>
        {inlineParts.map((inlinePart, j) => {
          if (inlinePart.startsWith('`') && inlinePart.endsWith('`') && inlinePart.length > 2) {
            return (
              <code key={j} className="bg-[#F5F0EB] rounded px-1 font-mono text-sm">
                {inlinePart.slice(1, -1)}
              </code>
            )
          }
          return <span key={j}>{inlinePart}</span>
        })}
      </span>
    )
  })
}

export default function MessageBubble({ role, content, roleKey }: MessageBubbleProps) {
  if (role === 'user') {
    return (
      <div className="flex justify-end mb-4">
        <div
          className="max-w-[70%] px-4 py-3 bg-[#E8633A] text-white text-sm leading-relaxed"
          style={{ borderRadius: '16px 16px 4px 16px' }}
        >
          {renderContent(content)}
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-start mb-4 max-w-[70%]">
      {roleKey && (
        <div className="mb-1.5">
          <RoleChip roleKey={roleKey} />
        </div>
      )}
      <div
        className="px-4 py-3 bg-white border border-[#E8DDD4] text-[#1A1A2E] text-sm leading-relaxed"
        style={{ borderRadius: '4px 16px 16px 16px' }}
      >
        {renderContent(content)}
      </div>
    </div>
  )
}
