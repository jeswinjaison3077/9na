import "./globals.css";
import { ClickSpark } from "@/components/fx";

export const dynamic = "force-dynamic";
export const metadata = {
  title: { default: "9NA — Good things, plainly priced", template: "%s · 9NA" },
  description: "Discover, compare and buy across electronics, fashion, home and books.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" data-scroll-behavior="smooth">
      <body>{children}<ClickSpark /></body>
    </html>
  );
}
