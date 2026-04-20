'use client'

import { useState, useEffect, useCallback } from 'react'
import { Save, CheckCircle2, AlertCircle, QrCode, Coins, Plus, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Skeleton } from '@/components/ui/Skeleton'
import { Modal } from '@/components/ui/Modal'
import { CoinIcon } from '@/components/features/trade/AssetPicker'
import type { PlatformAsset, PlatformDepositAddress } from '@/types'

// Client-side draft of a network row — what the admin is editing
interface NetworkDraft {
  asset: string
  network: string               // the PK (asset, network)
  originalNetwork: string       // so we can update the PK on rename
  address: string
  memo: string
  networkFee: string
  minWithdrawal: string
  feeAsset: string              // Native gas token for this network
  isActive: boolean
  isNew: boolean                // true if this row hasn't been saved yet
  saving: boolean
  saved: boolean
  error: string | null
  updatedAt: string | null
}

interface AssetBlock {
  asset: PlatformAsset
  networks: NetworkDraft[]
}

export default function AdminDepositAddressesPage() {
  const [blocks, setBlocks]   = useState<AssetBlock[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast]     = useState<{ msg: string; type: 'success' | 'error' } | null>(null)
  const [addNetworkFor, setAddNetworkFor] = useState<string | null>(null)
  const [newNetworkName, setNewNetworkName] = useState('')

  const load = useCallback(async () => {
    const supabase = createClient()
    const [{ data: assets }, { data: addresses }] = await Promise.all([
      supabase.from('platform_assets').select('*')
        .neq('symbol', 'NGN').eq('is_active', true)
        .order('sort_order', { ascending: true }),
      supabase.from('platform_deposit_addresses').select('*'),
    ])

    if (!assets) { setLoading(false); return }

    // Assets that are referenced as a group parent by another asset.
    // These don't own their own addresses — their children do — so hide them.
    const groupParents = new Set<string>()
    for (const a of assets as PlatformAsset[]) {
      if (a.group_symbol) groupParents.add(a.group_symbol)
    }
    const configurableAssets = (assets as PlatformAsset[]).filter(
      (a) => !groupParents.has(a.symbol)
    )

    const byAsset: Record<string, PlatformDepositAddress[]> = {}
    for (const row of addresses ?? []) {
      if (!byAsset[row.asset]) byAsset[row.asset] = []
      byAsset[row.asset].push(row as PlatformDepositAddress)
    }

    const newBlocks: AssetBlock[] = configurableAssets.map((a: PlatformAsset) => ({
      asset: a,
      networks: (byAsset[a.symbol] ?? []).map((row) => ({
        asset: a.symbol,
        network: row.network ?? '',
        originalNetwork: row.network ?? '',
        address: row.address ?? '',
        memo: row.memo ?? '',
        networkFee: row.network_fee?.toString() ?? '0',
        minWithdrawal: row.min_withdrawal?.toString() ?? '0',
        feeAsset: row.fee_asset ?? a.symbol,
        isActive: row.is_active,
        isNew: false,
        saving: false, saved: false, error: null,
        updatedAt: row.updated_at ?? null,
      })),
    }))

    setBlocks(newBlocks)
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  function showToast(msg: string, type: 'success' | 'error') {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3500)
  }

  function updateDraft(asset: string, network: string, patch: Partial<NetworkDraft>) {
    setBlocks((prev) => prev.map((b) => {
      if (b.asset.symbol !== asset) return b
      return {
        ...b,
        networks: b.networks.map((n) =>
          n.originalNetwork === network
            ? { ...n, ...patch, saved: false, error: null }
            : n
        ),
      }
    }))
  }

  async function saveNetwork(asset: string, network: string) {
    const block = blocks.find((b) => b.asset.symbol === asset)
    const draft = block?.networks.find((n) => n.originalNetwork === network)
    if (!draft) return

    if (!draft.network.trim()) { updateDraft(asset, network, { error: 'Network name is required' }); return }
    if (!draft.address.trim()) { updateDraft(asset, network, { error: 'Address is required' }); return }
    const feeNum = parseFloat(draft.networkFee || '0')
    const minNum = parseFloat(draft.minWithdrawal || '0')
    if (isNaN(feeNum) || feeNum < 0) { updateDraft(asset, network, { error: 'Fee must be ≥ 0' }); return }
    if (isNaN(minNum) || minNum < 0) { updateDraft(asset, network, { error: 'Min must be ≥ 0' }); return }

    updateDraft(asset, network, { saving: true })

    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()

      const renamed = !draft.isNew && draft.network.trim() !== draft.originalNetwork
      const payload = {
        asset,
        network: draft.network.trim(),
        address: draft.address.trim(),
        memo:    draft.memo.trim() || null,
        network_fee:    feeNum,
        min_withdrawal: minNum,
        fee_asset:      draft.feeAsset.trim() || asset,
        is_active:      draft.isActive,
        updated_by: user?.id,
        updated_at: new Date().toISOString(),
      }

      if (renamed) {
        // Key changed: delete old row, insert new one
        const { error: delErr } = await supabase
          .from('platform_deposit_addresses')
          .delete()
          .eq('asset', asset).eq('network', draft.originalNetwork)
        if (delErr) throw delErr
        const { error: insErr } = await supabase
          .from('platform_deposit_addresses')
          .insert(payload)
        if (insErr) throw insErr
      } else {
        const { error } = await supabase
          .from('platform_deposit_addresses')
          .upsert(payload, { onConflict: 'asset,network' })
        if (error) throw error
      }

      await supabase.from('admin_logs').insert({
        admin_id: user!.id,
        action: 'deposit_address_update',
        details: {
          asset, network: draft.network.trim(),
          address: draft.address.trim(),
          network_fee: feeNum, min_withdrawal: minNum, is_active: draft.isActive,
        },
      })

      // Reload to get canonical state
      await load()
      showToast(`${asset} (${draft.network.trim()}) saved.`, 'success')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Save failed'
      updateDraft(asset, network, { saving: false, error: message })
    }
  }

  async function removeNetwork(asset: string, network: string, isNew: boolean) {
    if (isNew) {
      // Just drop the unsaved draft
      setBlocks((prev) => prev.map((b) =>
        b.asset.symbol === asset
          ? { ...b, networks: b.networks.filter((n) => n.originalNetwork !== network) }
          : b
      ))
      return
    }

    if (!confirm(`Remove ${network} network from ${asset}? This cannot be undone.`)) return

    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      const { error } = await supabase
        .from('platform_deposit_addresses')
        .delete()
        .eq('asset', asset).eq('network', network)
      if (error) throw error

      await supabase.from('admin_logs').insert({
        admin_id: user!.id,
        action: 'deposit_address_delete',
        details: { asset, network },
      })

      await load()
      showToast(`${asset} (${network}) removed.`, 'success')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Delete failed'
      showToast(message, 'error')
    }
  }

  function confirmAddNetwork() {
    const assetSymbol = addNetworkFor
    const networkName = newNetworkName.trim()
    if (!assetSymbol || !networkName) return

    // Check for duplicate
    const block = blocks.find((b) => b.asset.symbol === assetSymbol)
    if (block?.networks.some((n) => n.network.toLowerCase() === networkName.toLowerCase())) {
      showToast(`${assetSymbol} already has a ${networkName} network.`, 'error')
      return
    }

    // Insert an unsaved draft row
    setBlocks((prev) => prev.map((b) =>
      b.asset.symbol === assetSymbol
        ? {
            ...b,
            networks: [...b.networks, {
              asset: assetSymbol,
              network: networkName,
              originalNetwork: networkName,
              address: '', memo: '',
              networkFee: '0', minWithdrawal: '0',
              feeAsset: guessFeeAsset(networkName, assetSymbol),
              isActive: true, isNew: true,
              saving: false, saved: false, error: null, updatedAt: null,
            }],
          }
        : b
    ))
    setAddNetworkFor(null)
    setNewNetworkName('')
  }

  function isDirty(n: NetworkDraft): boolean {
    // New rows are always "dirty" until saved
    return n.isNew || true  // any edit resets saved=false; show save button only when actually changed isn't necessary here
  }

  return (
    <div>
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

      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 800, color: 'var(--color-text-primary)', margin: '0 0 6px' }}>
          Deposit addresses
        </h1>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)', margin: 0 }}>
          Configure one or more networks per asset. For example, USDT can have ERC-20, TRC-20, and BEP-20 rows.
          Manage the asset list on{' '}
          <Link href="/admin/assets" style={{ color: 'var(--color-primary)' }}>Assets</Link>.
        </p>
      </div>

      <div style={{
        display: 'flex', alignItems: 'flex-start', gap: 10,
        padding: '12px 16px', marginBottom: 20,
        backgroundColor: 'rgba(245,158,11,0.1)',
        border: '1px solid rgba(245,158,11,0.3)',
        borderRadius: 'var(--radius-md)',
      }}>
        <AlertCircle size={16} style={{ color: '#D97706', flexShrink: 0, marginTop: 2 }} />
        <p style={{ fontSize: 'var(--text-sm)', color: '#92400E', margin: 0, lineHeight: 1.5 }}>
          Every user on the platform will see the addresses you set here. Double-check before saving.
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 820 }}>
        {loading ? (
          [1,2,3,4,5].map((i) => <Skeleton key={i} style={{ height: 280, borderRadius: 'var(--radius-lg)' }} />)
        ) : blocks.length === 0 ? (
          <div style={{
            padding: '48px 24px', textAlign: 'center',
            backgroundColor: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-lg)',
          }}>
            <Coins size={32} style={{ color: 'var(--color-text-tertiary)', marginBottom: 12 }} />
            <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)', margin: 0 }}>
              No assets configured. Add assets on the{' '}
              <Link href="/admin/assets" style={{ color: 'var(--color-primary)' }}>Assets</Link> page first.
            </p>
          </div>
        ) : blocks.map((block) => (
          <div key={block.asset.symbol} style={{
            backgroundColor: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-lg)',
            padding: '20px 24px',
          }}>
            {/* Asset header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
              <CoinIcon asset={block.asset.symbol} size={40} />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 'var(--text-base)', color: 'var(--color-text-primary)' }}>
                  {block.asset.name} <span style={{ color: 'var(--color-text-tertiary)', fontWeight: 500 }}>· {block.asset.symbol}</span>
                </div>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)', marginTop: 2 }}>
                  {block.networks.length} network{block.networks.length === 1 ? '' : 's'} configured
                </div>
              </div>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => { setAddNetworkFor(block.asset.symbol); setNewNetworkName('') }}
              >
                <Plus size={13} />
                Add network
              </Button>
            </div>

            {/* Network rows */}
            {block.networks.length === 0 ? (
              <div style={{
                padding: '20px 16px', textAlign: 'center',
                border: '1px dashed var(--color-border)',
                borderRadius: 'var(--radius-md)',
                color: 'var(--color-text-tertiary)',
                fontSize: 'var(--text-sm)',
              }}>
                No networks yet. Click &ldquo;Add network&rdquo; above.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {block.networks.map((n) => (
                  <div key={n.originalNetwork} style={{
                    padding: '14px 16px',
                    backgroundColor: n.isNew ? 'rgba(20,184,166,0.05)' : 'var(--color-surface-elevated)',
                    border: `1px solid ${n.error ? 'var(--color-error)' : n.isNew ? 'var(--color-primary)' : 'var(--color-border)'}`,
                    borderRadius: 'var(--radius-md)',
                    opacity: n.isActive ? 1 : 0.6,
                  }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 12, alignItems: 'center' }}>
                        <Input
                          label="Network"
                          placeholder="ERC-20, TRC-20, BEP-20, Bitcoin, …"
                          value={n.network}
                          onChange={(e) => updateDraft(block.asset.symbol, n.originalNetwork, { network: e.target.value })}
                        />
                        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', whiteSpace: 'nowrap', marginTop: 22 }}>
                          <input
                            type="checkbox"
                            checked={n.isActive}
                            onChange={(e) => updateDraft(block.asset.symbol, n.originalNetwork, { isActive: e.target.checked })}
                            style={{ width: 16, height: 16, accentColor: 'var(--color-primary)' }}
                          />
                          <span style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-text-secondary)' }}>
                            {n.isActive ? 'Active' : 'Disabled'}
                          </span>
                        </label>
                      </div>

                      <Input
                        label="Address"
                        placeholder={block.asset.symbol === 'BTC' ? 'bc1q…' : block.asset.symbol === 'ETH' ? '0x…' : 'Enter address'}
                        value={n.address}
                        onChange={(e) => updateDraft(block.asset.symbol, n.originalNetwork, { address: e.target.value })}
                        style={{ fontFamily: 'var(--font-mono)', fontSize: 13 }}
                      />

                      <Input
                        label="Memo (optional)"
                        placeholder="—"
                        value={n.memo}
                        onChange={(e) => updateDraft(block.asset.symbol, n.originalNetwork, { memo: e.target.value })}
                      />
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                        <Input
                          label={`Network fee (${n.feeAsset || 'gas'})`}
                          type="number"
                          placeholder="0"
                          value={n.networkFee}
                          onChange={(e) => updateDraft(block.asset.symbol, n.originalNetwork, { networkFee: e.target.value })}
                          style={{ fontFamily: 'var(--font-mono)' }}
                        />
                        <Input
                          label="Fee asset"
                          placeholder="TRX, ETH, BNB…"
                          value={n.feeAsset}
                          onChange={(e) => updateDraft(block.asset.symbol, n.originalNetwork, { feeAsset: e.target.value.toUpperCase() })}
                          style={{ fontFamily: 'var(--font-mono)' }}
                        />
                        <Input
                          label={`Min (${block.asset.symbol})`}
                          type="number"
                          placeholder="0"
                          value={n.minWithdrawal}
                          onChange={(e) => updateDraft(block.asset.symbol, n.originalNetwork, { minWithdrawal: e.target.value })}
                          style={{ fontFamily: 'var(--font-mono)' }}
                        />
                      </div>
                    </div>

                    {n.error && (
                      <p style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 'var(--text-xs)', color: 'var(--color-error)', margin: '10px 0 0', fontWeight: 500 }}>
                        <AlertCircle size={12} /> {n.error}
                      </p>
                    )}

                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 14 }}>
                      <Button
                        size="sm"
                        variant="primary"
                        loading={n.saving}
                        disabled={n.saving}
                        onClick={() => saveNetwork(block.asset.symbol, n.originalNetwork)}
                      >
                        <Save size={13} />
                        {n.isNew ? 'Save new' : 'Save'}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => removeNetwork(block.asset.symbol, n.originalNetwork, n.isNew)}
                        style={{ color: 'var(--color-error)', minWidth: 0, padding: '0 12px' }}
                      >
                        <Trash2 size={13} />
                        {n.isNew ? 'Discard' : 'Remove'}
                      </Button>
                      {n.saved && (
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 'var(--text-xs)', color: 'var(--color-success)', fontWeight: 600 }}>
                          <CheckCircle2 size={13} /> Saved
                        </span>
                      )}
                      {n.updatedAt && !n.isNew && (
                        <span style={{ marginLeft: 'auto', fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)' }}>
                          Updated {new Date(n.updatedAt).toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Add network modal */}
      <Modal
        open={!!addNetworkFor}
        onClose={() => { setAddNetworkFor(null); setNewNetworkName('') }}
        title={`Add network to ${addNetworkFor ?? ''}`}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Input
            label="Network name"
            placeholder="ERC-20, TRC-20, BEP-20, Solana, Bitcoin, …"
            value={newNetworkName}
            onChange={(e) => setNewNetworkName(e.target.value)}
            autoFocus
          />
          <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)', margin: 0 }}>
            Once added, you can fill in the address, fee, and minimum withdrawal below.
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <Button variant="secondary" size="sm" onClick={() => { setAddNetworkFor(null); setNewNetworkName('') }}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={confirmAddNetwork}
              disabled={!newNetworkName.trim()}
            >
              <QrCode size={13} />
              Add network
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

/** Best-guess native gas token for a given network name. */
function guessFeeAsset(network: string, fallback: string): string {
  const n = network.toLowerCase().trim()
  if (n.startsWith('bitcoin'))                     return 'BTC'
  if (n.startsWith('erc-20') || n.startsWith('ethereum')) return 'ETH'
  if (n.startsWith('trc-20') || n.startsWith('tron'))     return 'TRX'
  if (n.startsWith('bep-20') || n.startsWith('binance'))  return 'BNB'
  if (n.startsWith('solana'))                      return 'SOL'
  if (n.startsWith('polygon'))                     return 'MATIC'
  if (n.startsWith('cardano'))                     return 'ADA'
  if (n.startsWith('avalanche'))                   return 'AVAX'
  if (n.startsWith('polkadot'))                    return 'DOT'
  if (n.startsWith('litecoin'))                    return 'LTC'
  if (n.startsWith('dogecoin'))                    return 'DOGE'
  if (n.startsWith('xrp') || n.startsWith('ripple')) return 'XRP'
  if (n.startsWith('stellar'))                     return 'XLM'
  if (n.startsWith('cosmos'))                      return 'ATOM'
  if (n.startsWith('near'))                        return 'NEAR'
  return fallback
}
