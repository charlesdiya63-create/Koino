'use client'

import { useState } from 'react'
import KYCStep1 from './KYCStep1'
import KYCStep2 from './KYCStep2'
import KYCStep3 from './KYCStep3'

interface KYCFormProps {
  userId: string
}

const STEPS = ['Government ID', 'Selfie', 'Review']

function StepIndicator({ current }: { current: number }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 0, marginBottom: 28 }}>
      {STEPS.map((label, i) => {
        const stepNum = i + 1
        const isDone = stepNum < current
        const isActive = stepNum === current
        return (
          <div key={label} style={{ display: 'flex', alignItems: 'center', flex: i < STEPS.length - 1 ? 1 : undefined }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
              <div style={{
                width: 28, height: 28, borderRadius: '50%',
                backgroundColor: isDone ? 'var(--color-primary)' : isActive ? 'var(--color-primary)' : 'var(--color-surface-elevated)',
                border: `2px solid ${isDone || isActive ? 'var(--color-primary)' : 'var(--color-border)'}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 'var(--text-xs)', fontWeight: 600,
                color: isDone || isActive ? '#fff' : 'var(--color-text-tertiary)',
                flexShrink: 0,
              }}>
                {isDone ? '✓' : stepNum}
              </div>
              <span style={{
                fontSize: 'var(--text-xs)',
                color: isActive ? 'var(--color-text-primary)' : 'var(--color-text-tertiary)',
                fontWeight: isActive ? 600 : 400,
                whiteSpace: 'nowrap',
              }}>
                {label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div style={{
                flex: 1, height: 2, margin: '0 8px', marginBottom: 20,
                backgroundColor: isDone ? 'var(--color-primary)' : 'var(--color-border)',
                transition: 'background-color var(--transition-base)',
              }} />
            )}
          </div>
        )
      })}
    </div>
  )
}

export default function KYCForm({ userId }: KYCFormProps) {
  const [step, setStep] = useState(1)
  const [idDocumentPath, setIdDocumentPath] = useState('')
  const [selfiePath, setSelfiePath] = useState('')

  return (
    <div>
      <StepIndicator current={step} />
      {step === 1 && (
        <KYCStep1
          userId={userId}
          onComplete={(path) => { setIdDocumentPath(path); setStep(2) }}
        />
      )}
      {step === 2 && (
        <KYCStep2
          userId={userId}
          onComplete={(path) => { setSelfiePath(path); setStep(3) }}
        />
      )}
      {step === 3 && (
        <KYCStep3
          userId={userId}
          idDocumentPath={idDocumentPath}
          selfiePath={selfiePath}
          onBack={() => setStep(2)}
        />
      )}
    </div>
  )
}
