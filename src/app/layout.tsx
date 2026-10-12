import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "ResumeMatch — Compare your resume to any job description",
  description:
    "Upload your resume, paste a job description, and get an explainable match analysis with missing keywords and actionable recommendations.",
};

// Applies saved theme before paint to avoid flash of wrong theme.
const themeScript = `
(function () {
  try {
    var t = localStorage.getItem("rm-theme");
    if (t === "dark" || (!t && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
      document.documentElement.classList.add("dark");
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`min-h-screen bg-[var(--bg)] text-[var(--text)] antialiased ${inter.variable}`}>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {children}
      </body>
    </html>
  );
}
