# Como contribuir

1. Crie uma branch a partir da `main`. Ninguém envia direto para a `main`.
2. Mudou comportamento? Mude ou crie o teste junto.
3. Rode `npm run verify`.
4. Abra o pull request explicando o motivo. Outra pessoa revisa; quem escreveu não aprova.

## Dependência nova

Antes de instalar, responda no pull request: dá para fazer sem ela? Quem mantém? Está ativa?
O nome está certo (há pacotes falsos com nomes parecidos)? Use `npm install`, revise o
`package-lock.json` e nunca libere script de instalação sem explicar o porquê.

## Exceção de segurança

Só em `security-exceptions.json`, com `rule`, `path`, `reason`, `owner` e `expires` (até 90 dias).
Exceção vencida volta a barrar o CI. Segredo de formato conhecido, pacote malicioso e
comando de agente não aceitam exceção; `suspected-secret` aceita, porque o verificador pode errar.
