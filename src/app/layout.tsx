import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { Providers } from './providers'

// design-system/estep/MASTER.md — "Minimal Swiss" pairing: Inter for heading + body
const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })

export const metadata: Metadata = {
  title: 'eSTEP — Employee\'s Structured Tracking and Evaluation Platform',
  description: 'Envirocare Labs 30/60/90 Day Employee Performance Evaluation Platform',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}