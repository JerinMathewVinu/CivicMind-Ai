import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";

// All pages require auth / Supabase at runtime — disable static prerendering
export const dynamic = "force-dynamic";

export const metadata = {
  title: "CivicMind — Civic Issue Reporting",
  description: "AI-powered crowdsourced civic issue reporting and resolution. Report potholes, garbage, flooding, and more.",
};


export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
