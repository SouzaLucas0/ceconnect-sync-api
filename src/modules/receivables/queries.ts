// Consultas do módulo de contas a receber. O parâmetro ? recebe a empresa da integração.

// Clientes e códigos de sistema excluídos do envio, conforme regra de negócio.
const CODIGOS_EXCLUIDOS = "'88888', '99999', '99997', '99998'";

// Títulos em aberto: lista completa, sem filtro de período.
// Títulos com situação 'A' e documentos de cartão ficam de fora.
export const TITLES_SQL = `
SELECT g.CPFCNPJ AS cnpj,
       p.DOCUMENTO AS numero,
       p.PARCELA AS parcela,
       p.VENCIMENTO AS vencimento,
       p.VALORPENDENTE AS valor,
       g.NOME AS nome,
       COALESCE(NULLIF(TRIM(g.FONECELULAR), ''), g.FONE) AS telefone
FROM TRECPARCELA p
JOIN TRECCLIENTE c ON c.EMPRESA = p.EMPRESA AND c.CODIGO = p.CLIENTE
JOIN TRECCLIENTEGERAL g ON g.CODIGO = c.CODIGO
JOIN TRECTIPODOCUMENTO t ON t.CODIGO = p.TIPO
WHERE p.EMPRESA = ?
  AND p.VALORPENDENTE > 0
  AND p.SITUACAO <> 'A'
  AND c.CODIGO NOT IN (${CODIGOS_EXCLUIDOS})
  AND t.CARTAO IS NULL
ORDER BY p.VENCIMENTO, p.DOCUMENTO, p.PARCELA
`;

// Clientes ativos da empresa. Envio completo a cada execução.
export const CLIENTS_SQL = `
SELECT g.CPFCNPJ AS cnpj,
       g.NOME AS razao,
       g.FANTASIA AS fantasia,
       g.EMAIL AS email,
       g.FONE AS telefone,
       g.FONECELULAR AS celular,
       g.ENDERECO AS endereco,
       g.NUMEROENDERECO AS numero,
       g.BAIRRO AS bairro,
       ci.NOME AS cidade,
       ci.ESTADO AS uf,
       g.CEP AS cep
FROM TRECCLIENTE c
JOIN TRECCLIENTEGERAL g ON g.CODIGO = c.CODIGO
LEFT JOIN TGERCIDADE ci ON ci.CODIGO = g.CIDADE
WHERE c.EMPRESA = ?
  AND c.ATIVO = 'S'
  AND c.CODIGO NOT IN (${CODIGOS_EXCLUIDOS})
ORDER BY c.CODIGO
`;
