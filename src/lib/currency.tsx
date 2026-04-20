'use client'

import { createContext, useContext, useEffect, useState, useCallback } from 'react'

/** Fiat currencies the UI can display balances and prices in. */
export type DisplayCurrency = 'USD' | 'NGN'

export const CURRENCY_OPTIONS: { value: DisplayCurrency; label: string; symbol: string; flag: string }[] = [
  { value: 'USD', label: 'US Dollar',       symbol: '$', flag: '🇺🇸' },
  { value: 'NGN', label: 'Nigerian Naira',  symbol: '₦', flag: '🇳🇬' },
]

const STORAGE_KEY = 'koino:display-currency'
const DEFAULT: DisplayCurrency = 'USD'

interface CurrencyContextValue {
  currency: DisplayCurrency
  setCurrency: (c: DisplayCurrency) => void
  /** True once the provider has read localStorage — prevents SSR flash. */
  hydrated: boolean
}

const CurrencyContext = createContext<CurrencyContextValue>({
  currency: DEFAULT,
  setCurrency: () => {},
  hydrated: false,
})

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrencyState] = useState<DisplayCurrency>(DEFAULT)
  const [hydrated, setHydrated]      = useState(false)

  // Hydrate from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved === 'USD' || saved === 'NGN') setCurrencyState(saved)
    } catch {
      /* localStorage unavailable (SSR, private mode) — stick with default */
    }
    setHydrated(true)
  }, [])

  const setCurrency = useCallback((c: DisplayCurrency) => {
    setCurrencyState(c)
    try { localStorage.setItem(STORAGE_KEY, c) } catch {}
  }, [])

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, hydrated }}>
      {children}
    </CurrencyContext.Provider>
  )
}

/** Read the user's preferred display currency. */
export function useCurrency(): CurrencyContextValue {
  return useContext(CurrencyContext)
}
