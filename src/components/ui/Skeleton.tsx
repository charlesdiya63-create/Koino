import { type HTMLAttributes } from 'react'

interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  width?: string | number
  height?: string | number
  rounded?: boolean
}

function Skeleton({ width, height, rounded = false, style, ...props }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      style={{
        width,
        height,
        borderRadius: rounded ? 'var(--radius-full)' : 'var(--radius-md)',
        backgroundColor: 'var(--color-surface-elevated)',
        animation: 'pulse 1.5s ease-in-out infinite',
        ...style,
      }}
      {...props}
    />
  )
}

// Composite skeleton for common patterns
function SkeletonText({ lines = 1 }: { lines?: number }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          height="16px"
          width={i === lines - 1 && lines > 1 ? '60%' : '100%'}
        />
      ))}
    </div>
  )
}

export { Skeleton, SkeletonText }
