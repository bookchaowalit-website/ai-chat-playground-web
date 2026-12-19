import type { Metadata } from "next";
import { Atkinson_Hyperlegible_Next, Chakra_Petch } from "next/font/google";
import "./globals.css";
import { SITE_URL, SOCIAL_CARD } from "@/lib/site";

// The font variables sit on <html>: the App shell tokens live on :root and read them from there.
// Atkinson Hyperlegible Next carries prompts and answers; Chakra Petch, a squared scoreboard face, sets titles and lane plates.
const bodySans = Atkinson_Hyperlegible_Next({ variable: "--font-mb-body", subsets: ["latin"] });
const plate = Chakra_Petch({ variable: "--font-mb-plate", subsets: ["latin"], weight: ["600", "700"] });

const title = "Model Bench | Compare AI responses";
const description = "Send one prompt to configured AI models and read their responses side by side.";

export const metadata: Metadata = {
  title,
  description,
  authors: [{ name: "Bookchaowalit", url: "https://bookchaowalit.com" }],
  creator: "Bookchaowalit",
  metadataBase: new URL(SITE_URL),
  alternates: { canonical: "/" },
  openGraph: { type: "website", url: "/", siteName: "Bookchaowalit", title, description, ...SOCIAL_CARD.openGraph },
  twitter: { creator: "@bookchaowalit", ...SOCIAL_CARD.twitter },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${bodySans.variable} ${plate.variable}`}>
      <body>{children}</body>
    </html>
  );
}
