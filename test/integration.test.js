import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import session from 'express-session';
import cookieParser from 'cookie-parser';
import flash from 'connect-flash';

// ─── Mock dos módulos antes de qualquer import dos controllers ─────────────────

vi.mock('../../src/modules/user/User.js', () => ({ default: {} }));
vi.mock('../../src/modules/user/user.service.js', () => ({
  registerUser: vi.fn(),
  loginUser: vi.fn(),
  getUserById: vi.fn(),
  updateUser: vi.fn(),
  changePassword: vi.fn(),
  listUsers: vi.fn(),
  setUserStatus: vi.fn()
}));

vi.mock('../../src/modules/measurement/Measurement.js', () => ({ default: {} }));
vi.mock('../../src/modules/measurement/measurement.service.js', () => ({
  createMeasurement: vi.fn(),
  getMeasurementsByUser: vi.fn(),
  getMeasurementById: vi.fn(),
  updateMeasurement: vi.fn(),
  deleteMeasurement: vi.fn(),
  getMeasurementStats: vi.fn()
}));

import * as userService from '../../src/modules/user/user.service.js';
import * as measurementService from '../../src/modules/measurement/measurement.service.js';

// ─── App de teste ─────────────────────────────────────────────────────────────

const buildApp = async () => {
  const app = express();
  app.use(express.json());
  app.use(express.urlencoded({ extended: false }));
  app.use(cookieParser());
  app.use(session({ secret: 'test-secret', resave: false, saveUninitialized: false }));
  app.use(flash());
  app.use((req, res, next) => {
    res.locals.messages = req.flash();
    res.locals.user = req.session?.user || null;
    next();
  });

  // Middleware para injetar sessão nos testes
  app.use((req, res, next) => {
    if (req.headers['x-test-user']) {
      req.session.user = JSON.parse(req.headers['x-test-user']);
    }
    next();
  });

  // Rotas simples que chamam o service (sem EJS)
  app.post('/register', async (req, res) => {
    try {
      await userService.registerUser(req.body, {});
      res.redirect('/login');
    } catch (err) {
      res.redirect('/register');
    }
  });

  app.post('/login', async (req, res) => {
    try {
      const user = await userService.loginUser(req.body.email, req.body.password, {});
      req.session.user = user;
      res.redirect('/dashboard');
    } catch (err) {
      res.redirect('/login');
    }
  });

  app.post('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/');
  });

  app.get('/profile', async (req, res) => {
    if (!req.session.user) return res.status(401).json({ error: 'Não autenticado' });
    try {
      const user = await userService.getUserById(req.session.user.id, {});
      res.json(user);
    } catch (err) {
      res.status(404).json({ error: err.message });
    }
  });

  app.get('/measurements', async (req, res) => {
    if (!req.session.user) return res.status(401).json({ error: 'Não autenticado' });
    try {
      const items = await measurementService.getMeasurementsByUser(req.session.user.id, {}, {});
      res.json(items);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/measurements', async (req, res) => {
    if (!req.session.user) return res.status(401).json({ error: 'Não autenticado' });
    try {
      const item = await measurementService.createMeasurement(
        { ...req.body, userId: req.session.user.id, value: parseFloat(req.body.value) },
        {}
      );
      res.status(201).json(item);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  app.delete('/measurements/:id', async (req, res) => {
    if (!req.session.user) return res.status(401).json({ error: 'Não autenticado' });
    try {
      await measurementService.deleteMeasurement(req.params.id, req.session.user.id, {});
      res.json({ success: true });
    } catch (err) {
      res.status(404).json({ error: err.message });
    }
  });

  app.get('/measurements/stats', async (req, res) => {
    if (!req.session.user) return res.status(401).json({ error: 'Não autenticado' });
    try {
      const data = await measurementService.getMeasurementStats(
        req.session.user.id,
        req.query.category || 'cardiac',
        {}
      );
      res.json(data);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  return app;
};

// ─── Testes HTTP ──────────────────────────────────────────────────────────────

const AUTH_HEADER = { 'x-test-user': JSON.stringify({ id: 1, name: 'João', role: 'user' }) };

describe('POST /register', () => {
  beforeEach(() => vi.clearAllMocks());

  it('deve redirecionar para /login após cadastro bem-sucedido', async () => {
    userService.registerUser.mockResolvedValue({ id: 1 });
    const app = await buildApp();
    const res = await request(app).post('/register').send({
      name: 'João',
      email: 'joao@email.com',
      password: 'senha123'
    });
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/login');
  });

  it('deve redirecionar para /register em caso de erro', async () => {
    userService.registerUser.mockRejectedValue(new Error('E-mail já cadastrado.'));
    const app = await buildApp();
    const res = await request(app).post('/register').send({
      name: 'João',
      email: 'existente@email.com',
      password: 'senha123'
    });
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/register');
  });
});

describe('POST /login', () => {
  beforeEach(() => vi.clearAllMocks());

  it('deve redirecionar para /dashboard com credenciais válidas', async () => {
    userService.loginUser.mockResolvedValue({ id: 1, name: 'João', role: 'user' });
    const app = await buildApp();
    const res = await request(app).post('/login').send({
      email: 'joao@email.com',
      password: 'senha123'
    });
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/dashboard');
  });

  it('deve redirecionar para /login com credenciais inválidas', async () => {
    userService.loginUser.mockRejectedValue(new Error('Credenciais inválidas.'));
    const app = await buildApp();
    const res = await request(app).post('/login').send({
      email: 'joao@email.com',
      password: 'errada'
    });
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/login');
  });
});

describe('POST /logout', () => {
  it('deve redirecionar para / após logout', async () => {
    const app = await buildApp();
    const res = await request(app).post('/logout');
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/');
  });
});

describe('GET /profile', () => {
  beforeEach(() => vi.clearAllMocks());

  it('deve retornar 401 se não autenticado', async () => {
    const app = await buildApp();
    const res = await request(app).get('/profile');
    expect(res.status).toBe(401);
  });

  it('deve retornar dados do perfil com usuário autenticado', async () => {
    userService.getUserById.mockResolvedValue({ id: 1, name: 'João', email: 'joao@email.com' });
    const app = await buildApp();
    const res = await request(app).get('/profile').set(AUTH_HEADER);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('name', 'João');
  });
});

describe('GET /measurements', () => {
  beforeEach(() => vi.clearAllMocks());

  it('deve retornar 401 se não autenticado', async () => {
    const app = await buildApp();
    const res = await request(app).get('/measurements');
    expect(res.status).toBe(401);
  });

  it('deve retornar lista de medições para usuário autenticado', async () => {
    measurementService.getMeasurementsByUser.mockResolvedValue([
      { id: 1, category: 'cardiac', value: 120 }
    ]);
    const app = await buildApp();
    const res = await request(app).get('/measurements').set(AUTH_HEADER);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});

describe('POST /measurements', () => {
  beforeEach(() => vi.clearAllMocks());

  it('deve criar medição e retornar 201', async () => {
    measurementService.createMeasurement.mockResolvedValue({ id: 1, category: 'cardiac', value: 120 });
    const app = await buildApp();
    const res = await request(app)
      .post('/measurements')
      .set(AUTH_HEADER)
      .send({ category: 'cardiac', type: 'Pressão', value: '120', unit: 'mmHg', measuredAt: '2024-01-01' });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('id');
  });

  it('deve retornar 400 com dados inválidos', async () => {
    measurementService.createMeasurement.mockRejectedValue(new Error('Categoria inválida.'));
    const app = await buildApp();
    const res = await request(app)
      .post('/measurements')
      .set(AUTH_HEADER)
      .send({ category: 'invalida', value: '120' });
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });
});

describe('DELETE /measurements/:id', () => {
  beforeEach(() => vi.clearAllMocks());

  it('deve deletar medição e retornar sucesso', async () => {
    measurementService.deleteMeasurement.mockResolvedValue({ success: true });
    const app = await buildApp();
    const res = await request(app).delete('/measurements/1').set(AUTH_HEADER);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('success', true);
  });

  it('deve retornar 404 se medição não existir', async () => {
    measurementService.deleteMeasurement.mockRejectedValue(new Error('Medição não encontrada.'));
    const app = await buildApp();
    const res = await request(app).delete('/measurements/999').set(AUTH_HEADER);
    expect(res.status).toBe(404);
  });
});

describe('GET /measurements/stats', () => {
  beforeEach(() => vi.clearAllMocks());

  it('deve retornar estatísticas de medições', async () => {
    measurementService.getMeasurementStats.mockResolvedValue({ count: 3, min: 100, max: 140, avg: 120 });
    const app = await buildApp();
    const res = await request(app).get('/measurements/stats?category=cardiac').set(AUTH_HEADER);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('avg', 120);
  });
});
