import type { Metadata, Viewport } from "next";
import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kahani Live: a story that talks back",
  description:
    "An audio drama you act in. Speak, and the characters answer in your language.",
};

export const viewport: Viewport = { themeColor: "#e8f1ec" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${fontVariables} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
