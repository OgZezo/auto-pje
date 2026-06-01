import type { ProcessoSimplificado, Parte } from "@/types/processo";
import { formatNumero } from "@/lib/utils";

interface ProcessCardProps {
  proc: ProcessoSimplificado;
  isNew: boolean;
}

function formatDocumento(doc: string | undefined): string {
  if (!doc) return "";
  const d = doc.replace(/\D/g, "");
  if (d.length === 11)
    return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
  if (d.length === 14)
    return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
  return doc;
}

function ParteRow({ parte, label }: { parte: Parte; label: string }) {
  return (
    <div style={{ marginBottom: 6 }}>
      <span
        style={{
          display: "inline-block",
          fontSize: 9,
          fontWeight: 700,
          letterSpacing: 1,
          padding: "1px 6px",
          borderRadius: 4,
          marginRight: 6,
          background: label === "AUTOR" ? "#1d4ed820" : "#7c3aed20",
          color: label === "AUTOR" ? "#60a5fa" : "#a78bfa",
          border: `1px solid ${label === "AUTOR" ? "#1d4ed840" : "#7c3aed40"}`,
        }}
      >
        {label}
      </span>
      <span style={{ fontSize: 13, color: "#e2e8f0", fontWeight: 500 }}>{parte.nome}</span>
      {parte.documento && (
        <span style={{ fontSize: 11, color: "#64748b", marginLeft: 8 }}>
          {formatDocumento(parte.documento)}
        </span>
      )}
    </div>
  );
}

export function ProcessCard({ proc, isNew }: ProcessCardProps) {
  const ativos = proc.partes.filter((p) => p.tipo === "ATIVO");
  const passivos = proc.partes.filter((p) => p.tipo === "PASSIVO");
  const outros = proc.partes.filter((p) => p.tipo !== "ATIVO" && p.tipo !== "PASSIVO");

  return (
    <div
      style={{
        background: isNew
          ? "linear-gradient(135deg, #0f1f3d 0%, #0d1117 100%)"
          : "#0d1117",
        border: isNew ? "1px solid #3b82f680" : "1px solid #1e293b",
        borderRadius: 12,
        padding: "16px 20px",
        transition: "all 0.4s ease",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {isNew && (
        <div
          style={{
            position: "absolute",
            top: 10,
            right: 12,
            background: "#3b82f6",
            color: "#fff",
            fontSize: 10,
            padding: "2px 8px",
            borderRadius: 99,
            fontWeight: 700,
            letterSpacing: 1,
          }}
        >
          NOVO
        </div>
      )}

      {/* Número */}
      <div style={{ marginBottom: 12 }}>
        <span style={{ fontFamily: "monospace", fontSize: 13, color: "#94a3b8", letterSpacing: 0.5 }}>
          {formatNumero(proc.numero)}
        </span>
        <span
          style={{
            marginLeft: 10,
            fontSize: 10,
            color: "#3b82f6",
            background: "#1d4ed815",
            border: "1px solid #1d4ed830",
            borderRadius: 4,
            padding: "1px 6px",
            fontWeight: 600,
            letterSpacing: 0.5,
          }}
        >
          BUSCA E APREENSÃO
        </span>
      </div>

      {/* Partes */}
      <div>
        {ativos.map((p, i) => (
          <ParteRow key={i} parte={p} label="AUTOR" />
        ))}
        {passivos.map((p, i) => (
          <ParteRow key={i} parte={p} label="RÉU" />
        ))}
        {outros.map((p, i) => (
          <ParteRow key={i} parte={p} label={p.tipo || "PARTE"} />
        ))}
        {proc.partes.length === 0 && (
          <span style={{ fontSize: 12, color: "#475569" }}>Partes não informadas.</span>
        )}
      </div>

      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: 2,
          background: isNew ? "linear-gradient(90deg, #3b82f6, #06b6d4)" : "transparent",
        }}
      />
    </div>
  );
}
