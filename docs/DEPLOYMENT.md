> Modelo CE para referência futura. Este projeto roda somente em loopback, sem integrações, publicação ou monitoramento externo. Para a operação local consulte README.md e SECURITY.md.

# Publicação

Todo push na `main` roda o CI. Passando, a imagem é montada no runner, enviada ao servidor por SSH e
trocada. Se a versão nova não ficar saudável em 60 segundos, a anterior volta sozinha, imagem e `compose.yaml`.

## Preparar uma vez (infraestrutura)

- [ ] **Dois runners.** `onpremise-runner` roda PR: descartável (um por execução), sem Docker nem acesso à rede
      interna. `onpremise-deploy` faz o deploy: só ele tem Docker e alcança o servidor, e nenhum workflow de PR o
      usa. No mesmo runner, um PR ou pacote envenenado consegue roubar a chave de deploy. **Obrigatório antes do primeiro
      deploy:** o rótulo sozinho não basta, porque um PR pode escrever `runs-on: onpremise-deploy`. Restrinja o
      segundo runner, em um grupo de runners, ao workflow `deploy-main.yml@refs/heads/main`. Se o plano do GitHub
      não permitir, use runner descartável, criado só na hora do deploy.
- [ ] Runner com saída liberada para `registry.npmjs.org` e `tuf-repo-cdn.sigstore.dev` (o segundo é usado
      por `npm audit signatures`); o resto da saída, bloqueado se possível.
- [ ] Usuário de deploy só deste app, sem `sudo`. Estar no grupo `docker` equivale a ser root: use Docker
      sem root ou um servidor/VM dedicado.
- [ ] Par de chaves SSH só para este app. `DEPLOY_KNOWN_HOSTS` conferido no console do servidor, não
      copiado às cegas do `ssh-keyscan`.
- [ ] Environment `production` no GitHub, só para a `main`, com aprovação obrigatória. Nele ficam
      `DEPLOY_HOST`, `DEPLOY_USERNAME`, `DEPLOY_PATH`, `DEPLOY_SSH_KEY`, `DEPLOY_KNOWN_HOSTS`,
      `TELEGRAM_TO` e `TELEGRAM_TOKEN`.
- [ ] `SONAR_TOKEN` e `SONAR_HOST_URL` nos segredos do repositório. A rotina semanal também precisa de
      `TELEGRAM_TO` e `TELEGRAM_TOKEN` ali.
- [ ] Proteção da `main`: pull request, revisão de Code Owner, CI verde, sem push forçado.
- [ ] `.env` no servidor com permissão `600`, dono = usuário de deploy.
- [ ] Nginx com HTTPS na frente e o trecho abaixo.
- [ ] Imagem base presa pelo digest: `docker buildx imagetools inspect node:26.15.1-alpine` e use
      `FROM node:26.15.1-alpine@sha256:...`. O Dependabot passa a atualizar tag e digest.

```nginx
# no bloco http
limit_req_zone  $binary_remote_addr zone=app:10m rate=10r/s;
limit_conn_zone $binary_remote_addr zone=app_conn:10m;

# no bloco server (com TLS 1.2 ou mais novo)
client_max_body_size 1m;
location / {
  limit_req  zone=app burst=40 nodelay;
  limit_conn app_conn 20;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;  # o app lê o último endereço
  proxy_set_header Host $host;
  proxy_pass http://127.0.0.1:8080;
}
```

Com esse nginx na frente, use `TRUST_PROXY=true`. Aplicativo interno: acrescente `allow <rede da
empresa ou VPN>; deny all;`.

## Voltar a versão na mão

No servidor, na pasta do app. Cada versão que ficou saudável tem a imagem e o `compose.<versão>.yaml`:

```bash
docker images ce-tasks                 # escolha a versão (TAG)
cp compose.<versão>.yaml compose.yaml
IMAGE=ce-tasks:<versão> docker compose up -d --wait
printf '%s' 'ce-tasks:<versão>' > .image
```
