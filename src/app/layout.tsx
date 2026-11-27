import type { Metadata, Viewport } from "next";
import "./globals.css";

// Wires up the existing /public/manifest.webmanifest (name, icons, standalone
// display) plus the iOS-specific tags Safari needs — without these, "Add to
// Home Screen" launches a bookmark in a normal browser tab instead of an
// installed, full-screen, standalone app.
export const metadata: Metadata = {
  title: "AU Decorating Ltd · Admin Portal & Trade OS",
  description:
    "Trade Operating System for AU Decorating Ltd (Portsmouth & Southsea) · Invoices, HMRC Receipts, AI Estimator, and Job Scheduling",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/logo.png",
    apple: "/icons/icon-192.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "AU Admin",
  },
};

export const viewport: Viewport = {
  themeColor: "#14110d",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="bg-[#09090b] text-[#f4f4f7] min-h-screen antialiased selection:bg-[#f1b844] selection:text-[#09090b]">
        {children}
      </body>
    </html>
  );
}
