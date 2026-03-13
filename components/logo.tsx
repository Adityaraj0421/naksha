interface LogoProps {
  size?: 'sm' | 'md' | 'lg'
  variant?: 'light' | 'dark'
}

const sizes = {
  sm: { mark: 22, fontSize: '15px', gap: '8px' },
  md: { mark: 32, fontSize: '22px', gap: '10px' },
  lg: { mark: 48, fontSize: '36px', gap: '16px' },
}

export function Logo({ size = 'md', variant = 'light' }: LogoProps) {
  const { mark, fontSize, gap } = sizes[size]
  const wordmarkColor = variant === 'dark' ? '#ffffff' : '#1A1A2E'
  const ghostOpacity = variant === 'dark' ? '0.1' : '0.12'

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap }}>
      {/* 3×3 dots grid mark — corners at 100%, centre at 45%, edges at 12% */}
      <svg width={mark} height={mark} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="9"  cy="9"  r="7" fill="#E8633A" />
        <circle cx="24" cy="9"  r="7" fill={variant === 'dark' ? '#ffffff' : '#E8633A'} opacity={ghostOpacity} />
        <circle cx="39" cy="9"  r="7" fill="#E8633A" />
        <circle cx="9"  cy="24" r="7" fill={variant === 'dark' ? '#ffffff' : '#E8633A'} opacity={ghostOpacity} />
        <circle cx="24" cy="24" r="7" fill="#E8633A" opacity=".45" />
        <circle cx="39" cy="24" r="7" fill={variant === 'dark' ? '#ffffff' : '#E8633A'} opacity={ghostOpacity} />
        <circle cx="9"  cy="39" r="7" fill="#E8633A" />
        <circle cx="24" cy="39" r="7" fill={variant === 'dark' ? '#ffffff' : '#E8633A'} opacity={ghostOpacity} />
        <circle cx="39" cy="39" r="7" fill="#E8633A" />
      </svg>
      <span
        style={{
          fontSize,
          fontWeight: 700,
          color: wordmarkColor,
          letterSpacing: '-0.08em',
          lineHeight: 1,
        }}
      >
        naksha
      </span>
    </div>
  )
}
