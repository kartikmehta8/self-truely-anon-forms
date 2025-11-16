import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Self Forms Builder",
  description:
    "Create Self-verified forms with a SQLite-backed Express API and a full form builder UI.",
  icons: {
    icon: "/self-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background text-foreground antialiased font-sans">
        {children}
      </body>
    </html>
  );
}
