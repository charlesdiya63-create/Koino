'use client'

import { useState, useEffect } from 'react'
import { Save, CheckCircle2, AlertCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Skeleton'
import type { PlatformSetting } from '@/types'

interface SettingDef {
  key: string
  label: string
  description: string
  unit: string
  min: number
  max: number
  step: number
}

const SETTINGS_DEFS: SettingDef[] = [
  {
    key: 'buy_fee_percent',
    label: 'Buy fee',
    description: 'Platform fee charged on all buy transactions.',
    unit: '%',
    min: 0, max: 10, step: 0.01,
  },
  {
    key: 'sell_fee_percent',
    label: 'Sell fee',
    description: 'Platform fee charged on all sell transactions.',
    unit: '%',
    min: 0, max: 10, step: 0.01,
  },
  {
    key: 'swap_spread_percent',
    label: 'Swap spread',
    description: 'Exchange rate spread applied on swaps (Koino earns this).',
    unit: '%',
    min: 0, max: 5, step: 0.01,
  },
  {
    key: 'transfer_fee_flat_usdt',
    label: 'Transfer fee (flat USDT)',
    description: 'Flat fee charged per username transfer. Set to 0 for free transfers.',
    unit: 'USDT',
    min: 0, max: 100, step: 0.01,
  },
  {
    key: 'interest_rate_apy_usdt',
    label: 'USDT interest APY',
    description: 'Annual percentage yield for users with interest wallets enabled.',
    unit: '%',
    min: 0, max: 100, step: 0.1,
  },
]

interface SettingState {
  value: string
  originalValue: string
  saving: boolean
  saved: boolean
  error: string | null
  updatedAt: string | null
  updatedBy: string | null
}

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<Record<string, SettingState>>({})
  const [loading, setLoading]   = useState(true)

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data, error } = await supabase
        .from('platform_settings')
        .select('*')
        .in('key', SETTINGS_DEFS.map((s) => s.key))

      if (error) { console.error(error); setLoading(false); return }

      const map: Record<string, SettingState> = {}
      for (const def of SETTINGS_DEFS) {
        const row = (data ?? []).find((r: PlatformSetting) => r.key === def.key)
        map[def.key] = {
          value: row?.value ?? '0',
          originalValue: row?.value ?? '0',
          saving: false,
          saved: false,
          error: null,
          updatedAt: row?.updated_at ?? null,
          updatedBy: row?.updated_by ?? null,
        }
      }
      setSettings(map)
      setLoading(false)
    }
    load()
  }, [])

  function updateValue(key: string, value: string) {
    setSettings((prev) => ({
      ...prev,
      [key]: { ...prev[key], value, saved: false, error: null },
    }))
  }

  async function save(key: string) {
    const state = settings[key]
    if (!state) return

    const num = parseFloat(state.value)
    const def = SETTINGS_DEFS.find((d) => d.key === key)!
    if (isNaN(num) || num < def.min || num > def.max) {
      setSettings((prev) => ({
        ...prev,
        [key]: { ...prev[key], error: `Value must be between ${def.min} and ${def.max}` },
      }))
      return
    }

    setSettings((prev) => ({ ...prev, [key]: { ...prev[key], saving: true, error: null } }))

    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()

      const { error } = await supabase
        .from('platform_settings')
        .update({ value: num.toString(), updated_by: user?.id, updated_at: new Date().toISOString() })
        .eq('key', key)

      if (error) throw error

      // Insert admin log
      await supabase.from('admin_logs').insert({
        admin_id: user!.id,
        action: 'setting_update',
        details: { key, old_value: state.originalValue, new_value: num.toString() },
      })

      setSettings((prev) => ({
        ...prev,
        [key]: {
          ...prev[key],
          saving: false,
          saved: true,
          originalValue: num.toString(),
          value: num.toString(),
          error: null,
          updatedAt: new Date().toISOString(),
          updatedBy: user?.id ?? null,
        },
      }))

      // Clear saved indicator after 3 seconds
      setTimeout(() => {
        setSettings((prev) => ({
          ...prev,
          [key]: { ...prev[key], saved: false },
        }))
      }, 3000)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Save failed'
      setSettings((prev) => ({
        ...prev,
        [key]: { ...prev[key], saving: false, error: message },
      }))
    }
  }

  return (
    <div>
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--color-text-primary)', margin: '0 0 6px' }}>
          Platform settings
        </h1>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)', margin: 0 }}>
          Configure fees and platform behaviour. Changes are logged to the audit trail.
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 680 }}>
        {loading ? (
          SETTINGS_DEFS.map((_, i) => (
            <Skeleton key={i} style={{ height: 100, borderRadius: 'var(--radius-lg)' }} />
          ))
        ) : (
          SETTINGS_DEFS.map((def) => {
            const state = settings[def.key]
            if (!state) return null
            const isDirty = state.value !== state.originalValue

            return (
              <div key={def.key} style={{
                backgroundColor: 'var(--color-surface)',
                border: `1px solid ${state.error ? 'var(--color-error)' : 'var(--color-border)'}`,
                borderRadius: 'var(--radius-lg)',
                padding: '20px 24px',
              }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <div style={{ fontWeight: 700, fontSize: 'var(--text-base)', color: 'var(--color-text-primary)', marginBottom: 4 }}>
                      {def.label}
                    </div>
                    <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)', marginBottom: 12 }}>
                      {def.description}
                    </div>
                    {/* Input */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
                        <input
                          type="number"
                          value={state.value}
                          onChange={(e) => updateValue(def.key, e.target.value)}
                          min={def.min}
                          max={def.max}
                          step={def.step}
                          style={{
                            width: 120, height: 40, paddingLeft: 12,
                            paddingRight: def.unit.length > 1 ? 48 : 36,
                            backgroundColor: 'var(--color-surface-elevated)',
                            border: '1px solid var(--color-border)',
                            borderRadius: 'var(--radius-md)',
                            fontSize: 'var(--text-base)', fontWeight: 700,
                            color: 'var(--color-text-primary)',
                            fontFamily: 'var(--font-mono)',
                            outline: 'none',
                          }}
                        />
                        <span style={{
                          position: 'absolute', right: 10,
                          fontSize: 'var(--text-sm)', color: 'var(--color-text-tertiary)',
                          fontWeight: 600, pointerEvents: 'none',
                        }}>
                          {def.unit}
                        </span>
                      </div>

                      <Button
                        size="sm"
                        variant={isDirty ? 'primary' : 'secondary'}
                        loading={state.saving}
                        disabled={!isDirty || state.saving}
                        onClick={() => save(def.key)}
                      >
                        <Save size={13} />
                        Save
                      </Button>

                      {state.saved && (
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 'var(--text-xs)', color: 'var(--color-success)', fontWeight: 600 }}>
                          <CheckCircle2 size={13} /> Saved
                        </span>
                      )}
                    </div>

                    {state.error && (
                      <p style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 'var(--text-xs)', color: 'var(--color-error)', margin: '8px 0 0', fontWeight: 500 }}>
                        <AlertCircle size={12} /> {state.error}
                      </p>
                    )}
                  </div>

                  {/* Last updated */}
                  {state.updatedAt && (
                    <div style={{ textAlign: 'right', minWidth: 140 }}>
                      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)', fontWeight: 600, marginBottom: 2 }}>
                        Last updated
                      </div>
                      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>
                        {new Date(state.updatedAt).toLocaleString()}
                      </div>
                      {state.updatedBy && (
                        <div style={{ fontSize: '10px', color: 'var(--color-text-tertiary)', fontFamily: 'var(--font-mono)', marginTop: 2 }}>
                          {state.updatedBy.slice(0, 8)}…
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
