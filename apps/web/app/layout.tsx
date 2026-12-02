import type { Metadata } from "next";
import { Shippori_Mincho_B1, Zen_Kaku_Gothic_New, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { CalmModeProvider } from "@/components/ui/CalmModeProvider";
import { SoundProvider } from "@/components/ui/SoundProvider";
import { Header } from "@/components/ui/Header";

const shippori = Shippori_Mincho_B1({
  variable: "--font-shippori",
  subsets: ["latin"],
  weight: ["400", "700", "800"],
  display: "swap",
});

const zenKaku = Zen_Kaku_Gothic_New({
  variable: "--font-zen-kaku",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Tsukumogami — Your neglected code comes back to haunt you",
  description:
    "Tsukumogami finds the TODOs, FIXMEs, hacks, and outdated dependencies rotting in your repository and shows them as yokai that grow stronger the longer you ignore them.",
};

/** Shared inline SVG filter for sumi ink look (apply via CSS filter: url(#sumi)) */
function SumiFilter() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="0"
      height="0"
      aria-hidden="true"
      style={{ position: "absolute" }}
    >
      <defs>
        <filter id="sumi" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence
            type="turbulence"
            baseFrequency="0.04"
            numOctaves="2"
            result="noise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="2"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  );
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${shippori.variable} ${zenKaku.variable} ${jetbrains.variable} h-full`}
    >
      <body className="min-h-full flex flex-col">
        <SumiFilter />
        <CalmModeProvider>
          <SoundProvider>
            <Header />
            <main className="flex-1 flex flex-col">{children}</main>
          </SoundProvider>
        </CalmModeProvider>
      </body>
    </html>
  );
}
