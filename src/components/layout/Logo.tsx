import Link from 'next/link'
import Image from 'next/image'

interface LogoProps {
  /** Icon/wordmark height in pixels. Width adjusts automatically. */
  size?: number
  /** When true (default), renders the full KOINO wordmark. When false, renders
   *  just the hexagon mark. */
  showText?: boolean
  /** Where the logo links to. Defaults to `/dashboard`. Pass null to disable. */
  href?: string | null
}

/** KOINO brand logo — full wordmark or mark-only. */
export default function Logo({ size = 32, showText = true, href = '/dashboard' }: LogoProps) {
  const content = showText ? (
    // Full wordmark — mark + "KOINO" letters. The source image is ~3:1.
    <Image
      src="/koino-logo.png"
      alt="Koino"
      width={size * 3}
      height={size}
      priority
      style={{ height: size, width: 'auto', objectFit: 'contain' }}
    />
  ) : (
    // Just the hexagon mark
    <Image
      src="/favicon.png"
      alt="Koino"
      width={size}
      height={size}
      priority
      style={{ height: size, width: size, objectFit: 'contain' }}
    />
  )

  if (!href) return content

  return (
    <Link
      href={href}
      style={{
        display: 'inline-flex', alignItems: 'center',
        textDecoration: 'none', color: 'inherit',
      }}
    >
      {content}
    </Link>
  )
}
