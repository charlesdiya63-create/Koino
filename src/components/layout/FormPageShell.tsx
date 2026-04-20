import { Card } from '@/components/ui/Card'

interface FormPageShellProps {
  title: string
  subtitle?: string
  children: React.ReactNode
}

/**
 * Constrained-width container for single-form pages (Swap, Send, Receive, Sell).
 * Keeps the form readable on wide screens while still spanning full width on mobile.
 */
export default function FormPageShell({ title, subtitle, children }: FormPageShellProps) {
  return (
    <div style={{ maxWidth: 560, margin: '0 auto' }}>
      <header style={{ marginBottom: 20 }}>
        <h1 style={{
          fontSize: 'var(--text-2xl)',
          fontWeight: 700,
          color: 'var(--color-text-primary)',
          margin: 0,
        }}>
          {title}
        </h1>
        {subtitle && (
          <p style={{
            fontSize: 'var(--text-sm)',
            color: 'var(--color-text-secondary)',
            margin: '6px 0 0',
          }}>
            {subtitle}
          </p>
        )}
      </header>

      <Card>{children}</Card>
    </div>
  )
}
