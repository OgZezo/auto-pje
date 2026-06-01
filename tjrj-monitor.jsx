import { useState, useEffect, useCallback, useRef } from "react";

const API_KEY = "cDZHYzlZa0JadVREZDJCendQbXY6SkJlTzNjLV9TRENyQk1RdnFKZGRQdw==";
const ENDPOINT = "https://api-publica.datajud.cnj.jus.br/api_publica_tjrj/_search";
const POLL_INTERVAL = 5 * 60 * 1000; // 5 minutes

const CLASSE_MAP = {
  1116: "Ação de Alimentos", 1117: "Guarda e/ou Visitação", 1543: "Execução Fiscal",
  7: "Ação Civil Pública", 392: "Processo Eletrônico", 40: "Embargos à Execução", 81: "Busca e Apreensão",
};

function classLabel(code) {
  return CLASSE_MAP[code] ?? `Classe ${code ?? "—"}`;
}

function formatNumero(num) {
  if (!num) return "—";
  const s = num.replace(/\D/g, "");
  if (s.length === 20)
    return `${s.slice(0, 7)}-${s.slice(7, 9)}.${s.slice(9, 13)}.${s.slice(13, 14)}.${s.slice(14, 16)}.${s.slice(16)}`;
  return num;
}

function timeAgo(isoDate) {
  if (!isoDate) return "";
  const diff = Date.now() - new Date(isoDate).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "agora";
  if (m < 60) return `há ${m}min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `há ${h}h`;
  return `há ${Math.floor(h / 24)}d`;
}

function StatusDot({ active }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
      <span style={{
        width: 8, height: 8, borderRadius: "50%",
        background: active ? "#22c55e" : "#ef4444",
        boxShadow: active ? "0 0 0 3px #22c55e33" : "none",
        animation: active ? "pulse 2s infinite" : "none",
        display: "inline-block",
      }} />
      <span style={{ fontSize: 12, color: active ? "#22c55e" : "#ef4444", fontWeight: 600, letterSpacing: 1 }}>
        {active ? "AO VIVO" : "PAUSADO"}
      </span>
    </span>
  );
}

function CountdownBar({ nextAt }) {
  const [pct, setPct] = useState(100);
  const [label, setLabel] = useState("");
  useEffect(() => {
    const tick = () => {
      const rem = nextAt - Date.now();
      if (rem <= 0) { setPct(0); setLabel("atualizando…"); return; }
      setPct((rem / POLL_INTERVAL) * 100);
      const s = Math.floor(rem / 1000);
      setLabel(`próxima atualização em ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [nextAt]);

  return (
    <div>
      <div style={{ fontSize: 11, color: "#94a3b8", marginBottom: 4, textAlign: "right" }}>{label}</div>
      <div style={{ height: 3, background: "#1e293b", borderRadius: 2, overflow: "hidden" }}>
        <div style={{
          height: "100%", width: `${pct}%`,
          background: "linear-gradient(90deg, #3b82f6, #06b6d4)",
          transition: "width 1s linear",
          borderRadius: 2,
        }} />
      </div>
    </div>
  );
}

function ProcessCard({ proc, isNew }) {
  const hit = proc._source;
  const numero = hit.numeroProcesso;
  const classe = hit.classeProcessual?.codigo;
  const assuntos = hit.assuntos?.map(a => a.nome).filter(Boolean).join(", ") || "—";
  const orgao = hit.orgaoJulgador?.nome || "—";
  const dataAjuiz = hit.dataAjuizamento;
  const uf = hit.tribunal || "TJRJ";

  return (
    <div style={{
      background: isNew ? "linear-gradient(135deg, #0f1f3d 0%, #0d1117 100%)" : "#0d1117",
      border: isNew ? "1px solid #3b82f680" : "1px solid #1e293b",
      borderRadius: 12,
      padding: "16px 20px",
      transition: "all 0.4s ease",
      position: "relative",
      overflow: "hidden",
    }}>
      {isNew && (
        <div style={{
          position: "absolute", top: 10, right: 12,
          background: "#3b82f6", color: "#fff", fontSize: 10,
          padding: "2px 8px", borderRadius: 99, fontWeight: 700, letterSpacing: 1,
        }}>NOVO</div>
      )}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
        <span style={{ fontFamily: "monospace", fontSize: 13, color: "#94a3b8", letterSpacing: 0.5 }}>
          {formatNumero(numero)}
        </span>
        <span style={{ fontSize: 11, color: "#64748b" }}>{timeAgo(dataAjuiz)}</span>
      </div>
      <div style={{ fontSize: 14, color: "#e2e8f0", fontWeight: 600, marginBottom: 6 }}>
        {classLabel(classe)}
      </div>
      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 4 }}>
        <span style={{ color: "#94a3b8" }}>Assunto:</span> {assuntos.length > 80 ? assuntos.slice(0, 80) + "…" : assuntos}
      </div>
      <div style={{ fontSize: 12, color: "#64748b" }}>
        <span style={{ color: "#94a3b8" }}>Órgão:</span> {orgao.length > 60 ? orgao.slice(0, 60) + "…" : orgao}
      </div>
      <div style={{
        position: "absolute", bottom: 0, left: 0, right: 0, height: 2,
        background: isNew ? "linear-gradient(90deg, #3b82f6, #06b6d4)" : "transparent",
      }} />
    </div>
  );
}

export default function TJRJMonitor() {
  const [processes, setProcesses] = useState([]);
  const [newIds, setNewIds] = useState(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [nextAt, setNextAt] = useState(Date.now() + POLL_INTERVAL);
  const [active, setActive] = useState(true);
  const [totalFetched, setTotalFetched] = useState(0);
  const prevIds = useRef(new Set());
  const timerRef = useRef(null);

  const fetchProcesses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const body = {
        size: 20,
        sort: [{ dataAjuizamento: { order: "desc" } }],
        query: { match_all: {} },
      };
      const resp = await fetch(ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `APIKey ${API_KEY}`,
        },
        body: JSON.stringify(body),
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}: ${resp.statusText}`);
      const data = await resp.json();
      const hits = data?.hits?.hits ?? [];

      const incoming = new Set(hits.map(h => h._id));
      const fresh = new Set([...incoming].filter(id => !prevIds.current.has(id)));
      prevIds.current = incoming;

      setProcesses(hits);
      setNewIds(fresh);
      setTotalFetched(prev => prev + fresh.size);
      setLastUpdate(new Date());
      setTimeout(() => setNewIds(new Set()), 8000);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
      setNextAt(Date.now() + POLL_INTERVAL);
    }
  }, []);

  useEffect(() => {
    fetchProcesses();
  }, []);

  useEffect(() => {
    if (!active) { clearInterval(timerRef.current); return; }
    timerRef.current = setInterval(fetchProcesses, POLL_INTERVAL);
    return () => clearInterval(timerRef.current);
  }, [active, fetchProcesses]);

  const toggle = () => setActive(v => !v);

  return (
    <div style={{
      minHeight: "100vh", background: "#080d14",
      fontFamily: "'IBM Plex Sans', 'Segoe UI', sans-serif",
      color: "#e2e8f0",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono&display=swap');
        @keyframes pulse { 0%,100%{opacity:1}50%{opacity:0.4} }
        @keyframes fadeIn { from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none} }
        ::-webkit-scrollbar{width:6px} ::-webkit-scrollbar-track{background:#0d1117} ::-webkit-scrollbar-thumb{background:#1e293b;border-radius:3px}
      `}</style>

      {/* Header */}
      <div style={{
        borderBottom: "1px solid #1e293b",
        padding: "20px 32px",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        position: "sticky", top: 0, background: "#080d14", zIndex: 10,
        backdropFilter: "blur(12px)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 8,
            background: "linear-gradient(135deg, #1d4ed8, #06b6d4)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 16, fontWeight: 800, color: "#fff",
          }}>⚖</div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, letterSpacing: 0.5 }}>TJRJ Monitor</div>
            <div style={{ fontSize: 11, color: "#64748b", letterSpacing: 1 }}>DISTRIBUIÇÃO DE PROCESSOS · DATAJUD / CNJ</div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <StatusDot active={active} />
          <button onClick={toggle} style={{
            background: active ? "#1e293b" : "#1d4ed820",
            border: `1px solid ${active ? "#334155" : "#1d4ed8"}`,
            color: active ? "#94a3b8" : "#3b82f6",
            padding: "6px 16px", borderRadius: 8, cursor: "pointer",
            fontSize: 12, fontWeight: 600, letterSpacing: 0.5,
          }}>
            {active ? "⏸ Pausar" : "▶ Retomar"}
          </button>
          <button onClick={fetchProcesses} disabled={loading} style={{
            background: "#1d4ed820", border: "1px solid #1d4ed8",
            color: "#60a5fa", padding: "6px 16px", borderRadius: 8,
            cursor: loading ? "not-allowed" : "pointer",
            fontSize: 12, fontWeight: 600, letterSpacing: 0.5,
            opacity: loading ? 0.5 : 1,
          }}>
            {loading ? "⟳ Buscando…" : "↻ Atualizar"}
          </button>
        </div>
      </div>

      <div style={{ maxWidth: 1000, margin: "0 auto", padding: "24px 32px" }}>

        {/* Stats bar */}
        <div style={{
          display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginBottom: 24,
        }}>
          {[
            { label: "Processos exibidos", value: processes.length, color: "#3b82f6" },
            { label: "Novos nesta sessão", value: totalFetched, color: "#22c55e" },
            { label: "Última atualização", value: lastUpdate ? lastUpdate.toLocaleTimeString("pt-BR") : "—", color: "#f59e0b" },
          ].map(({ label, value, color }) => (
            <div key={label} style={{
              background: "#0d1117", border: "1px solid #1e293b",
              borderRadius: 10, padding: "14px 18px",
            }}>
              <div style={{ fontSize: 11, color: "#64748b", marginBottom: 4, letterSpacing: 0.5 }}>{label.toUpperCase()}</div>
              <div style={{ fontSize: 22, fontWeight: 700, color, fontFamily: "monospace" }}>{value}</div>
            </div>
          ))}
        </div>

        {/* Countdown */}
        <div style={{ marginBottom: 20 }}>
          <CountdownBar nextAt={nextAt} />
        </div>

        {/* Error */}
        {error && (
          <div style={{
            background: "#450a0a", border: "1px solid #dc2626",
            borderRadius: 10, padding: "12px 18px", marginBottom: 20,
            fontSize: 13, color: "#fca5a5",
          }}>
            ⚠ Erro ao consultar a API: {error}
            <span style={{ color: "#94a3b8", marginLeft: 8, fontSize: 12 }}>
              — Verifique a chave da API ou sua conexão.
            </span>
          </div>
        )}

        {/* List */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {processes.length === 0 && !loading && !error && (
            <div style={{ textAlign: "center", color: "#475569", padding: "60px 0", fontSize: 14 }}>
              Nenhum processo carregado ainda.
            </div>
          )}
          {loading && processes.length === 0 && (
            <div style={{ textAlign: "center", color: "#475569", padding: "60px 0" }}>
              <div style={{ fontSize: 28, marginBottom: 12, animation: "pulse 1s infinite" }}>⚖</div>
              Consultando Datajud…
            </div>
          )}
          {processes.map((proc, i) => (
            <div key={proc._id} style={{ animation: `fadeIn 0.4s ease ${i * 0.04}s both` }}>
              <ProcessCard proc={proc} isNew={newIds.has(proc._id)} />
            </div>
          ))}
        </div>

        <div style={{ marginTop: 32, textAlign: "center", fontSize: 11, color: "#334155" }}>
          Dados fornecidos pela API Pública Datajud · CNJ · Atualização automática a cada 5 minutos
        </div>
      </div>
    </div>
  );
}
