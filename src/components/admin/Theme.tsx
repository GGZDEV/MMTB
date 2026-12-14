import { Instrument_Serif, Manrope } from 'next/font/google'
import type { ReactNode } from 'react'

import { MenuOuvert } from './MenuOuvert'

const serif = Instrument_Serif({ subsets: ['latin'], weight: '400', variable: '--mmtb-serif' })
const sans = Manrope({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--mmtb-sans' })

/** Polices du site (Manrope + Instrument Serif) pour tout le back-office. Les couleurs sont dans custom.scss. */
export function Theme({ children }: { children?: ReactNode }) {
  return (
    <>
      <style>{`:root{--mmtb-sans:${sans.style.fontFamily};--mmtb-serif:${serif.style.fontFamily};--font-body:var(--mmtb-sans)}`}</style>
      <MenuOuvert />
      {children}
    </>
  )
}
