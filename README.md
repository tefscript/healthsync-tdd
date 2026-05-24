# HealthSync TDD

Plataforma de Monitoramento de Saúde — desenvolvida com TDD (Test-Driven Development).

## Instalação

```bash
npm install
```

Copie `.env.example` para `.env` e configure as variáveis do banco de dados.

## Scripts

| Comando | Descrição |
|---|---|
| `npm run dev` | Inicia servidor com nodemon |
| `npm test` | Roda testes em modo watch |
| `npm run test:run` | Roda testes uma vez |
| `npm run test:coverage` | Relatório de cobertura |

## Estrutura

```
src/
├── app.js
├── server.js
├── config/
│   └── database.js
├── middleware/
│   └── auth.js
├── modules/
│   ├── index.js
│   ├── health/
│   │   ├── health.service.js
│   │   ├── health.routes.js
│   │   └── __tests__/health.service.test.js
│   ├── user/
│   │   ├── User.js
│   │   ├── user.service.js
│   │   ├── user.controller.js
│   │   ├── user.routes.js
│   │   └── __tests__/
│   │       ├── user.service.test.js
│   │       └── user.controller.test.js
│   ├── measurement/
│   │   ├── Measurement.js
│   │   ├── measurement.service.js
│   │   ├── measurement.controller.js
│   │   ├── measurement.routes.js
│   │   ├── healthApi.service.js
│   │   └── __tests__/
│   │       ├── measurement.service.test.js
│   │       ├── measurement.controller.test.js
│   │       └── healthApi.service.test.js
│   ├── category/
│   ├── content/
│   ├── comment/
│   ├── reminder/
│   └── rating/
├── views/
└── public/
test/
├── setup.js
└── integration.test.js
```

## Contagem de Testes

| Arquivo | Tipo | Qtd |
|---|---|---|
| user.service.test.js | Unitário | 18 |
| measurement.service.test.js | Unitário | 16 |
| health.service.test.js | Unitário | 3 |
| user.controller.test.js | Integração (Controller) | 8 |
| measurement.controller.test.js | Integração (Controller) | 8 |
| healthApi.service.test.js | API (axios-mock) | 9 |
| integration.test.js | HTTP (Supertest) | 12 |
| **Total** | | **74** |
