// Limite de tentativas em memória. Vale para UMA instância; com mais de uma, mova para o
// proxy (nginx) ou Redis, senão o limite se multiplica.

export class RateLimiter {
  private readonly hits = new Map<string, number[]>();
  private readonly max: number;
  private readonly windowMs: number;
  private readonly maxKeys: number;

  constructor(max: number, windowMs: number, maxKeys = 10_000) {
    this.max = max;
    this.windowMs = windowMs;
    this.maxKeys = maxKeys;
  }

  /** true = pode seguir. Conta a tentativa. */
  take(key: string, now = Date.now()): boolean {
    const recent = (this.hits.get(key) ?? []).filter((time) => now - time < this.windowMs);
    if (recent.length >= this.max) {
      this.hits.set(key, recent);
      return false;
    }
    if (!this.hits.has(key) && this.hits.size >= this.maxKeys) this.evict(now);
    // delete + set mantém o Map em ordem de uso, para o descarte tirar o mais antigo.
    this.hits.delete(key);
    this.hits.set(key, [...recent, now]);
    return true;
  }

  /** Devolve a última tentativa contada (deu certo, não conta). */
  refund(key: string): void {
    const times = this.hits.get(key);
    if (times && times.length > 1) times.pop();
    else this.hits.delete(key);
  }

  clear(key: string): void {
    this.hits.delete(key);
  }

  private evict(now: number): void {
    for (const [key, times] of this.hits) {
      if (times.every((time) => now - time >= this.windowMs)) this.hits.delete(key);
    }
    // Ainda cheio: descarta só o mais antigo. Zerar tudo liberaria quem está bloqueado.
    if (this.hits.size >= this.maxKeys) {
      const oldest = this.hits.keys().next().value;
      if (oldest !== undefined) this.hits.delete(oldest);
    }
  }
}
