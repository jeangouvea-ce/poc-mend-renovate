# Minhas tarefas

Aplicação local para uma pessoa. Use apenas tarefas fictícias. Cada tarefa tem título de até 160 caracteres e estado pendente ou concluído. Há filtros, edição e confirmação antes da exclusão. A lista aceita 500 registros.

## Execução nesta máquina

Use Node 26.15.1 conforme a .nvmrc. Em uma cópia nova, execute `npm ci --ignore-scripts` com acesso ao npm. Nesta pasta as dependências já foram instaladas. No Bash, execute

```bash
npm run build
read -rs -p 'Escolha uma senha local de 16 a 128 caracteres: ' TASK_PASSWORD
echo
TASK_PASSWORD="$TASK_PASSWORD" npm run dev
unset TASK_PASSWORD
```

Abra http://127.0.0.1:8080 e informe a senha escolhida. Use Ctrl+C para encerrar. A senha vale para o processo atual. Escolher outra senha ao reiniciar dá acesso ao mesmo arquivo. Use uma conta de sistema privada.

## Verificações

`npm start` e `npm run dev` usam Express. Depois do build, execute `npm run typecheck`, `npm test`, `npm run test:http` e `npm run check:security`. O teste HTTP abre uma porta temporária apenas em 127.0.0.1 com SQLite em memória. A auditoria do lockfile e a verificação de assinaturas exigem acesso autorizado ao npm. Veja docs/SECURITY.md.

Sem publicação. Docker, compose e workflows são arquivos do modelo CE, não configurados para este aplicativo. Não os utilize para publicação.
