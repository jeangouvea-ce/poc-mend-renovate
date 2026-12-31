> Modelo CE para referência futura. Este projeto roda somente em loopback, sem integrações, publicação ou monitoramento externo. Para a operação local consulte README.md e SECURITY.md.

# O que fazer quando quebra

**Contatos:** infraestrutura <preencher> · dono do app <preencher> · encarregado de dados (DPO) <preencher>

| Sintoma | Primeiro passo |
|---|---|
| App não sobe | `docker compose logs app`; `startup_failed` diz qual variável falta |
| Ninguém entra | Veja se a API de login responde; depois `request_failed` no log |
| `upstream_unavailable` | n8n fora ou fluxo desativado; confira a execução no n8n |
| Quebrou depois do deploy | Volte a versão (docs/DEPLOYMENT.md) e investigue depois |

## Suspeita de invasão ou vazamento

1. **Anote a hora em que soube.** Prazos legais contam a partir daí.
2. **Isole, não apague.** Tire o app do nginx. Não reinicie nem recrie o container antes de copiar as provas.
3. **Guarde provas:** `docker logs`, `docker inspect`, `docker export`, logs do nginx e do GitHub Actions.
4. **Troque TODOS os segredos** que o app, o runner e a máquina alcançavam, começando pelo GitHub e pelo
   deploy. Limpar arquivo sem trocar segredo não resolve: a chave roubada continua valendo.
5. **Avise** infraestrutura, dono do app e DPO na mesma hora.
6. **Dado pessoal envolvido?** DPO e jurídico decidem sobre comunicar a ANPD e os titulares. A regra geral
   é de 3 dias úteis a partir de saber que dados pessoais foram afetados (Resolução CD/ANPD 15/2024).
7. **Reconstrua do zero** a partir de um commit confiável. Não "limpe" servidor invadido.
8. **Em até 5 dias:** o que aconteceu, por que passou, e um teste novo que impeça de novo.

## Segredo publicado por engano

Troque o segredo primeiro, apague do código depois. O histórico do git guarda tudo.
