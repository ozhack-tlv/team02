import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "קול הכיתה",
  description: "תקשורת בין מורים לתלמידים: בקשות, מד הבנה ומשוב",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="he" dir="rtl" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
