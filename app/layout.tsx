import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Family Accountability",
  description: "Track chores, approvals, allowance, and privileges"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <main className="mx-auto min-h-screen w-full max-w-md p-4">{children}</main>
      </body>
    </html>
  );
}
