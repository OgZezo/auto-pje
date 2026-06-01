export type TipoParte = "ATIVO" | "PASSIVO" | string;

export interface Advogado {
  nome: string;
  numeroOAB?: string;
  tipoRepresentante?: string;
}

export interface Parte {
  nome: string;
  tipo: TipoParte;
  documento?: string;
  advogados?: Advogado[];
}

export interface ProcessoSimplificado {
  numero: string;
  partes: Parte[];
}

export interface ProcessosResponse {
  processos: ProcessoSimplificado[];
  total: number;
}
