import type React from "react"
import type { Metadata } from "next"
import { GeistSans } from "geist/font/sans"
import { GeistMono } from "geist/font/mono"
import { Toaster } from "sonner"
import "./globals.css"

export const metadata: Metadata = {
  title: "Emergency Medical System - EMS Dashboard",
  description:
    "Secure emergency medical service platform for ambulance teams and medical professionals to manage SOS calls and patient coordination",
  generator: "v0.app",
  keywords: ["emergency", "medical", "ambulance", "doctor", "SOS", "healthcare"],
  authors: [{ name: "Emergency Medical Services" }],
  viewport: "width=device-width, initial-scale=1",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <head>
        <style>{`
html {
  font-family: ${GeistSans.style.fontFamily};
  --font-sans: ${GeistSans.variable};
  --font-mono: ${GeistMono.variable};
}
        `}</style>
      </head>
      <body>{children}
        <Toaster position="top-right" richColors />
      </body>
    </html>
  )
}
