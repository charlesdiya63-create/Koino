'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import Image from 'next/image'
import { Plus, Save, Trash2, AlertCircle, CheckCircle2, Coins, Upload, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Skeleton'
import { Modal } from '@/components/ui/Modal'
import type { PlatformAsset } from '@/types'

interface EditableAsset extends PlatformAsset {
  _dirty?: boolean
  _saving?: boolean
  _error?: string
  _uploading?: boolean
}

const MAX_ICON_SIZE = 2 * 1024 * 1024 // 2 MB

const DEFAULT_NEW: Omit<PlatformAsset, 'created_at' | 'updated_at'> = {
  symbol: '',
  name: '',
  decimals: 8,
  coingecko_id: null,
  icon_color: '#14B8A6',
  icon_url: null,
  sort_order: 100,
  is_active: true,
  group_symbol: null,
}

export default function AdminAssetsPage() {
  const [assets, setAssets]   = useState<EditableAsset[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast]     = useState<{ msg: string; type: 'success' | 'error' } | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<PlatformAsset | null>(null)
  const [newAsset, setNewAsset] = useState(DEFAULT_NEW)
  const [adding, setAdding] = useState(false)
  const fileInputsRef = useRef<Record<string, HTMLInputElement | null>>({})

  const load = useCallback(async () => {
    const supabase = createClient()
    const { data, error } = await supabase
      .from('platform_assets')
      .select('*')
      .order('sort_order', { ascending: true })
    if (!error) setAssets((data ?? []) as EditableAsset[])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  function showToast(msg: string, type: 'success' | 'error') {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3500)
  }

  function updateField<K extends keyof PlatformAsset>(symbol: string, field: K, value: PlatformAsset[K]) {
    setAssets((prev) => prev.map((a) =>
      a.symbol === symbol ? { ...a, [field]: value, _dirty: true, _error: undefined } : a
    ))
  }

  async function saveRow(symbol: string) {
    const row = assets.find((a) => a.symbol === symbol)
    if (!row) return

    setAssets((prev) => prev.map((a) => a.symbol === symbol ? { ...a, _saving: true, _error: undefined } : a))

    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()

      const { error } = await supabase
        .from('platform_assets')
        .update({
          name:         row.name,
          decimals:     row.decimals,
          coingecko_id: row.coingecko_id,
          icon_color:   row.icon_color,
          sort_order:   row.sort_order,
          is_active:    row.is_active,
          group_symbol: row.group_symbol,
        })
        .eq('symbol', symbol)

      if (error) throw error

      await supabase.from('admin_logs').insert({
        admin_id: user!.id,
        action: 'asset_update',
        details: { symbol, name: row.name, is_active: row.is_active },
      })

      setAssets((prev) => prev.map((a) => a.symbol === symbol ? { ...a, _saving: false, _dirty: false } : a))
      showToast(`${symbol} saved.`, 'success')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Save failed'
      setAssets((prev) => prev.map((a) => a.symbol === symbol ? { ...a, _saving: false, _error: message } : a))
      showToast(message, 'error')
    }
  }

  async function uploadIcon(symbol: string, file: File) {
    if (file.size > MAX_ICON_SIZE) {
      showToast('Icon must be under 2 MB', 'error')
      return
    }
    if (!file.type.startsWith('image/')) {
      showToast('File must be an image', 'error')
      return
    }

    setAssets((prev) => prev.map((a) => a.symbol === symbol ? { ...a, _uploading: true } : a))

    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()

      const ext = file.name.split('.').pop()?.toLowerCase() || 'png'
      const path = `${symbol.toLowerCase()}-${Date.now()}.${ext}`

      // Upload
      const { error: uploadErr } = await supabase.storage
        .from('asset-icons')
        .upload(path, file, { contentType: file.type, upsert: true })
      if (uploadErr) throw uploadErr

      // Get public URL
      const { data: urlData } = supabase.storage.from('asset-icons').getPublicUrl(path)
      const iconUrl = urlData.publicUrl

      // Update the asset row with the new URL
      const { error: updateErr } = await supabase
        .from('platform_assets')
        .update({ icon_url: iconUrl })
        .eq('symbol', symbol)
      if (updateErr) throw updateErr

      await supabase.from('admin_logs').insert({
        admin_id: user!.id,
        action: 'asset_icon_upload',
        details: { symbol, path, size: file.size },
      })

      setAssets((prev) => prev.map((a) =>
        a.symbol === symbol ? { ...a, icon_url: iconUrl, _uploading: false } : a
      ))
      showToast(`Icon uploaded for ${symbol}.`, 'success')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Upload failed'
      setAssets((prev) => prev.map((a) => a.symbol === symbol ? { ...a, _uploading: false } : a))
      showToast(message, 'error')
    }
  }

  async function removeIcon(symbol: string) {
    setAssets((prev) => prev.map((a) => a.symbol === symbol ? { ...a, _uploading: true } : a))
    try {
      const supabase = createClient()
      const { error } = await supabase
        .from('platform_assets')
        .update({ icon_url: null })
        .eq('symbol', symbol)
      if (error) throw error

      setAssets((prev) => prev.map((a) =>
        a.symbol === symbol ? { ...a, icon_url: null, _uploading: false } : a
      ))
      showToast(`Icon removed for ${symbol}.`, 'success')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to remove'
      setAssets((prev) => prev.map((a) => a.symbol === symbol ? { ...a, _uploading: false } : a))
      showToast(message, 'error')
    }
  }

  async function addNew() {
    if (!newAsset.symbol.trim() || !newAsset.name.trim()) {
      showToast('Symbol and name are required', 'error')
      return
    }
    setAdding(true)
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()

      const symbol = newAsset.symbol.trim().toUpperCase()

      // Create the asset
      const { error: assetErr } = await supabase
        .from('platform_assets')
        .insert({ ...newAsset, symbol })
      if (assetErr) throw assetErr

      // Also create a matching deposit-address row (empty) so admin can fill it in
      await supabase
        .from('platform_deposit_addresses')
        .insert({ asset: symbol, network: null, address: null })

      await supabase.from('admin_logs').insert({
        admin_id: user!.id,
        action: 'asset_create',
        details: { symbol, name: newAsset.name },
      })

      // Auto-create wallets for every existing approved user
      await supabase.rpc('sync_wallets_for_all_users')

      showToast(`${symbol} added & wallets synced.`, 'success')
      setAddOpen(false)
      setNewAsset(DEFAULT_NEW)
      await load()
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to add asset'
      showToast(message, 'error')
    } finally {
      setAdding(false)
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      const symbol = pendingDelete.symbol

      // Safety: refuse to delete a group parent while children still reference it
      const children = assets.filter((a) => a.group_symbol === symbol)
      if (children.length > 0) {
        showToast(
          `${symbol} is a group parent of ${children.length} asset(s) (${children.map((c) => c.symbol).join(', ')}). Remove or re-group the children first.`,
          'error'
        )
        setPendingDelete(null)
        return
      }

      // Delete deposit-address row first (cascade safety)
      await supabase.from('platform_deposit_addresses').delete().eq('asset', symbol)
      const { error } = await supabase.from('platform_assets').delete().eq('symbol', symbol)
      if (error) throw error

      await supabase.from('admin_logs').insert({
        admin_id: user!.id,
        action: 'asset_delete',
        details: { symbol },
      })

      setPendingDelete(null)
      await load()
      showToast(`${symbol} removed.`, 'success')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Delete failed'
      showToast(message, 'error')
    }
  }

  return (
    <div>
      {/* Toast */}
      {toast && (
        <div style={{
          position: 'fixed', top: 24, right: 24, zIndex: 200,
          padding: '12px 20px', borderRadius: 'var(--radius-md)',
          backgroundColor: toast.type === 'success' ? '#D1FAE5' : '#FEE2E2',
          color: toast.type === 'success' ? '#065F46' : '#991B1B',
          fontWeight: 600, fontSize: 'var(--text-sm)',
          boxShadow: 'var(--shadow-lg)',
        }}>
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 28, gap: 16, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--color-text-primary)', margin: '0 0 6px' }}>
            Assets
          </h1>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)', margin: 0 }}>
            Manage supported cryptocurrencies. Configure network and fees on the{' '}
            <a href="/admin/deposit-addresses" style={{ color: 'var(--color-primary)' }}>Deposit addresses</a> page.
          </p>
        </div>
        <Button onClick={() => setAddOpen(true)}>
          <Plus size={15} />
          Add asset
        </Button>
      </div>

      {/* Table */}
      <div style={{
        backgroundColor: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-lg)',
        overflow: 'hidden',
      }}>
        {loading ? (
          <div style={{ padding: 16 }}>
            {[1,2,3,4,5].map((i) => <Skeleton key={i} style={{ height: 48, marginBottom: 6 }} />)}
          </div>
        ) : assets.length === 0 ? (
          <div style={{ padding: '48px 24px', textAlign: 'center', color: 'var(--color-text-tertiary)' }}>
            <Coins size={32} style={{ marginBottom: 12 }} />
            <p style={{ fontSize: 'var(--text-sm)', margin: 0 }}>No assets yet. Click “Add asset” to get started.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 900 }}>
              <thead>
                <tr>
                  {['Icon', 'Symbol', 'Name', 'Decimals', 'Sort', 'Color', 'CoinGecko', 'Group', 'Status', ''].map((h) => (
                    <th key={h} style={{
                      padding: '12px 14px', textAlign: 'left',
                      fontSize: 'var(--text-xs)', fontWeight: 700,
                      color: 'var(--color-text-tertiary)',
                      textTransform: 'uppercase', letterSpacing: '0.05em',
                      borderBottom: '1px solid var(--color-border)',
                      whiteSpace: 'nowrap',
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {assets.map((asset) => (
                  <tr key={asset.symbol} style={{ borderBottom: '1px solid var(--color-border)' }}>
                    {/* Icon column — click to upload */}
                    <td style={{ padding: '10px 14px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <input
                          ref={(el) => { fileInputsRef.current[asset.symbol] = el }}
                          type="file"
                          accept="image/png,image/jpeg,image/svg+xml,image/webp"
                          style={{ display: 'none' }}
                          onChange={(e) => {
                            const file = e.target.files?.[0]
                            if (file) uploadIcon(asset.symbol, file)
                            e.target.value = '' // reset so same file can be re-picked
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => fileInputsRef.current[asset.symbol]?.click()}
                          disabled={asset._uploading}
                          title={asset.icon_url ? 'Replace icon' : 'Upload icon'}
                          style={{
                            position: 'relative',
                            width: 40, height: 40, borderRadius: '50%',
                            border: '2px dashed var(--color-border)',
                            backgroundColor: asset.icon_url ? 'transparent' : (asset.icon_color ?? '#6B7280'),
                            cursor: asset._uploading ? 'wait' : 'pointer',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            color: '#fff', fontWeight: 700, fontSize: 11,
                            overflow: 'hidden', padding: 0,
                            transition: 'border-color 150ms ease',
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--color-primary)')}
                          onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--color-border)')}
                        >
                          {asset._uploading ? (
                            <Loader2 size={16} className="animate-spin" />
                          ) : asset.icon_url ? (
                            <Image
                              src={asset.icon_url}
                              alt={asset.symbol}
                              width={40} height={40}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                              unoptimized
                            />
                          ) : (
                            <Upload size={14} style={{ opacity: 0.9 }} />
                          )}
                        </button>
                        {asset.icon_url && !asset._uploading && (
                          <button
                            type="button"
                            onClick={() => removeIcon(asset.symbol)}
                            title="Remove icon"
                            style={{
                              background: 'none', border: 'none', cursor: 'pointer',
                              color: 'var(--color-text-tertiary)',
                              padding: 2, display: 'flex',
                            }}
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    </td>

                    {/* Symbol column */}
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{ fontWeight: 700, fontFamily: 'var(--font-mono)', fontSize: 'var(--text-sm)', color: 'var(--color-text-primary)' }}>
                        {asset.symbol}
                      </span>
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <input
                        value={asset.name}
                        onChange={(e) => updateField(asset.symbol, 'name', e.target.value)}
                        style={inputStyle(160)}
                      />
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <input
                        type="number" min={0} max={18}
                        value={asset.decimals}
                        onChange={(e) => updateField(asset.symbol, 'decimals', parseInt(e.target.value || '0', 10))}
                        style={inputStyle(70)}
                      />
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <input
                        type="number" min={0}
                        value={asset.sort_order}
                        onChange={(e) => updateField(asset.symbol, 'sort_order', parseInt(e.target.value || '0', 10))}
                        style={inputStyle(70)}
                      />
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <input
                        type="color"
                        value={asset.icon_color ?? '#14B8A6'}
                        onChange={(e) => updateField(asset.symbol, 'icon_color', e.target.value)}
                        style={{ width: 40, height: 32, border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', background: 'none' }}
                      />
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <input
                        value={asset.coingecko_id ?? ''}
                        onChange={(e) => updateField(asset.symbol, 'coingecko_id', e.target.value || null)}
                        placeholder="e.g. bitcoin"
                        style={inputStyle(130)}
                      />
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <input
                        value={asset.group_symbol ?? ''}
                        onChange={(e) => updateField(asset.symbol, 'group_symbol', (e.target.value || null) as string | null)}
                        placeholder="e.g. USDT"
                        style={{ ...inputStyle(90), fontFamily: 'var(--font-mono)' }}
                        title="Parent symbol — this asset will appear under the parent as a network option for users"
                      />
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <button
                        onClick={() => updateField(asset.symbol, 'is_active', !asset.is_active)}
                        style={{
                          background: 'none', border: 'none', cursor: 'pointer', padding: 0,
                        }}
                        aria-label="Toggle active"
                      >
                        <Badge variant={asset.is_active ? 'success' : 'neutral'}>
                          {asset.is_active ? 'Active' : 'Disabled'}
                        </Badge>
                      </button>
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <Button
                          size="sm"
                          variant={asset._dirty ? 'primary' : 'secondary'}
                          disabled={!asset._dirty || asset._saving}
                          loading={asset._saving}
                          onClick={() => saveRow(asset.symbol)}
                          style={{ minWidth: 0, padding: '0 10px' }}
                        >
                          <Save size={12} />
                          Save
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setPendingDelete(asset)}
                          style={{ minWidth: 0, padding: '0 8px', color: 'var(--color-error)' }}
                          aria-label="Delete"
                        >
                          <Trash2 size={13} />
                        </Button>
                      </div>
                      {asset._error && (
                        <p style={{ color: 'var(--color-error)', fontSize: 11, marginTop: 4, display: 'flex', alignItems: 'center', gap: 3 }}>
                          <AlertCircle size={10} /> {asset._error}
                        </p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add asset modal */}
      <Modal open={addOpen} onClose={() => !adding && setAddOpen(false)} title="Add new asset">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Input
              label="Symbol"
              placeholder="SOL"
              value={newAsset.symbol}
              onChange={(e) => setNewAsset({ ...newAsset, symbol: e.target.value.toUpperCase() })}
              style={{ fontFamily: 'var(--font-mono)' }}
            />
            <Input
              label="Decimals"
              type="number"
              value={String(newAsset.decimals)}
              onChange={(e) => setNewAsset({ ...newAsset, decimals: parseInt(e.target.value || '8', 10) })}
            />
          </div>
          <Input
            label="Name"
            placeholder="Solana"
            value={newAsset.name}
            onChange={(e) => setNewAsset({ ...newAsset, name: e.target.value })}
          />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 80px 1fr', gap: 12, alignItems: 'end' }}>
            <Input
              label="CoinGecko ID"
              placeholder="solana"
              value={newAsset.coingecko_id ?? ''}
              onChange={(e) => setNewAsset({ ...newAsset, coingecko_id: e.target.value || null })}
            />
            <div>
              <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-text-secondary)', marginBottom: 6 }}>
                Colour
              </label>
              <input
                type="color"
                value={newAsset.icon_color ?? '#14B8A6'}
                onChange={(e) => setNewAsset({ ...newAsset, icon_color: e.target.value })}
                style={{ width: '100%', height: 40, border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', cursor: 'pointer', background: 'none' }}
              />
            </div>
            <Input
              label="Sort order"
              type="number"
              value={String(newAsset.sort_order)}
              onChange={(e) => setNewAsset({ ...newAsset, sort_order: parseInt(e.target.value || '100', 10) })}
            />
          </div>
          <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)', margin: 0 }}>
            After adding, go to <strong>Deposit addresses</strong> to set the wallet address, network, and fee for this asset.
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <Button variant="secondary" size="sm" onClick={() => setAddOpen(false)} disabled={adding}>
              Cancel
            </Button>
            <Button size="sm" loading={adding} onClick={addNew}>
              <CheckCircle2 size={13} />
              Add asset
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete confirm modal */}
      <Modal
        open={!!pendingDelete}
        onClose={() => setPendingDelete(null)}
        title={`Remove ${pendingDelete?.symbol ?? 'asset'}?`}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)', margin: 0 }}>
            This removes <strong>{pendingDelete?.symbol}</strong> from the asset list and deletes its deposit-address record. User wallets for this asset are <strong>not</strong> deleted — they simply won&apos;t appear in the receive/swap UI anymore.
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <Button variant="secondary" size="sm" onClick={() => setPendingDelete(null)}>Cancel</Button>
            <Button variant="destructive" size="sm" onClick={confirmDelete}>
              <Trash2 size={13} />
              Remove asset
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

function inputStyle(width: number): React.CSSProperties {
  return {
    width,
    height: 34,
    padding: '0 10px',
    backgroundColor: 'var(--color-surface-elevated)',
    border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-sm)',
    fontSize: 'var(--text-sm)',
    color: 'var(--color-text-primary)',
    outline: 'none',
  }
}
