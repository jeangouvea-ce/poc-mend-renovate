// Log em JSON, uma linha por evento. Campos sensíveis são apagados aqui, no único ponto de
// saída, para não depender de cada chamada lembrar.

const SENSITIVE = /pass|senha|token|secret|authorization|cookie|api.?key|cpf|cnpj|email|phone|telefone/i;

function redact(value: unknown, depth = 0): unknown {
  if (depth > 4) return '[...]';
  if (typeof value === 'string') return value.replace(/https?:\/\/\S+/gi, '[url]').slice(0, 500);
  if (Array.isArray(value)) return value.slice(0, 20).map((item) => redact(item, depth + 1));
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, SENSITIVE.test(key) ? '[oculto]' : redact(item, depth + 1)]),
    );
  }
  return value;
}

export type LogFields = Record<string, unknown>;

export function log(level: 'info' | 'warn' | 'error', event: string, fields: LogFields = {}): void {
  const line = JSON.stringify({ time: new Date().toISOString(), level, event, ...(redact(fields) as LogFields) });
  (level === 'info' ? process.stdout : process.stderr).write(line + '\n');
}
