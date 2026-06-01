export function formatNumero(num: string | undefined): string {
  if (!num) return "—";
  const s = num.replace(/\D/g, "");
  if (s.length === 20)
    return `${s.slice(0, 7)}-${s.slice(7, 9)}.${s.slice(9, 13)}.${s.slice(13, 14)}.${s.slice(14, 16)}.${s.slice(16)}`;
  return num;
}
