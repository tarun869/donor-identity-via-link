import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Nav } from "../components/Nav";
import { Footer } from "../components/Footer";
import "../styles/globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Donor Identity via Link",
  description:
    "Programmable donor identity for Stripe Link — three engines: rule creation, trigger, decision.",
  icons: {
    icon: [
      {
        url: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect width='32' height='32' rx='6' fill='%23635BFF'/><path d='M16 8c-3.3 0-6 2.7-6 6 0 2.4 1.5 4.5 3.6 5.4V22h4.8v-2.6C20.5 18.5 22 16.4 22 14c0-3.3-2.7-6-6-6zm0 10c-2.2 0-4-1.8-4-4s1.8-4 4-4 4 1.8 4 4-1.8 4-4 4z' fill='white'/></svg>",
        type: "image/svg+xml",
      },
    ],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen flex flex-col">
        <Nav />
        <main className="flex-1 pt-14">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
