import "./globals.css";

export const dynamic = "force-dynamic";
export const metadata = {
  title: { default: "9NA — Good things, plainly priced", template: "%s · 9NA" },
  description: "Discover, compare and buy across electronics, fashion, home and books.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500..800&family=Instrument+Sans:wght@400..700&display=swap" /></head>
      <body>{children}</body>
    </html>
  );
}
