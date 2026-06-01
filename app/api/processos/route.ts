import { NextResponse } from "next/server";
import type { ProcessoSimplificado, Parte, Advogado } from "@/types/processo";

const ENDPOINT = "https://api-publica.datajud.cnj.jus.br/api_publica_tjrj/_search";

interface RawAdvogado {
  nome?: string;
  numeroOAB?: string;
  tipoRepresentante?: string;
}

interface RawParte {
  nome?: string;
  tipo?: string;
  documento?: string;
  advogados?: RawAdvogado[];
}

interface RawSource {
  numeroProcesso?: string;
  partes?: RawParte[];
}

interface RawHit {
  _id: string;
  _source: RawSource;
}

function mapAdvogado(a: RawAdvogado): Advogado {
  return {
    nome: a.nome ?? "—",
    numeroOAB: a.numeroOAB,
    tipoRepresentante: a.tipoRepresentante,
  };
}

function mapParte(p: RawParte): Parte {
  return {
    nome: p.nome ?? "—",
    tipo: p.tipo ?? "",
    documento: p.documento,
    advogados: p.advogados?.map(mapAdvogado),
  };
}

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
        size: 20,
        sort: [{ dataAjuizamento: { order: "desc" } }],
        query: {
          bool: {
            must: [
              { term: { "classe.codigo": 81 } },
              {
                range: {
                  dataAjuizamento: {
                    gte: "now-1d",
                    lte: "now",
                  },
                },
              },
            ],
          },
        },
      }),
      cache: "no-store",
    });

    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}: ${resp.statusText}`);
    }

    const data = await resp.json();
    const hits: RawHit[] = data?.hits?.hits ?? [];

    const processos: ProcessoSimplificado[] = hits.map((hit) => ({
      numero: hit._source.numeroProcesso ?? hit._id,
      partes: (hit._source.partes ?? []).map(mapParte),
    }));

    return NextResponse.json({
      processos,
      total: data?.hits?.total?.value ?? 0,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro desconhecido";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
