import type { Metadata, Viewport } from "next";
import { Noto_Sans_Myanmar, Plus_Jakarta_Sans } from "next/font/google";
import { AppProvider } from "@/context/AppContext";
import { UserStoreProvider } from "@/store/useUserStore";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { PwaManager } from "@/components/PwaManager";
import { AndroidNativeBridge } from "@/components/AndroidNativeBridge";
import { NicknameModal } from "@/components/NicknameModal";
import { GlobalDonateModal } from "@/components/DonateModal";
import { GlobalSuggestionModal } from "@/components/SuggestionModal";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const notoSansMyanmar = Noto_Sans_Myanmar({
  subsets: ["myanmar"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-myanmar",
  display: "swap",
});

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#006D77" },
    { media: "(prefers-color-scheme: dark)", color: "#1A2E35" },
  ],
};

export const metadata: Metadata = {
  title: "Lingo MM — English Learning Platform",
  description:
    "A modern, bilingual English learning platform crafted for Myanmar learners across six core skill tracks.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icons/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/icons/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: ["/favicon.ico"],
    apple: [
      {
        url: "/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Lingo MM",
  },
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('mingalar-english-theme');
    var theme = (saved === 'light' || saved === 'dark')
      ? saved
      : (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} ${notoSansMyanmar.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="font-sans antialiased mesh-canvas min-h-screen flex flex-col relative">
        {/* Ambient drifting mesh orbs */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        >
          <div
            className="mesh-orb absolute -left-32 top-16 h-96 w-96 rounded-full blur-3xl opacity-60"
            style={{ background: "var(--mesh-1)" }}
          />
          <div
            className="mesh-orb-delayed absolute right-[-10%] top-32 h-[28rem] w-[28rem] rounded-full blur-3xl opacity-55"
            style={{ background: "var(--mesh-2)" }}
          />
          <div
            className="mesh-orb absolute bottom-[-10%] left-[35%] h-[26rem] w-[26rem] rounded-full blur-3xl opacity-50"
            style={{ background: "var(--mesh-3)" }}
          />
        </div>

        <AppProvider>
          <UserStoreProvider>
            <AndroidNativeBridge />
            <PwaManager />
            <NicknameModal />
            <GlobalDonateModal />
            <GlobalSuggestionModal />
            <Navbar />
            <main className="flex flex-1 flex-col">{children}</main>
            <Footer />
          </UserStoreProvider>
        </AppProvider>
      </body>
    </html>
  );
}
