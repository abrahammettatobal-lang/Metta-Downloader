import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Metta Downloader — MP3 & MP4 de YouTube",
  description:
    "Descarga videos o audio de YouTube para uso legítimo. Sin cookies, sin pop-ups, con preview integrado.",
  applicationName: "Metta Downloader",
  authors: [{ name: "Metta Downloader" }],
  keywords: ["youtube", "mp3", "mp4", "descargar", "downloader"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
