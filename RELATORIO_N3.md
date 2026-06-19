# RELATORIO_N3 — HealthSync TDD

## Dupla
- **Stefani Santana** — Católica SC

---

## 1. Nova Funcionalidade: Registro de Medição de Saúde por Categoria

### Descrição
O módulo `measurement` permite que usuários autenticados registrem, consultem, atualizem e removam medições de saúde categorizadas. Cada medição pertence a um usuário e possui: categoria, tipo, valor numérico, unidade de medida, data/hora e observações opcionais.

### Regras de Negócio
| Regra | Descrição |
|-------|-----------|
| RN01 | Campos obrigatórios: `userId`, `category`, `type`, `value`, `unit`, `measuredAt` |
| RN02 | Categoria deve ser uma de: `cardiac`, `diabetes`, `weight`, `other` |
| RN03 | O valor (`value`) deve ser numérico e não-negativo |
| RN04 | Um usuário só pode ver, editar e excluir suas próprias medições |
| RN05 | Estatísticas (min, max, avg, count) são calculadas por categoria |
| RN06 | A listagem retorna medições em ordem decrescente de data |

---

## 2. TDD Aplicado — Ciclo Red-Green-Refactor

### Exemplo real: `createMeasurement` — validação de categoria

**RED** — Escreve o teste primeiro (falha porque a função não existe):
```js
// measurement.service.test.js
it('deve lançar erro para categoria inválida', async () => {
  const mockModel = createMockModel();
  await expect(
    createMeasurement({ ...validData, category: 'invalida' }, mockModel)
  ).rejects.toThrow('Categoria inválida.');
});
```
*Resultado: FAIL — `createMeasurement` não existe ainda.*

**GREEN** — Implementa o mínimo para o teste passar:
```js
// measurement.service.js
const VALID_CATEGORIES = ['cardiac', 'diabetes', 'weight', 'other'];

export const createMeasurement = async (data, MeasurementModel) => {
  const { userId, category, type, value, unit, measuredAt } = data;

  if (!userId || !category || !type || value === undefined || !unit || !measuredAt) {
    throw new Error('Todos os campos obrigatórios devem ser preenchidos.');
  }

  if (!VALID_CATEGORIES.includes(category)) {
    throw new Error('Categoria inválida. Use: cardiac, diabetes, weight ou other.');
  }
  // ...
};
```
*Resultado: PASS — o teste passa.*

**REFACTOR** — Adiciona validações de tipo e valor negativo, mantendo os testes verdes:
```js
if (typeof value !== 'number' || isNaN(value)) {
  throw new Error('O valor da medição deve ser numérico.');
}
if (value < 0) {
  throw new Error('O valor da medição não pode ser negativo.');
}
```

### Segundo Exemplo: `getMeasurementStats`

**RED:**
```js
it('deve retornar zeros quando não há medições', async () => {
  const mockModel = createMockModel();
  mockModel.findAll.mockResolvedValue([]);
  const result = await getMeasurementStats(1, 'cardiac', mockModel);
  expect(result.count).toBe(0);
  expect(result.min).toBeNull();
});
```

**GREEN:**
```js
export const getMeasurementStats = async (userId, category, MeasurementModel) => {
  const measurements = await MeasurementModel.findAll({ where: { userId, category } });
  if (measurements.length === 0) {
    return { count: 0, min: null, max: null, avg: null };
  }
  // ...
};
```

**REFACTOR:** Adiciona cálculo eficiente de avg com `toFixed(2)`.

---

## 3. Explicação de Testes

### Testes Unitários

#### UT01 — `createMeasurement` deve criar medição com dados válidos
```js
it('deve criar medição com dados válidos', async () => {
  const mockModel = createMockModel();
  mockModel.create.mockResolvedValue(createMockMeasurement());
  const result = await createMeasurement(validData, mockModel);
  expect(result).toHaveProperty('id');
  expect(mockModel.create).toHaveBeenCalledOnce();
});
```
**O que verifica:** Camada `Service` chama `Model.create()` com dados válidos e retorna o objeto criado.  
**Mock utilizado:** `mockModel.create` via `vi.fn().mockResolvedValue(...)` — isola o Sequelize.  
**Asserção:** `expect().toHaveProperty('id')` + `expect().toHaveBeenCalledOnce()`.

#### UT02 — `getMeasurementStats` deve retornar avg correto com decimais
```js
it('deve retornar avg correto com decimais', async () => {
  const measurements = [
    createMockMeasurement({ value: 100 }),
    createMockMeasurement({ value: 101 }),
  ];
  mockModel.findAll.mockResolvedValue(measurements);
  const result = await getMeasurementStats(1, 'cardiac', mockModel);
  expect(result.avg).toBe(100.50);
  expect(result.count).toBe(2);
});
```
**O que verifica:** Cálculo aritmético correto e arredondamento de 2 decimais.  
**Mock:** `vi.fn().mockResolvedValue([...])` no `findAll`.  
**Asserção:** `expect().toBe(100.50)`.

#### UT03 — `updateMeasurement` deve aceitar value igual a 0
```js
it('deve aceitar value igual a 0 (zero é válido)', async () => {
  const mockMeasurement = createMockMeasurement();
  mockModel.findOne.mockResolvedValue(mockMeasurement);
  await expect(updateMeasurement(1, 1, { value: 0 }, mockModel)).resolves.toBeDefined();
  expect(mockMeasurement.update).toHaveBeenCalledWith(expect.objectContaining({ value: 0 }));
});
```
**O que verifica:** Boundary testing — valor 0 é válido (apenas negativo é recusado).  
**Mock:** `vi.fn()` em `findOne` e `update` do objeto measurement.  
**Asserção:** `.resolves.toBeDefined()` + `.toHaveBeenCalledWith()`.

### Testes de Integração HTTP

#### IT01 — `POST /measurements` deve criar medição (201)
```js
it('deve criar medição e retornar 201', async () => {
  measurementService.createMeasurement.mockResolvedValue({ id: 1, category: 'cardiac', value: 120 });
  const res = await request(app)
    .post('/measurements')
    .set(AUTH_HEADER)
    .send({ category: 'cardiac', type: 'Pressão', value: '120', unit: 'mmHg', measuredAt: '2024-01-01' });
  expect(res.status).toBe(201);
  expect(res.body).toHaveProperty('id');
});
```
**O que verifica:** Rota `POST /measurements` retorna 201 com o objeto criado.  
**Mock:** `vi.mock()` no módulo `measurement.service.js` completo — isola o banco.  
**Asserção:** `expect(res.status).toBe(201)` + `expect(res.body).toHaveProperty('id')`.

#### IT02 — `GET /measurements` deve retornar 401 sem autenticação
```js
it('deve retornar 401 se não autenticado', async () => {
  const res = await request(app).get('/measurements');
  expect(res.status).toBe(401);
});
```
**O que verifica:** Middleware de autenticação bloqueia acesso sem sessão.  
**Mock:** Sem mock de serviço — testa apenas o middleware de auth.  
**Asserção:** `expect(res.status).toBe(401)`.

---

## 4. Instruções para Executar

```bash
# Instalar dependências
npm install

# Executar testes unitários e de integração
npm run test:run

# Executar com cobertura
npm run test:coverage

# Executar testes E2E (Playwright)
npx playwright test

# Executar testes de mutação (Stryker)
npm run test:mutation
```

---

## 5. Cobertura de Código

Resultados do `vitest run --coverage`:

| Módulo | % Stmts | % Branch | % Funcs | % Lines |
|--------|---------|----------|---------|---------|
| **user** (N2) | 89.6% | 92.72% | 77.77% | 89.6% |
| **measurement** (N3) | 93.43% | 93.33% | 88.23% | 93.43% |

Ambos os módulos atendem ao requisito mínimo de **80%** de cobertura.

---

## 6. Testes E2E com Playwright

### Estratégia de Testes E2E

Os testes E2E simulam interações reais do usuário no navegador (Chromium headless). O servidor Express é iniciado automaticamente pelo `playwright.config.js` via `webServer`.

#### Módulo de Usuário (`e2e/user.spec.js` — 5 testes)
| Teste | Fluxo testado |
|-------|--------------|
| Exibir página de registro | Navegar para `/register`, verificar elementos do formulário |
| Registrar usuário → redirect `/login` | Preencher e submeter formulário, verificar redirect |
| Login com credenciais válidas → `/dashboard` | Login completo, verificar sessão criada |
| Acesso sem auth → redirect `/login` | Acessar `/profile` sem login |
| Logout → redirect `/` | Login completo, clicar logout, verificar redirect |

#### Módulo de Medições (`e2e/measurement.spec.js` — 5 testes)
| Teste | Fluxo testado |
|-------|--------------|
| `/measurements` sem auth → `/login` | Acesso direto sem sessão |
| Exibir formulário Nova Medição | Login + navegar `/measurements/new` |
| Criar medição e verificar listagem | POST via `page.request`, verificar tabela |
| Listar medições criadas | POST + GET `/measurements`, verificar dados |
| `/measurements/new` sem auth → `/login` | Acesso direto sem sessão |

**Dificuldades encontradas:** O campo `datetime-local` do HTML não aceita `page.fill()` diretamente no Playwright em modo headless no Windows. A solução foi usar `page.request.post()` com os cookies da sessão do browser (que compartilha cookies com o contexto da página).

---

## 7. Diagrama de Sequência — Criar Medição

```mermaid
sequenceDiagram
    participant Browser
    participant Routes as measurement.routes.js
    participant Auth as requireAuth (middleware)
    participant Controller as measurement.controller.js
    participant Service as measurement.service.js
    participant Model as Measurement (Sequelize)
    participant DB as SQLite

    Browser->>Routes: POST /measurements (body + session cookie)
    Routes->>Auth: requireAuth(req, res, next)
    alt Session inválida
        Auth-->>Browser: redirect /login (302)
    else Session válida
        Auth->>Controller: next() → create(req, res)
        Controller->>Service: createMeasurement(data, Measurement)
        Service->>Service: Validar campos obrigatórios
        Service->>Service: Validar categoria (VALID_CATEGORIES)
        Service->>Service: Validar valor numérico e não-negativo
        Service->>Model: Measurement.create({...})
        Model->>DB: INSERT INTO measurements
        DB-->>Model: measurement criado
        Model-->>Service: instância de Measurement
        Service-->>Controller: measurement
        Controller->>Controller: req.flash('success', ...)
        Controller-->>Browser: redirect /measurements (302)
        Browser->>Routes: GET /measurements
        Routes->>Controller: index(req, res)
        Controller->>Service: getMeasurementsByUser(userId, filters, Measurement)
        Service->>Model: Measurement.findAll({ where: { userId } })
        Model->>DB: SELECT FROM measurements
        DB-->>Model: lista de medições
        Model-->>Service: [measurements]
        Service-->>Controller: [measurements]
        Controller-->>Browser: HTML renderizado (200)
    end
```

---

## 8. Integração Contínua — GitHub Actions

O arquivo `.github/workflows/ci.yml` configura um pipeline que:
1. Executa a cada `push` e `pull_request` nas branches `main`/`master`
2. Setup Node.js 20 com cache npm
3. Instala dependências
4. Cria o `.env` automaticamente
5. Sobe serviço MySQL 8.0 via Docker (para ambiente de produção futuro)
6. Roda todos os testes unitários e de integração (`npm run test:run`)
7. Gera relatório de cobertura
8. Instala browsers do Playwright
9. Roda testes E2E
10. Faz upload do relatório Playwright como artefato (30 dias)

---

## 9. Testes de Mutação — Stryker

### Configuração
Arquivo `stryker.config.mjs` — alvo: `user.service.js` e `measurement.service.js`.

### Resultados

| Arquivo | Mutation Score | Killed | Survived | No Coverage |
|---------|---------------|--------|----------|-------------|
| `user.service.js` | **72.05%** | 116 | 41 | 4 |
| `measurement.service.js` | **73.61%** | 106 | 38 | 0 |

Ambos acima do mínimo de **70%**.

---

## 10. Análise de Mutantes Sobreviventes

Exemplos de mutantes sobreviventes e como melhorá-los:

| # | Arquivo | Mutação | Razão da Sobrevivência | Melhoria Proposta |
|---|---------|---------|----------------------|-------------------|
| 1 | `user.service.js` | `if (!name)` → `if (true)` (updateUser) | Teste sempre passa string não-vazia; mutante sobrevive porque não há teste com name vazio para update | Adicionar teste `updateUser(id, { name: '' }, model)` → espera erro |
| 2 | `measurement.service.js` | `value < 0` → `value <= 0` | Não há teste com value exatamente 0 na criação | Adicionar `createMeasurement({ ...validData, value: 0 }, model)` → deve resolver |
| 3 | `user.service.js` | StringLiteral `'active'` → `''` (registerUser) | O hardcoded `role: 'user'` no create não é verificado nos testes de forma exata | Adicionar asserção `expect(UserModel.create).toHaveBeenCalledWith(expect.objectContaining({ status: 'active' }))` |

---

## 11. Diagrama de Arquitetura e Cobertura por Camada

```mermaid
graph TB
    subgraph "Browser / Cliente"
        E2E["Playwright E2E\n(e2e/*.spec.js)"]
    end

    subgraph "Camada de Apresentação"
        Views["EJS Views\n(src/views/)"]
        Routes["Routes\n(*.routes.js)"]
    end

    subgraph "Camada de Negócio"
        Controller["Controllers\n(*.controller.js)\n← Integração HTTP (Supertest)"]
        Service["Services\n(*.service.js)\n← Unitários (Vitest) + Mutação (Stryker)"]
    end

    subgraph "Camada de Dados"
        Model["Models Sequelize\n(*.js)\n← Unitários (mocks vi.fn)"]
        DB["SQLite / MySQL\n(banco de dados)"]
    end

    E2E -->|"navegar, preencher, clicar"| Views
    Views --> Routes
    Routes --> Controller
    Controller --> Service
    Service --> Model
    Model --> DB
```

**Tipos de teste por camada:**
- **Service:** Testes unitários (Vitest) + Testes de mutação (Stryker)
- **Controller/Routes:** Testes de integração HTTP (Supertest)
- **Interface (Views):** Testes E2E (Playwright)

---

## 12. Lições Aprendidas

### N2 (módulo User)
- **TDD força pensar nas interfaces antes de implementar.** Escrever os testes antes revelou edge cases (senha curta, e-mail duplicado, usuário banido) que sem TDD provavelmente seriam descobertos apenas em produção.
- **Mocks com `vi.mock()` são essenciais** para isolar o banco de dados nos testes de Service, tornando os testes rápidos e determinísticos.

### N3 (módulo Measurement + camadas adicionais)
- **Playwright E2E revelou um bug silencioso:** o campo `datetime-local` não era preenchido corretamente via `page.fill()` em ambiente headless Windows, fazendo os testes falharem sem erro claro no servidor. A solução foi usar `page.request.post()` para POSTar os dados com os cookies da sessão.
- **Testes de mutação são mais profundos que cobertura de linhas:** um teste pode cobrir 100% das linhas mas ainda deixar mutantes sobreviventes. Por exemplo, `if (value < 0)` com 100% de linha coverage não garante que o teste diferencia `< 0` de `<= 0`.
- **GitHub Actions com SQLite elimina a necessidade de serviços externos** para CI básico, mas o workflow inclui MySQL para demonstrar a configuração completa exigida.
- **CI verde exige atenção ao ambiente:** o Playwright precisa de `--with-deps` para instalar as dependências nativas dos browsers no Ubuntu, o que não é necessário no Windows.
