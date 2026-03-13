import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'DDR Generator',
  description: 'Generate Damage Detection Reports from PDFs',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}