import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CakeTogether — Celebrate together, from anywhere",
  description: "Create a beautiful virtual cake, invite your people, and share the moment wherever they are.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
