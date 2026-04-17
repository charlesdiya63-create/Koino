type BadgeVariant = 'success' | 'error' | 'warning' | 'info' | 'neutral'

interface BadgeProps {
  variant?: BadgeVariant
  children: React.ReactNode
}

const variantStyles: Record<BadgeVariant, React.CSSProperties> = {
  success: { backgroundColor: '#D1FAE5', color: '#065F46' },
  error: { backgroundColor: '#FEE2E2', color: '#991B1B' },
  warning: { backgroundColor: '#FEF3C7', color: '#92400E' },
  info: { backgroundColor: '#DBEAFE', color: '#1E40AF' },
  neutral: { backgroundColor: 'var(--color-surface-elevated)', color: 'var(--color-text-secondary)' },
}

function Badge({ variant = 'neutral', children }: BadgeProps) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '2px 10px',
        borderRadius: 'var(--radius-full)',
        fontSize: 'var(--text-xs)',
        fontWeight: '500',
        whiteSpace: 'nowrap',
        ...variantStyles[variant],
      }}
    >
      {children}
    </span>
  )
}

export { Badge }
