import type { Metadata, Viewport } from "next"
import type { ReactNode } from "react"

export const metadata: Metadata = {
  title: "Family Canvas",
  description: "Our family's financial big picture.",
  robots: { index: false, follow: false },
  manifest: "/canvas.webmanifest",
  appleWebApp: { capable: true, title: "Family Canvas", statusBarStyle: "default" },
  icons: { icon: "/canvas-icon-192.png", apple: "/canvas-apple-touch.png" },
}

export const viewport: Viewport = {
  themeColor: "#0F3D3E",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
}

export default function CanvasLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh w-full bg-[#F6F4EF] text-[#1B2B2C]" style={{ fontFamily: "var(--font-inter), system-ui, sans-serif" }}>
      {children}
    </div>
  )
}
