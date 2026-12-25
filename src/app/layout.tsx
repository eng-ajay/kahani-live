import type { Metadata, Viewport } from "next";
import { brandDisplay, brandLabel, brandText } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "कहानी Live · Kahani Live", template: "%s · Kahani Live" },
  description:
    "Audio dramas in Hindi that you talk to. You speak, the characters answer in their own voices, and the story turns on what you say.",
};

export const viewport: Viewport = { themeColor: "#060403" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${brandDisplay.variable} ${brandText.variable} ${brandLabel.variable}`}>
      <body>{children}</body>
    </html>
  );
}
