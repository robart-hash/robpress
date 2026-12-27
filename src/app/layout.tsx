import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import "./studio-theme.css";
import "./workout.css";

export const metadata: Metadata = {
  title: "RobPress — Your everyday wellness",
  description: "A simple home for your fitness, nutrition and daily wellness habits.",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
