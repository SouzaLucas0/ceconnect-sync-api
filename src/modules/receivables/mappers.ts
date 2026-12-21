// Transforma as linhas do Firebird no body da API da Countrysite.
// Regras: textos só recebem trim (sem formatação); campos vazios são omitidos.

export interface Titulo {
  cnpj: string;
  numero: string;
  parcela?: string;
  vencimento: string;
  valor: number;
  nome?: string;
  telefone?: string;
}

export interface Cliente {
  cnpj: string;
  razao?: string;
  fantasia?: string;
  email?: string;
  telefone?: string;
  celular?: string;
  endereco?: string;
  numero?: string;
  bairro?: string;
  cidade?: string;
  uf?: string;
  cep?: string;
}

const pad = (n: number) => String(n).padStart(2, '0');

export function text(v: unknown): string | undefined {
  if (v === null || v === undefined) return undefined;
  const s = String(v).trim();
  return s === '' ? undefined : s;
}

// Data no formato AAAA-MM-DD. Aceita Date (driver), DD/MM/AAAA e AAAA-MM-DD.
export function isoDate(v: unknown): string | undefined {
  if (v instanceof Date) {
    return `${v.getFullYear()}-${pad(v.getMonth() + 1)}-${pad(v.getDate())}`;
  }
  const s = text(v);
  if (!s) return undefined;
  const br = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s);
  if (br) return `${br[3]}-${br[2]}-${br[1]}`;
  return s.slice(0, 10);
}

// Retorna null quando o título não tem CPF/CNPJ (o chamador registra no log).
export function titulo(row: Record<string, any>): Titulo | null {
  const cnpj = text(row.cnpj);
  if (!cnpj) return null;
  return {
    cnpj,
    numero: text(row.numero) ?? '',
    parcela: text(row.parcela),
    vencimento: isoDate(row.vencimento) ?? '',
    valor: Number(Number(row.valor).toFixed(2)),
    nome: text(row.nome),
    telefone: text(row.telefone),
  };
}

// Retorna null quando o cliente não tem CPF/CNPJ.
export function cliente(row: Record<string, any>): Cliente | null {
  const cnpj = text(row.cnpj);
  if (!cnpj) return null;
  const uf = text(row.uf);
  return {
    cnpj,
    razao: text(row.razao),
    fantasia: text(row.fantasia),
    email: text(row.email),
    telefone: text(row.telefone),
    celular: text(row.celular),
    endereco: text(row.endereco),
    numero: text(row.numero),
    bairro: text(row.bairro),
    cidade: text(row.cidade),
    uf: uf,
    cep: text(row.cep),
  };
}
