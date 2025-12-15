import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import Navigation from "@/components/navigation";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Authentication & Access Control System",
  description: "Comprehensive security system with ML-based adaptive authentication, zero-trust architecture, and AI-assisted policy management",
  keywords: ["authentication", "access control", "zero-trust", "AI security", "machine learning", "cybersecurity"],
  authors: [{ name: "Security Team" }],
  icons: {
    icon: "https://z-cdn.chatglm.cn/z-ai/static/logo.svg",
  },
  openGraph: {
    title: "Authentication & Access Control System",
    description: "Advanced security system with ML, zero-trust, and AI policy management",
    url: "https://localhost:3000",
    siteName: "AuthControl",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Authentication & Access Control System",
    description: "Advanced security system with ML, zero-trust, and AI policy management",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <Navigation />
        {children}
        <Toaster />
      </body>
    </html>
  );
}
