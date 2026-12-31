# Segurança e limites

Uso individual em computador privado. Títulos podem revelar atividades pessoais. Use dados fictícios, nunca dados de pacientes. Quem controla o arquivo SQLite ou o processo controla toda a lista. Banco sem criptografia própria. Senha de execução em ambiente, sem cadastro ou recuperação. Login novo substitui a sessão anterior. Cookie HttpOnly e SameSite Strict por uma hora, sem Secure no HTTP de loopback. Limites em memória e consultas parametrizadas. A aplicação recusa NODE_ENV=production.

## Verificação local de 28/12/2026

Node 26.15.1 temporário com SHA-256 conferido. Express 5.3.0, React e React DOM 19.3.1, TypeScript 5.9.3, Rolldown 1.5.1. Tipos de Express 5.0.6, Node 26.6.12, React 19.3.4 e React DOM 19.3.0.

Lockfile com 102 entradas de pacotes npm públicos, todas com SHA-512. A auditoria CE do npm e a consulta em lote ao OSV não retornaram achados. Foram verificadas 87 assinaturas dos pacotes instalados e 14 atestações. As demais entradas incluem binários opcionais para outras plataformas.

Build, TypeScript, CRUD em memória e teste HTTP local passaram. O verificador CE sinalizou a ausência de digest no Dockerfile do modelo e a leitura parcial do JavaScript gerado. Sem avaliação da imagem ou do sistema operacional por Trivy. Sem validação visual em navegador.

Responsável e prazo de retenção a definir antes de qualquer uso real.
