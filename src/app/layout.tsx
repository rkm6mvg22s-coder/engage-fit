import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Noto_Sans_SC, Space_Grotesk } from "next/font/google";

import "@/app/globals.css";
import { SupabaseAuthProvider } from "@/components/providers/supabase-auth-provider";

const bodyFont = Noto_Sans_SC({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap"
});

const displayFont = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
  display: "swap"
});

export const metadata: Metadata = {
  title: "GainLog",
  description: "个人饮食记录与增重追踪 Web App MVP"
};

export default function RootLayout({
  children
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body
        className={`${bodyFont.variable} ${displayFont.variable} font-body text-foreground antialiased`}
      >
        <SupabaseAuthProvider>{children}</SupabaseAuthProvider>
      </body>
    </html>
  );
}
