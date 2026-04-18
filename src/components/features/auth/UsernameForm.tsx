'use client'

import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useRouter } from 'next/navigation'
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

const schema = z.object({
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username must be 30 characters or fewer')
    .regex(/^[a-zA-Z0-9_]+$/, 'Only letters, numbers, and underscores'),
})

type FormData = z.infer<typeof schema>
type AvailabilityState = 'idle' | 'checking' | 'available' | 'taken'

export default function UsernameForm() {
  const router = useRouter()
  const [serverError, setServerError] = useState('')
  const [availability, setAvailability] = useState<AvailabilityState>('idle')
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) })

  const usernameValue = watch('username', '')

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)

    if (!usernameValue || usernameValue.length < 3) {
      setAvailability('idle')
      return
    }

    setAvailability('checking')
    debounceRef.current = setTimeout(async () => {
      const supabase = createClient()
      const { data } = await supabase
        .from('profiles')
        .select('id')
        .ilike('username', usernameValue)
        .maybeSingle()

      setAvailability(data ? 'taken' : 'available')
    }, 300)

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [usernameValue])

  const onSubmit = async (data: FormData) => {
    if (availability !== 'available') return
    setServerError('')

    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { error } = await supabase
      .from('profiles')
      .update({ username: data.username })
      .eq('id', user.id)

    if (error) {
      setServerError(
        error.message.includes('unique')
          ? 'That username is already taken.'
          : error.message
      )
      return
    }

    router.push('/')
    router.refresh()
  }

  const availabilityIcon = () => {
    if (availability === 'checking')
      return <Loader2 size={16} style={{ color: 'var(--color-text-secondary)', animation: 'spin 1s linear infinite' }} />
    if (availability === 'available')
      return <CheckCircle2 size={16} style={{ color: 'var(--color-success)' }} />
    if (availability === 'taken')
      return <XCircle size={16} style={{ color: 'var(--color-error)' }} />
    return null
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
    >
      <div style={{ position: 'relative' }}>
        <Input
          label="Choose your @username"
          placeholder="e.g. amara_obi"
          autoComplete="username"
          error={errors.username?.message || (availability === 'taken' ? 'Username is already taken' : undefined)}
          helperText={availability === 'available' ? 'Username is available ✓' : undefined}
          {...register('username')}
        />
        {usernameValue.length >= 3 && (
          <div
            style={{
              position: 'absolute',
              right: 16,
              top: 38,
              display: 'flex',
              alignItems: 'center',
            }}
          >
            {availabilityIcon()}
          </div>
        )}
      </div>

      <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)', margin: 0 }}>
        3–30 characters. Letters, numbers, and underscores only. This is how people find you.
      </p>

      {serverError && (
        <p
          role="alert"
          style={{ fontSize: 'var(--text-sm)', color: 'var(--color-error)', margin: 0 }}
        >
          {serverError}
        </p>
      )}

      <Button
        type="submit"
        loading={isSubmitting}
        disabled={availability !== 'available'}
        fullWidth
        style={{ marginTop: 8 }}
      >
        Claim @{usernameValue || 'username'}
      </Button>
    </form>
  )
}
