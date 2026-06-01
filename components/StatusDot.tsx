interface StatusDotProps {
  active: boolean;
}

export function StatusDot({ active }: StatusDotProps) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
      <span
        style={{
          width: 8,
          height: 8,
          borderRadius: "50%",
          background: active ? "#22c55e" : "#ef4444",
          boxShadow: active ? "0 0 0 3px #22c55e33" : "none",
          animation: active ? "pulse 2s infinite" : "none",
          display: "inline-block",
        }}
      />
      <span
        style={{
          fontSize: 12,
          color: active ? "#22c55e" : "#ef4444",
          fontWeight: 600,
          letterSpacing: 1,
        }}
      >
        {active ? "AO VIVO" : "PAUSADO"}
      </span>
    </span>
  );
}
