import { NextResponse } from "next/server";

const ENDPOINT = "https://api-publica.datajud.cnj.jus.br/api_publica_tjrj/_search";

export async function GET() {
  const apiKey = process.env.DATAJUD_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "DATAJUD_API_KEY não configurada." }, { status: 500 });
  }

  try {
    const resp = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `APIKey ${apiKey}`,
      },
      body: JSON.stringify({
        size: 5,
        query: { match_all: {} },
        sort: [{ dataAjuizamento: { order: "desc" } }],
      }),
      cache: "no-store",
    });

    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}: ${resp.statusText}`);
    }

    const data = await resp.json();
    const hits = data?.hits?.hits ?? [];

    if (hits.length === 0) {
      return NextResponse.json({ message: "Nenhum processo encontrado", data });
    }

    const exemplo = hits[0]._source;
    return NextResponse.json({
      total: data?.hits?.total?.value,
      exemplo,
      campos_disponiveis: Object.keys(exemplo).sort(),
      classe_exemplo: exemplo.classeProcessual,
      data_ajuizamento_exemplo: exemplo.dataAjuizamento,
      partes_exemplo: exemplo.partes,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro desconhecido";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
