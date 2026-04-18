'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, RefreshCw, Upload } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'

interface KYCStep2Props {
  userId: string
  onComplete: (path: string) => void
}

type Mode = 'requesting' | 'live' | 'captured' | 'denied' | 'fallback'

export default function KYCStep2({ userId, onComplete }: KYCStep2Props) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [mode, setMode] = useState<Mode>('requesting')
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null)
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  const startCamera = useCallback(async () => {
    setMode('requesting')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
      setMode('live')
    } catch {
      setMode('denied')
    }
  }, [])

  useEffect(() => {
    startCamera()
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop())
    }
  }, [startCamera])

  const capture = () => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) return

    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d')?.drawImage(video, 0, 0)

    canvas.toBlob(
      (blob) => {
        if (!blob) return
        streamRef.current?.getTracks().forEach((t) => t.stop())
        setCapturedBlob(blob)
        setCapturedUrl(URL.createObjectURL(blob))
        setMode('captured')
      },
      'image/jpeg',
      0.9
    )
  }

  const retake = () => {
    if (capturedUrl) URL.revokeObjectURL(capturedUrl)
    setCapturedBlob(null)
    setCapturedUrl(null)
    startCamera()
  }

  const upload = async (blob: Blob) => {
    setUploading(true)
    setError('')
    const path = `${userId}/selfie-${Date.now()}.jpg`
    const supabase = createClient()

    const { error: uploadError } = await supabase.storage
      .from('kyc-documents')
      .upload(path, blob, { contentType: 'image/jpeg', upsert: true })

    setUploading(false)
    if (uploadError) {
      setError('Upload failed. Please try again.')
      return
    }
    onComplete(path)
  }

  const handleFallbackFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    if (!f.type.startsWith('image/')) { setError('Please select an image file.'); return }
    if (f.size > 10 * 1024 * 1024) { setError('File must be under 10MB.'); return }
    setError('')
    setCapturedBlob(f)
    setCapturedUrl(URL.createObjectURL(f))
    setMode('captured')
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)', margin: 0, lineHeight: 1.6 }}>
        Take a selfie so we can match it to your ID. Look directly at the camera with good lighting.
      </p>

      {/* Camera / captured view */}
      <div
        style={{
          position: 'relative',
          borderRadius: 'var(--radius-lg)',
          overflow: 'hidden',
          backgroundColor: '#000',
          aspectRatio: '4/3',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {(mode === 'live' || mode === 'requesting') && (
          <video
            ref={videoRef}
            playsInline
            muted
            style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }}
          />
        )}
        {mode === 'captured' && capturedUrl && (
          <img
            src={capturedUrl}
            alt="Selfie preview"
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        )}
        {mode === 'requesting' && (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.6)' }}>
            <p style={{ color: '#fff', fontSize: 'var(--text-sm)' }}>Requesting camera access…</p>
          </div>
        )}
        {mode === 'denied' && (
          <div style={{ padding: 24, textAlign: 'center' }}>
            <Camera size={40} style={{ color: 'var(--color-text-tertiary)', marginBottom: 12 }} />
            <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)', marginBottom: 16, lineHeight: 1.6 }}>
              Camera access was denied. Enable it in your browser settings or upload a selfie photo instead.
            </p>
            <Button variant="secondary" size="sm" onClick={() => setMode('fallback')}>
              <Upload size={14} /> Upload a photo
            </Button>
          </div>
        )}
        {/* Face guide oval */}
        {mode === 'live' && (
          <div style={{
            position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none',
          }}>
            <div style={{
              width: 160, height: 200,
              border: '2px solid rgba(16,185,129,0.6)',
              borderRadius: '50%',
            }} />
          </div>
        )}
      </div>

      {/* Hidden canvas for capture */}
      <canvas ref={canvasRef} style={{ display: 'none' }} />

      {/* Fallback file input */}
      {mode === 'fallback' && (
        <div>
          <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFallbackFile} />
          <Button variant="secondary" fullWidth onClick={() => fileInputRef.current?.click()}>
            <Upload size={16} /> Choose selfie photo
          </Button>
        </div>
      )}

      {error && (
        <p role="alert" style={{ fontSize: 'var(--text-sm)', color: 'var(--color-error)', margin: 0 }}>
          {error}
        </p>
      )}

      {/* Actions */}
      {mode === 'live' && (
        <Button onClick={capture} fullWidth size="lg">
          <Camera size={18} /> Take photo
        </Button>
      )}
      {mode === 'captured' && capturedBlob && (
        <div style={{ display: 'flex', gap: 12 }}>
          <Button variant="ghost" size="sm" onClick={retake} style={{ flex: 1 }}>
            <RefreshCw size={14} /> Retake
          </Button>
          <Button loading={uploading} onClick={() => upload(capturedBlob)} style={{ flex: 2 }}>
            Use this photo →
          </Button>
        </div>
      )}
    </div>
  )
}
