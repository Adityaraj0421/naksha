import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import MessageBubble from '@/components/chat/MessageBubble'

describe('MessageBubble', () => {
  it('renders user message right-aligned', () => {
    const { container } = render(
      <MessageBubble role="user" content="Hello from user" />
    )
    // Outer div should be flex justify-end
    const outer = container.firstChild as HTMLElement
    expect(outer).toHaveClass('justify-end')
    expect(screen.getByText('Hello from user')).toBeInTheDocument()
  })

  it('renders assistant message with role chip', () => {
    render(
      <MessageBubble role="assistant" content="Hello from assistant" roleKey="ui-designer" />
    )
    // Role chip should show the human-readable label
    expect(screen.getByText('UI Designer')).toBeInTheDocument()
    expect(screen.getByText('Hello from assistant')).toBeInTheDocument()
  })

  it('renders assistant message without role chip when no roleKey', () => {
    const { container } = render(
      <MessageBubble role="assistant" content="No role message" />
    )
    // Should not find any chip text
    expect(screen.getByText('No role message')).toBeInTheDocument()
    // No role chip rendered
    const spans = container.querySelectorAll('span.rounded-\\[20px\\]')
    expect(spans.length).toBe(0)
  })

  it('wraps backtick code blocks in pre>code', () => {
    const { container } = render(
      <MessageBubble role="assistant" content={'Here is code:\n```\nconst x = 1\n```'} />
    )
    const pre = container.querySelector('pre')
    expect(pre).toBeInTheDocument()
    const code = pre?.querySelector('code')
    expect(code).toBeInTheDocument()
    expect(code?.textContent).toContain('const x = 1')
  })

  it('wraps inline backtick spans in code elements', () => {
    const { container } = render(
      <MessageBubble role="user" content="Use `useState` hook" />
    )
    const code = container.querySelector('code')
    expect(code).toBeInTheDocument()
    expect(code?.textContent).toBe('useState')
  })
})
