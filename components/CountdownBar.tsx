"use client";

import { useState, useEffect } from "react";
import { POLL_INTERVAL } from "@/lib/constants";

interface CountdownBarProps {
  nextAt: number;
}

export function CountdownBar({ nextAt }: CountdownBarProps) {
  const [pct, setPct] = useState(100);
  const [label, setLabel] = useState("");

  useEffect(() => {
    const tick = () => {
      const rem = nextAt - Date.now();
      if (rem <= 0) {
        setPct(0);
        setLabel("atualizando…");
        return;
      }
      setPct((rem / POLL_INTERVAL) * 100);
      const s = Math.floor(rem / 1000);
      setLabel(
        `próxima atualização em ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`
      );
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [nextAt]);

  return (
    <div>
      <div style={{ fontSize: 11, color: "#94a3b8", marginBottom: 4, textAlign: "right" }}>
        {label}
      </div>
      <div style={{ height: 3, background: "#1e293b", borderRadius: 2, overflow: "hidden" }}>
        <div
          style={{
            height: "100%",
            width: `${pct}%`,
            background: "linear-gradient(90deg, #3b82f6, #06b6d4)",
            transition: "width 1s linear",
            borderRadius: 2,
          }}
        />
      </div>
    </div>
  );
}
