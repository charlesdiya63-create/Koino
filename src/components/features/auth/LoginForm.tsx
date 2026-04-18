'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

const schema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
})

type FormData = z.infer<typeof schema>

export default function LoginForm() {
  const router = useRouter()
  const [serverError, setServerError] = useState('')
  const [resetSent, setResetSent] = useState(false)

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) })

  const onSubmit = async (data: FormData) => {
    setServerError('')
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({
      email: data.email,
      password: data.password,
    })

    if (error) {
      setServerError('Invalid email or password.')
      return
    }

    router.push('/')
    router.refresh()
  }

  const handleForgotPassword = async () => {
    const email = getValues('email')
    if (!email) {
      setServerError('Enter your email address first.')
      return
    }
    const supabase = createClient()
    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset-password`,
    })
    setResetSent(true)
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
    >
      <Input
        label="Email"
        type="email"
        placeholder="you@example.com"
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

      <button
        type="button"
        onClick={handleForgotPassword}
        style={{
          alignSelf: 'flex-end',
          background: 'none',
          border: 'none',
          color: 'var(--color-text-secondary)',
          fontSize: 'var(--text-sm)',
          cursor: 'pointer',
          padding: 0,
          marginTop: -8,
        }}
      >
        Forgot password?
      </button>

      {resetSent && (
        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-success)', margin: 0 }}>
          Password reset email sent — check your inbox.
        </p>
      )}

      {serverError && (
        <p
          role="alert"
          style={{ fontSize: 'var(--text-sm)', color: 'var(--color-error)', margin: 0 }}
        >
          {serverError}
        </p>
      )}

      <Button type="submit" loading={isSubmitting} fullWidth style={{ marginTop: 8 }}>
        Sign in
      </Button>

      <p
        style={{
          textAlign: 'center',
          fontSize: 'var(--text-sm)',
          color: 'var(--color-text-secondary)',
          marginTop: 8,
        }}
      >
        Don&apos;t have an account?{' '}
        <Link href="/register" style={{ color: 'var(--color-primary)' }}>
          Create one
        </Link>
      </p>
    </form>
  )
}
