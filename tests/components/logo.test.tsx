import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { Logo } from '@/components/logo'

describe('Logo', () => {
  it('renders the wordmark "naksha"', () => {
    render(<Logo />)
    expect(screen.getByText('naksha')).toBeInTheDocument()
  })

  it('renders the SVG mark', () => {
    const { container } = render(<Logo />)
    expect(container.querySelector('svg')).toBeInTheDocument()
  })
})
