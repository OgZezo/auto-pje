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
        size: 0,
        aggs: {
          classes: {
            terms: {
              field: "classe.codigo",
              size: 100,
            },
          },
        },
      }),
      cache: "no-store",
    });

    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}: ${resp.statusText}`);
    }

    const data = await resp.json();
    const buckets = data?.aggregations?.classes?.buckets ?? [];

    // Também traz exemplos de cada classe
    const classesComExemplos: Record<string, any> = {};

    for (const bucket of buckets) {
      const codigo = bucket.key;
      const exResp = await fetch(ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `APIKey ${apiKey}`,
        },
        body: JSON.stringify({
          size: 1,
          query: { term: { "classe.codigo": codigo } },
        }),
        cache: "no-store",
      });

      if (exResp.ok) {
        const exData = await exResp.json();
        const hit = exData?.hits?.hits?.[0]?._source;
        classesComExemplos[codigo] = {
          count: bucket.doc_count,
          nome: hit?.classe?.nome || "?",
        };
      }
    }

    return NextResponse.json({
      total_classes: buckets.length,
      classes: classesComExemplos,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro desconhecido";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
