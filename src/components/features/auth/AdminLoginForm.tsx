'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ShieldOff } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

const schema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
})

type FormData = z.infer<typeof schema>

export default function AdminLoginForm() {
  const router = useRouter()
  const [serverError, setServerError] = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) })

  const onSubmit = async (data: FormData) => {
    setServerError('')
    const supabase = createClient()

    // 1. Sign in
    const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
      email: data.email,
      password: data.password,
    })

    if (signInError || !signInData.user) {
      setServerError('Invalid email or password.')
      return
    }

    // 2. Verify admin role
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', signInData.user.id)
      .single()

    if (profileError || !profile || profile.role !== 'admin') {
      // Not an admin — sign them out immediately
      await supabase.auth.signOut()
      setServerError('This account does not have admin access.')
      return
    }

    // 3. Admin verified — go to admin dashboard
    router.push('/admin')
    router.refresh()
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
    >
      <Input
        label="Admin email"
        type="email"
        placeholder="admin@koino.app"
        autoComplete="email"
        error={errors.email?.message}
        {...register('email')}
      />
      <Input
        label="Password"
        type="password"
        placeholder="Your password"
        autoComplete="current-password"
        error={errors.password?.message}
        {...register('password')}
      />

      {serverError && (
        <p
          role="alert"
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            fontSize: 'var(--text-sm)',
            color: 'var(--color-error)',
            margin: 0,
            padding: '10px 12px',
            backgroundColor: 'rgba(239,68,68,0.08)',
            border: '1px solid rgba(239,68,68,0.2)',
            borderRadius: 'var(--radius-md)',
          }}
        >
          <ShieldOff size={14} />
          {serverError}
        </p>
      )}

      <Button type="submit" loading={isSubmitting} fullWidth style={{ marginTop: 8 }}>
        Sign in to admin
      </Button>

      <p style={{
        textAlign: 'center',
        fontSize: 'var(--text-xs)',
        color: 'var(--color-text-tertiary)',
        marginTop: 4,
      }}>
        Not an admin?{' '}
        <Link href="/login" style={{ color: 'var(--color-primary)' }}>
          Go to user sign-in
        </Link>
      </p>
    </form>
  )
}
