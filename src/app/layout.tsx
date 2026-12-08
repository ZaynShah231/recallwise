import type { Metadata, Viewport } from "next";
import "./globals.css";
import { APP_NAME, APP_TAGLINE, appUrl } from "@/lib/config";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl()),
  title: { default: `${APP_NAME}: ${APP_TAGLINE}`, template: `%s · ${APP_NAME}` },
  description:
    "Check secondhand items against official U.S. recall data (CPSC, NHTSA car seats, FDA) before you list them, and get alerts if something you're selling is recalled later.",
  openGraph: { type: "website", siteName: APP_NAME },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#14532d" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
