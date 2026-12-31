export function loadConfig(env: NodeJS.ProcessEnv) {
  const password = env.TASK_PASSWORD;
  if (!password || password.trim().length < 16 || password.length > 128)
    throw Error('Defina TASK_PASSWORD com 16 a 128 caracteres.');
  if (env.NODE_ENV === 'production') throw Error('Aplicação exclusiva para uso local.');
  return { password, origin: 'http://127.0.0.1:8080' };
}
export type Config = ReturnType<typeof loadConfig>;
