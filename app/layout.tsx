import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "香港機場實況通 · SkyPort HK — 即時離港抵港航班",
  description:
    "香港國際機場（HKG）即時離港及抵港航班看板：航班狀態、登機閘口、行李認領轉盤、接機大堂，附 T1 及中場客運廊互動閘口地圖與步行時間。",
  applicationName: "SkyPort HK",
  keywords: ["香港機場", "航班", "離港", "抵港", "HKG", "Hong Kong Airport", "flight status"],
  metadataBase: new URL("https://skyport-hk.vercel.app"),
  openGraph: {
    title: "香港機場實況通 · SkyPort HK",
    description: "香港國際機場即時離港／抵港航班、閘口地圖與步行時間。",
    url: "https://skyport-hk.vercel.app",
    siteName: "SkyPort HK",
    locale: "zh_HK",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#0B1E36",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-HK">
      <body className="min-h-screen bg-paper font-sans text-ink">{children}</body>
    </html>
  );
}
