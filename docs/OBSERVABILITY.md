> Modelo CE para referência futura. Este projeto roda somente em loopback, sem integrações, publicação ou monitoramento externo. Para a operação local consulte README.md e SECURITY.md.

# Monitoramento

O app escreve uma linha JSON por evento. Ver ao vivo: `docker compose logs -f app`.

| Evento | Significa | Alertar quando |
|---|---|---|
| `login_failed` | Senha errada ou token recusado | > 20 em 5 min no total, ou > 10 do mesmo IP |
| `request` com `status` 429 | Limite atingido | > 50 em 5 min |
| `request` com `status` 403 | Origem errada ou sem permissão | > 20 em 5 min |
| `request` | Quem (`user`), qual `action` e o resultado; `aborted` = a pessoa saiu antes | é a trilha de auditoria |
| `request_failed` com `login_token_rejected` | Senha certa, mas o token não passou na conferência | sempre: é configuração |
| `request_failed` | Falha nossa ou do serviço por trás | > 5 em 5 min |
| `startup_failed` | Configuração inválida | sempre |
| `/health` sem resposta | App fora do ar | 2 falhas seguidas |

**Para onde vão os alertas:** <preencher: canal e quem olha>
**Guarda dos logs:** <preencher: onde e por quanto tempo; mande para fora do servidor, porque invasor apaga log local>

`user` vem do campo `sub` do token. Se ele trouxer CPF ou e-mail, combine com o DPO quem lê o log.

Nunca registre senha, token, corpo de pedido ou dado de paciente. Cada resposta leva `x-request-id`:
peça esse código a quem relatar um erro e procure por ele no log.

`/health` diz só que o processo responde. Não confere login nem n8n, para um serviço externo fora do ar
não derrubar o app.
