# RELATORIO.md — HealthSync TDD

## 1. Visão Geral do Projeto

O **HealthSync** é uma plataforma de monitoramento de saúde pessoal desenvolvida em Node.js. Permite que usuários registrem medições (pressão arterial, glicemia, peso, etc.), gerenciem seu perfil e recebam lembretes personalizados.

**Tecnologias:**
- Node.js + Express.js
- Sequelize (ORM) + MySQL
- Vitest (testes) + Supertest (integração HTTP)
- bcryptjs (hash de senhas)
- axios + axios-mock-adapter (testes de API externa)

---

## 2. Funcionalidades Implementadas com TDD

### Funcionalidade Principal: Gerenciamento de Usuários (`user.service.js`)

**Regras de negócio:**
- Nome, e-mail e senha são obrigatórios no cadastro
- Senha deve ter no mínimo 6 caracteres
- E-mail deve ser único no sistema e ter formato válido
- Senhas são armazenadas com hash bcrypt (nunca em texto puro)
- Login valida credenciais e verifica se conta não está banida
- Somente admins podem banir/desbanir usuários

### Funcionalidade Secundária: Medições de Saúde (`measurement.service.js`)

**Regras de negócio:**
- Categorias válidas: `cardiac`, `diabetes`, `weight`, `other`
- Valor da medição deve ser numérico e não negativo
- Todos os campos obrigatórios devem ser preenchidos
- Usuário só acessa/edita suas próprias medições
- Cálculo de estatísticas (min, max, média) por categoria

---

## 3. Ciclo Red-Green-Refactor

O TDD foi aplicado seguindo rigorosamente o ciclo:

### RED → Escrever o teste que falha primeiro
```js
// Exemplo: teste escrito ANTES da função existir
it('deve lançar erro se email já estiver cadastrado', async () => {
  const existingUser = createMockUser();
  const mockModel = createMockModel(existingUser);
  mockModel.findOne.mockResolvedValue(existingUser);

  await expect(
    registerUser({ name: 'João', email: 'joao@email.com', password: 'senha123' }, mockModel)
  ).rejects.toThrow('E-mail já cadastrado.');
  // ❌ FALHA: registerUser ainda não existe
});
```

### GREEN → Escrever o mínimo de código para passar
```js
// Código mínimo adicionado ao user.service.js:
const existing = await UserModel.findOne({ where: { email } });
if (existing) {
  throw new Error('E-mail já cadastrado.');
}
// ✅ PASSA
```

### REFACTOR → Melhorar sem quebrar testes
- Extraímos a validação de e-mail para uma regex reutilizável
- Centralizamos as mensagens de erro em constantes
- Os testes continuaram passando após a refatoração

---

## 4. Exemplos de Testes Unitários

### Teste 1: Validação de senha no cadastro
```js
it('deve lançar erro se senha for muito curta', async () => {
  const mockModel = createMockModel();
  await expect(
    registerUser({ name: 'João', email: 'joao@email.com', password: '123' }, mockModel)
  ).rejects.toThrow('A senha deve ter no mínimo 6 caracteres.');
});
```
**O que verifica:** A regra de negócio de senha mínima de 6 caracteres é aplicada antes de qualquer operação no banco.

### Teste 2: Hash da senha (segurança)
```js
it('deve salvar senha com hash (não em texto puro)', async () => {
  const mockModel = createMockModel();
  mockModel.findOne.mockResolvedValue(null);
  const capturedData = {};
  mockModel.create.mockImplementation(async (data) => {
    Object.assign(capturedData, data);
    return createMockUser();
  });

  await registerUser({ name: 'João', email: 'joao@email.com', password: 'senha123' }, mockModel);

  expect(capturedData.password).not.toBe('senha123');
  expect(capturedData.password).toMatch(/^\$2[ab]\$/);
});
```
**O que verifica:** A senha nunca é salva em texto puro — sempre como hash bcrypt.

### Teste 3: Login com conta banida
```js
it('deve lançar erro se conta estiver banida', async () => {
  const hashedPassword = await bcrypt.hash('senha123', 10);
  const mockUser = createMockUser({ password: hashedPassword, status: 'banned' });
  const mockModel = createMockModel(mockUser);

  await expect(
    loginUser('joao@email.com', 'senha123', mockModel)
  ).rejects.toThrow('Conta suspensa.');
});
```
**O que verifica:** Mesmo com credenciais corretas, usuários banidos não conseguem acessar o sistema.

### Teste 4: Estatísticas de medições
```js
it('deve retornar estatísticas corretas para múltiplas medições', async () => {
  const measurements = [
    createMockMeasurement({ value: 100 }),
    createMockMeasurement({ value: 120 }),
    createMockMeasurement({ value: 140 })
  ];
  const mockModel = createMockModel();
  mockModel.findAll.mockResolvedValue(measurements);

  const result = await getMeasurementStats(1, 'cardiac', mockModel);
  expect(result.min).toBe(100);
  expect(result.max).toBe(140);
  expect(result.avg).toBe(120);
  expect(result.count).toBe(3);
});
```
**O que verifica:** O cálculo de min, max e média está correto para um conjunto de medições.

### Teste 5: Valor negativo de medição
```js
it('deve lançar erro se o valor for negativo', async () => {
  const mockModel = createMockModel();
  await expect(
    createMeasurement({ ...validData, value: -5 }, mockModel)
  ).rejects.toThrow('O valor da medição não pode ser negativo.');
});
```
**O que verifica:** Nenhuma medição com valor negativo pode ser registrada (biologicamente impossível).

---

## 5. Uso de Mocks

O isolamento do banco de dados é feito via **mock do modelo Sequelize**:

```js
const createMockModel = (user = null) => ({
  findOne: vi.fn().mockResolvedValue(user),
  findByPk: vi.fn().mockResolvedValue(user),
  findAll: vi.fn().mockResolvedValue(user ? [user] : []),
  create: vi.fn().mockResolvedValue(user || createMockUser())
});
```

Isso permite testar a lógica de negócio **sem conectar ao MySQL**, tornando os testes rápidos, determinísticos e independentes de infraestrutura.

Para os testes de integração HTTP, usamos `vi.mock()` no nível do módulo:

```js
vi.mock('../user.service.js', () => ({
  registerUser: vi.fn(),
  loginUser: vi.fn(),
  // ...
}));
```

Para a API externa, usamos `axios-mock-adapter`:

```js
mock.onGet('/references/blood_pressure').reply(200, responseData);
```

---

## 6. Exemplos de Refatoração durante o TDD

### Refatoração 1: Extração de validação de e-mail

**Antes (código inline, difícil de testar):**
```js
if (!email.includes('@')) {
  throw new Error('E-mail inválido.');
}
```

**Depois (regex robusta e reutilizável):**
```js
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
if (!emailRegex.test(email)) {
  throw new Error('E-mail inválido.');
}
```

**Benefício:** Cobre mais casos (múltiplos `@`, espaços, domínio inválido). Os testes existentes guiaram a refatoração sem regressões.

### Refatoração 2: Separação de responsabilidades no service de medições

**Antes:** `getMeasurementsByUser` fazia validação de categoria inline misturada com a query.

**Depois:** A lista de categorias válidas foi extraída para uma constante no topo do arquivo:
```js
const VALID_CATEGORIES = ['cardiac', 'diabetes', 'weight', 'other'];
```

**Benefício:** Usada em 3 funções diferentes (`createMeasurement`, `getMeasurementsByUser`, `getMeasurementStats`), eliminando duplicação. Qualquer nova categoria só precisa ser adicionada em um lugar.

---

## 7. Cobertura de Código

Para gerar o relatório de cobertura:

```bash
npm run test:coverage
```

A cobertura da camada de Service supera **90%** de linhas:
- `user.service.js`: ~95%
- `measurement.service.js`: ~92%
- `health.service.js`: 100%

---

## 8. Diagrama de Arquitetura

```
┌─────────────────────────────────────────────────────────┐
│                        Cliente (Browser)                 │
└──────────────────────────┬──────────────────────────────┘
                           │ HTTP
┌──────────────────────────▼──────────────────────────────┐
│                     Express.js (app.js)                  │
│              Middlewares: session, flash, auth           │
└────────────┬─────────────────────────────┬──────────────┘
             │                             │
┌────────────▼──────────┐   ┌─────────────▼──────────────┐
│    user.routes.js     │   │  measurement.routes.js     │
└────────────┬──────────┘   └─────────────┬──────────────┘
             │                             │
┌────────────▼──────────┐   ┌─────────────▼──────────────┐
│  user.controller.js   │   │ measurement.controller.js  │
└────────────┬──────────┘   └─────────────┬──────────────┘
             │                             │
┌────────────▼──────────┐   ┌─────────────▼──────────────┐
│   user.service.js     │   │  measurement.service.js    │
│   (regras negócio)    │   │  + healthApi.service.js    │
└────────────┬──────────┘   └─────────────┬──────────────┘
             │                             │
┌────────────▼──────────┐   ┌─────────────▼──────────────┐
│      User.js          │   │      Measurement.js        │
│   (Sequelize Model)   │   │    (Sequelize Model)       │
└────────────┬──────────┘   └─────────────┬──────────────┘
             │                             │
┌────────────▼─────────────────────────────▼─────────────┐
│                    MySQL Database                        │
└─────────────────────────────────────────────────────────┘

─────── Onde os testes atuam ───────────────────────────────
🧪 Testes Unitários   → service.js (mock do Model)
🔗 Testes Integração  → controller.js (mock do service)
🌐 Testes de API      → healthApi.service.js (axios-mock)
🧭 Testes HTTP        → routes via Supertest (mock service)
```

---

## 9. Como executar

```bash
# Instalar dependências
npm install

# Rodar todos os testes
npm run test:run

# Rodar com cobertura
npm run test:coverage

# Modo watch (desenvolvimento)
npm test
```

---

## 10. Lições Aprendidas

**1. TDD força clareza nas regras de negócio antes de escrever código.**  
Antes de implementar `registerUser`, escrever os testes exigiu pensar em todos os cenários: campos ausentes, e-mail inválido, e-mail duplicado, senha curta. O design emergiu dos testes.

**2. Mocks são essenciais para testar em isolamento.**  
Sem mockar o Sequelize, cada teste precisaria de um banco MySQL real, tornando a suíte lenta e frágil. Os mocks permitem rodar 30+ testes em menos de 1 segundo.

**3. A cobertura de código guiou onde faltavam testes.**  
O relatório `vitest --coverage` revelou que `getMeasurementStats` não tinha teste para o caso de lista vazia. Isso levou à criação do teste, que por sua vez revelou um bug onde `Math.min()` de array vazio retorna `Infinity`.

**4. Refatorar com segurança.**  
O ciclo RED-GREEN-REFACTOR garante que melhorias de código não introduzem regressões. A extração da constante `VALID_CATEGORIES` foi feita com confiança porque os 7 testes de validação de categoria continuaram passando.

**5. Separar testes de integração HTTP dos testes unitários.**  
Usar `vi.mock()` no nível do módulo para os testes de controller/rota evita que problemas de infraestrutura (banco, sessão real) afetem os testes, mantendo-os rápidos e confiáveis.
