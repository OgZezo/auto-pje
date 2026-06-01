"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import type { ProcessoSimplificado, ProcessosResponse } from "@/types/processo";
import { POLL_INTERVAL } from "@/lib/constants";
import { StatusDot } from "./StatusDot";
import { CountdownBar } from "./CountdownBar";
import { ProcessCard } from "./ProcessCard";

export function TJRJMonitor() {
  const [processes, setProcesses] = useState<ProcessoSimplificado[]>([]);
  const [newNums, setNewNums] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [nextAt, setNextAt] = useState(() => Date.now() + POLL_INTERVAL);
  const [active, setActive] = useState(true);
  const [totalFetched, setTotalFetched] = useState(0);

  const prevNums = useRef<Set<string>>(new Set());
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchProcesses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch("/api/processos");
      if (!resp.ok) throw new Error(`HTTP ${resp.status}: ${resp.statusText}`);
      const data: ProcessosResponse & { error?: string } = await resp.json();

      if (data.error) throw new Error(data.error);

      const lista = data.processos ?? [];
      const incoming = new Set(lista.map((p) => p.numero));
      const fresh = new Set([...incoming].filter((n) => !prevNums.current.has(n)));
      prevNums.current = incoming;

      setProcesses(lista);
      setNewNums(fresh);
      setTotalFetched((prev) => prev + fresh.size);
      setLastUpdate(new Date());
      setTimeout(() => setNewNums(new Set()), 8000);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro desconhecido");
    } finally {
      setLoading(false);
      setNextAt(Date.now() + POLL_INTERVAL);
    }
  }, []);

  useEffect(() => {
    fetchProcesses();
  }, [fetchProcesses]);

  useEffect(() => {
    if (!active) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }
    timerRef.current = setInterval(fetchProcesses, POLL_INTERVAL);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [active, fetchProcesses]);

  const stats = [
    { label: "Processos exibidos", value: processes.length, color: "#3b82f6" },
    { label: "Novos nesta sessão", value: totalFetched, color: "#22c55e" },
    {
      label: "Última atualização",
      value: lastUpdate ? lastUpdate.toLocaleTimeString("pt-BR") : "—",
      color: "#f59e0b",
    },
  ] as const;

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#080d14",
        fontFamily: "'IBM Plex Sans', 'Segoe UI', sans-serif",
        color: "#e2e8f0",
      }}
    >
      {/* Header */}
      <div
        style={{
          borderBottom: "1px solid #1e293b",
          padding: "20px 32px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          position: "sticky",
          top: 0,
          background: "#080d14",
          zIndex: 10,
          backdropFilter: "blur(12px)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 8,
              background: "linear-gradient(135deg, #1d4ed8, #06b6d4)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 16,
              fontWeight: 800,
              color: "#fff",
            }}
          >
            ⚖
          </div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, letterSpacing: 0.5 }}>TJRJ Monitor</div>
            <div style={{ fontSize: 11, color: "#64748b", letterSpacing: 1 }}>
              BUSCA E APREENSÃO · DISTRIBUÍDOS HOJE · DATAJUD / CNJ
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <StatusDot active={active} />
          <button
            onClick={() => setActive((v) => !v)}
            style={{
              background: active ? "#1e293b" : "#1d4ed820",
              border: `1px solid ${active ? "#334155" : "#1d4ed8"}`,
              color: active ? "#94a3b8" : "#3b82f6",
              padding: "6px 16px",
              borderRadius: 8,
              cursor: "pointer",
              fontSize: 12,
              fontWeight: 600,
              letterSpacing: 0.5,
            }}
          >
            {active ? "⏸ Pausar" : "▶ Retomar"}
          </button>
          <button
            onClick={fetchProcesses}
            disabled={loading}
            style={{
              background: "#1d4ed820",
              border: "1px solid #1d4ed8",
              color: "#60a5fa",
              padding: "6px 16px",
              borderRadius: 8,
              cursor: loading ? "not-allowed" : "pointer",
              fontSize: 12,
              fontWeight: 600,
              letterSpacing: 0.5,
              opacity: loading ? 0.5 : 1,
            }}
          >
            {loading ? "⟳ Buscando…" : "↻ Atualizar"}
          </button>
        </div>
      </div>

      <div style={{ maxWidth: 1000, margin: "0 auto", padding: "24px 32px" }}>
        {/* Stats */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 16,
            marginBottom: 24,
          }}
        >
          {stats.map(({ label, value, color }) => (
            <div
              key={label}
              style={{
                background: "#0d1117",
                border: "1px solid #1e293b",
                borderRadius: 10,
                padding: "14px 18px",
              }}
            >
              <div style={{ fontSize: 11, color: "#64748b", marginBottom: 4, letterSpacing: 0.5 }}>
                {label.toUpperCase()}
              </div>
              <div style={{ fontSize: 22, fontWeight: 700, color, fontFamily: "monospace" }}>
                {value}
              </div>
            </div>
          ))}
        </div>

        {/* Countdown */}
        <div style={{ marginBottom: 20 }}>
          <CountdownBar nextAt={nextAt} />
        </div>

        {/* Error */}
        {error && (
          <div
            style={{
              background: "#450a0a",
              border: "1px solid #dc2626",
              borderRadius: 10,
              padding: "12px 18px",
              marginBottom: 20,
              fontSize: 13,
              color: "#fca5a5",
            }}
          >
            ⚠ Erro ao consultar a API: {error}
            <span style={{ color: "#94a3b8", marginLeft: 8, fontSize: 12 }}>
              — Verifique a chave da API ou sua conexão.
            </span>
          </div>
        )}

        {/* List */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {processes.length === 0 && !loading && !error && (
            <div
              style={{ textAlign: "center", color: "#475569", padding: "60px 0", fontSize: 14 }}
            >
              Nenhum processo de busca e apreensão distribuído nas últimas 24h.
            </div>
          )}
          {loading && processes.length === 0 && (
            <div style={{ textAlign: "center", color: "#475569", padding: "60px 0" }}>
              <div style={{ fontSize: 28, marginBottom: 12, animation: "pulse 1s infinite" }}>⚖</div>
              Consultando Datajud…
            </div>
          )}
          {processes.map((proc, i) => (
            <div
              key={proc.numero}
              style={{ animation: `fadeIn 0.4s ease ${i * 0.04}s both` }}
            >
              <ProcessCard proc={proc} isNew={newNums.has(proc.numero)} />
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
