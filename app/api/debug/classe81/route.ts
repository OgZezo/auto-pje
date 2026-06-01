import { NextResponse } from "next/server";

const ENDPOINT = "https://api-publica.datajud.cnj.jus.br/api_publica_tjrj/_search";

export async function GET() {
  const apiKey = process.env.DATAJUD_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "DATAJUD_API_KEY não configurada." }, { status: 500 });
  }

  try {
    // Procura por qualquer classe 81 com todas as partes
    const resp = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `APIKey ${apiKey}`,
      },
      body: JSON.stringify({
        size: 10,
        query: {
          term: { "classe.codigo": 81 },
        },
        sort: [{ dataAjuizamento: { order: "desc" } }],
      }),
      cache: "no-store",
    });

    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}: ${resp.statusText}`);
    }

    const data = await resp.json();
    const hits = data?.hits?.hits ?? [];

    return NextResponse.json({
      total_encontrado: data?.hits?.total?.value,
      total_retornado: hits.length,
      hits_com_classe_81: hits.map((h: any) => ({
        numero: h._source.numeroProcesso,
        classe: h._source.classe,
        assuntos: h._source.assuntos,
        campos: Object.keys(h._source).sort(),
        tem_partes: "partes" in h._source,
        partes: h._source.partes,
      })),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro desconhecido";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
