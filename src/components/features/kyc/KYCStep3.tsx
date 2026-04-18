'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

const schema = z.object({
  fullName: z.string().min(2, 'Enter your full legal name'),
  dateOfBirth: z.string().min(1, 'Date of birth is required'),
  idType: z.enum(['national_id', 'passport', 'drivers_license'] as const, {
    message: 'Select an ID type',
  }),
  idNumber: z.string().min(3, 'Enter your ID number'),
})

type FormData = z.infer<typeof schema>

interface KYCStep3Props {
  userId: string
  idDocumentPath: string
  selfiePath: string
  onBack: () => void
}

// Get a signed preview URL from a storage path
function useStorageUrl(path: string) {
  const [url, setUrl] = useState<string | null>(null)
  const supabase = createClient()
  supabase.storage
    .from('kyc-documents')
    .createSignedUrl(path, 60)
    .then(({ data }) => data && setUrl(data.signedUrl))
  return url
}

export default function KYCStep3({ userId, idDocumentPath, selfiePath, onBack }: KYCStep3Props) {
  const router = useRouter()
  const [serverError, setServerError] = useState('')
  const idPreviewUrl = useStorageUrl(idDocumentPath)
  const selfiePreviewUrl = useStorageUrl(selfiePath)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) })

  const onSubmit = async (data: FormData) => {
    setServerError('')
    const supabase = createClient()

    // Insert KYC submission
    const { error: insertError } = await supabase.from('kyc_submissions').insert({
      user_id: userId,
      id_document_url: idDocumentPath,
      selfie_url: selfiePath,
      id_type: data.idType,
      id_number: data.idNumber,
      full_name: data.fullName,
      date_of_birth: data.dateOfBirth,
      status: 'pending',
    })

    if (insertError) {
      setServerError('Submission failed. Please try again.')
      return
    }

    // Update profile kyc_status to submitted
    await supabase
      .from('profiles')
      .update({ kyc_status: 'submitted' })
      .eq('id', userId)

    router.push('/kyc/pending')
    router.refresh()
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)', margin: 0, lineHeight: 1.6 }}>
        Review your documents and fill in the details below.
      </p>

      {/* Document thumbnails */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', fontWeight: 500 }}>Government ID</span>
          <div style={{
            borderRadius: 'var(--radius-md)', overflow: 'hidden', backgroundColor: 'var(--color-surface-elevated)',
            border: '1px solid var(--color-border)', aspectRatio: '4/3',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            {idPreviewUrl ? (
              <img src={idPreviewUrl} alt="ID document" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)' }}>Loading…</span>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)', fontWeight: 500 }}>Selfie</span>
          <div style={{
            borderRadius: 'var(--radius-md)', overflow: 'hidden', backgroundColor: 'var(--color-surface-elevated)',
            border: '1px solid var(--color-border)', aspectRatio: '4/3',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            {selfiePreviewUrl ? (
              <img src={selfiePreviewUrl} alt="Selfie" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)' }}>Loading…</span>
            )}
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
      >
        <Input
          label="Full legal name"
          placeholder="As it appears on your ID"
          error={errors.fullName?.message}
          {...register('fullName')}
        />
        <Input
          label="Date of birth"
          type="date"
          error={errors.dateOfBirth?.message}
          {...register('dateOfBirth')}
        />

        {/* ID type select */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <label style={{ fontSize: 'var(--text-sm)', fontWeight: 500, color: errors.idType ? 'var(--color-error)' : 'var(--color-text-secondary)' }}>
            ID type
          </label>
          <select
            style={{
              height: 52, padding: '0 16px',
              backgroundColor: 'var(--color-surface-elevated)',
              border: `1px solid ${errors.idType ? 'var(--color-error)' : 'var(--color-border)'}`,
              borderRadius: 'var(--radius-md)',
              color: 'var(--color-text-primary)',
              fontSize: 'var(--text-base)',
              outline: 'none',
              cursor: 'pointer',
              appearance: 'none',
              WebkitAppearance: 'none',
            }}
            {...register('idType')}
          >
            <option value="">Select ID type</option>
            <option value="national_id">National ID</option>
            <option value="passport">Passport</option>
            <option value="drivers_license">Driver&apos;s Licence</option>
          </select>
          {errors.idType && (
            <p role="alert" style={{ fontSize: 'var(--text-sm)', color: 'var(--color-error)', margin: 0 }}>
              {errors.idType.message}
            </p>
          )}
        </div>

        <Input
          label="ID number"
          placeholder="e.g. A12345678"
          error={errors.idNumber?.message}
          {...register('idNumber')}
        />

        {serverError && (
          <p role="alert" style={{ fontSize: 'var(--text-sm)', color: 'var(--color-error)', margin: 0 }}>
            {serverError}
          </p>
        )}

        <div style={{ display: 'flex', gap: 12, marginTop: 4 }}>
          <Button type="button" variant="ghost" onClick={onBack} style={{ flex: 1 }}>
            ← Back
          </Button>
          <Button type="submit" loading={isSubmitting} style={{ flex: 2 }}>
            Submit for review
          </Button>
        </div>
      </form>
    </div>
  )
}
