import { ROLE_LABELS } from '@/lib/ai/roles'
import type { RoleKey } from '@/lib/ai/roles'

interface RoleChipProps {
  roleKey: RoleKey | string
  className?: string
}

export default function RoleChip({ roleKey, className = '' }: RoleChipProps) {
  const label = (ROLE_LABELS as Record<string, string>)[roleKey] ?? roleKey

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-[20px] bg-[#FFF0EB] text-[#E8633A] ${className}`}
    >
      <span
        className="inline-block w-1.5 h-1.5 rounded-full bg-[#E8633A] shrink-0"
        aria-hidden="true"
      />
      {label}
    </span>
  )
}
