import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "TJRJ Monitor",
  description: "Monitor de distribuição de processos do TJRJ via Datajud/CNJ",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono&display=swap"
          rel="stylesheet"
        />
        <style>{`
          @keyframes pulse { 0%,100%{opacity:1}50%{opacity:0.4} }
          @keyframes fadeIn { from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none} }
          *{box-sizing:border-box}
          body{margin:0;padding:0}
          ::-webkit-scrollbar{width:6px}
          ::-webkit-scrollbar-track{background:#0d1117}
          ::-webkit-scrollbar-thumb{background:#1e293b;border-radius:3px}
        `}</style>
      </head>
      <body>{children}</body>
    </html>
  );
}
