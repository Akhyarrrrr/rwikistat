import "./globals.css";
import type { Metadata } from "next";
import ClientWrapper from "./ClientWrapper";


export const metadata: Metadata = {
  title: "RWikiStat | Belajar statistika dengan R",
  description: "Belajar statistika dan pemrograman R bersama RWikiStat",
  verification: {
    google: "11Xtq9cHvNyWjdeZUEQJriO-737INPZVdPCkjC8LTpc",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body className="antialiased bg-white text-gray-900 tracking-tight">
        <ClientWrapper>
          <div className="flex flex-col min-h-screen overflow-hidden supports-[overflow:clip]:overflow-clip font-poppins">
            {children}
          </div>
        </ClientWrapper>
      </body>
    </html>
  );
}
