'use client'

import { useCallback, useRef, useState } from 'react'
import { Upload, FileCheck } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'

const MAX_SIZE_MB = 10
const ACCEPTED = ['image/jpeg', 'image/png', 'application/pdf']

interface KYCStep1Props {
  userId: string
  onComplete: (path: string) => void
}

export default function KYCStep1({ userId, onComplete }: KYCStep1Props) {
  const [dragging, setDragging] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const validate = (f: File): string | null => {
    if (!ACCEPTED.includes(f.type)) return 'Only JPG, PNG, or PDF files are accepted.'
    if (f.size > MAX_SIZE_MB * 1024 * 1024) return `File must be under ${MAX_SIZE_MB}MB.`
    return null
  }

  const handleFile = (f: File) => {
    const err = validate(f)
    if (err) { setError(err); return }
    setError('')
    setFile(f)
    if (f.type.startsWith('image/')) {
      const reader = new FileReader()
      reader.onload = (e) => setPreview(e.target?.result as string)
      reader.readAsDataURL(f)
    } else {
      setPreview(null)
    }
  }

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const f = e.dataTransfer.files[0]
    if (f) handleFile(f)
  }, [])

  const handleUpload = async () => {
    if (!file) return
    setUploading(true)
    setError('')

    const ext = file.name.split('.').pop()
    const path = `${userId}/id-${Date.now()}.${ext}`
    const supabase = createClient()

    const { error: uploadError } = await supabase.storage
      .from('kyc-documents')
      .upload(path, file, { upsert: true })

    setUploading(false)
    if (uploadError) {
      setError('Upload failed. Please try again.')
      return
    }

    onComplete(path)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)', margin: 0, lineHeight: 1.6 }}>
        Upload a clear photo of your government-issued ID (passport, national ID, or driver's licence).
      </p>

      <div
        onClick={() => !file && inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        style={{
          border: `2px dashed ${dragging ? 'var(--color-primary)' : file ? 'var(--color-success)' : 'var(--color-border)'}`,
          borderRadius: 'var(--radius-lg)',
          padding: '32px 24px',
          textAlign: 'center',
          cursor: file ? 'default' : 'pointer',
          backgroundColor: dragging ? 'rgba(16,185,129,0.05)' : 'var(--color-surface-elevated)',
          transition: 'border-color var(--transition-fast), background-color var(--transition-fast)',
        }}
      >
        {preview ? (
          <img
            src={preview}
            alt="ID document preview"
            style={{ maxHeight: 180, maxWidth: '100%', borderRadius: 'var(--radius-md)', objectFit: 'contain' }}
          />
        ) : file ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
            <FileCheck size={40} style={{ color: 'var(--color-success)' }} />
            <span style={{ color: 'var(--color-text-primary)', fontSize: 'var(--text-sm)', fontWeight: 500 }}>{file.name}</span>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
            <Upload size={32} style={{ color: 'var(--color-text-tertiary)' }} />
            <div>
              <p style={{ color: 'var(--color-text-primary)', fontSize: 'var(--text-sm)', fontWeight: 500, margin: '0 0 4px' }}>
                Drag & drop your ID here
              </p>
              <p style={{ color: 'var(--color-text-tertiary)', fontSize: 'var(--text-xs)', margin: 0 }}>
                JPG, PNG or PDF — max 10MB
              </p>
            </div>
            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-primary)' }}>or click to browse</span>
          </div>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.pdf"
        style={{ display: 'none' }}
        onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f) }}
      />

      {error && (
        <p role="alert" style={{ fontSize: 'var(--text-sm)', color: 'var(--color-error)', margin: 0 }}>
          {error}
        </p>
      )}

      {file && (
        <div style={{ display: 'flex', gap: 12 }}>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => { setFile(null); setPreview(null); setError('') }}
            style={{ flex: 1 }}
          >
            Change file
          </Button>
          <Button
            loading={uploading}
            onClick={handleUpload}
            style={{ flex: 2 }}
          >
            Continue →
          </Button>
        </div>
      )}
    </div>
  )
}
