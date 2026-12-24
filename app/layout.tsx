import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Sniper Fishtables & Slots", description: "Your games, accounts, and rewards in one place." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
