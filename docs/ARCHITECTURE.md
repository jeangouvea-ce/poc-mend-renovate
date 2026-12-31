# Arquitetura

React e TypeScript em client/main.tsx, empacotados pelo Rolldown. src/server/main.ts inicia o servidor HTTP do Node com a aplicação Express de src/server/app.ts. Os testes usam a mesma aplicação. Arquivos estáticos permitidos por lista. Nenhuma chamada a n8n ou serviço externo.

POST /api/login recebe password. POST /api/logout invalida a sessão. GET /api/tasks lista tarefas. POST /api/tasks e PUT /api/tasks/{id} recebem title e done. DELETE /api/tasks/{id} exclui. Mutações exigem origem local e Content-Type application/json. SQLite em data/tasks.sqlite. Única lista por instalação, sem contas compartilhadas.
PATCH /api/tasks/{id} altera apenas title ou done. A interface usa essa operação para preservar mudanças no outro campo feitas em outra aba.
