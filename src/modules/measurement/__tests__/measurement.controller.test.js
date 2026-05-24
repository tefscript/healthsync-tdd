import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../measurement.service.js', () => ({
  createMeasurement: vi.fn(),
  getMeasurementsByUser: vi.fn(),
  getMeasurementById: vi.fn(),
  updateMeasurement: vi.fn(),
  deleteMeasurement: vi.fn(),
  getMeasurementStats: vi.fn()
}));

vi.mock('../Measurement.js', () => ({ default: {} }));

import * as measurementService from '../measurement.service.js';
import * as measurementController from '../measurement.controller.js';

const SESSION_USER = { id: 1, name: 'João', role: 'user' };

describe('measurementController.index', () => {
  beforeEach(() => vi.clearAllMocks());

  it('deve renderizar lista de medições', async () => {
    measurementService.getMeasurementsByUser.mockResolvedValue([
      { id: 1, category: 'cardiac', value: 120 }
    ]);

    const req = mockReq({}, { user: SESSION_USER }, {}, { category: '' });
    const res = mockRes();

    await measurementController.index(req, res);

    expect(res.render).toHaveBeenCalledWith('measurements/index', expect.any(Object));
  });

  it('deve redirecionar para /dashboard em caso de erro', async () => {
    measurementService.getMeasurementsByUser.mockRejectedValue(new Error('Erro'));

    const req = mockReq({}, { user: SESSION_USER }, {}, {});
    const res = mockRes();

    await measurementController.index(req, res);

    expect(res.redirect).toHaveBeenCalledWith('/dashboard');
  });
});

describe('measurementController.create', () => {
  beforeEach(() => vi.clearAllMocks());

  it('deve criar medição e redirecionar para /measurements', async () => {
    measurementService.createMeasurement.mockResolvedValue({ id: 1 });

    const req = mockReq(
      { category: 'cardiac', type: 'Pressão', value: '120', unit: 'mmHg', measuredAt: '2024-01-01' },
      { user: SESSION_USER }
    );
    const res = mockRes();

    await measurementController.create(req, res);

    expect(res.redirect).toHaveBeenCalledWith('/measurements');
    expect(req.flash).toHaveBeenCalledWith('success', expect.any(String));
  });

  it('deve redirecionar para /measurements/new em caso de erro de validação', async () => {
    measurementService.createMeasurement.mockRejectedValue(new Error('Categoria inválida.'));

    const req = mockReq(
      { category: 'invalida', type: 'Pressão', value: '120', unit: 'mmHg', measuredAt: '2024-01-01' },
      { user: SESSION_USER }
    );
    const res = mockRes();

    await measurementController.create(req, res);

    expect(req.flash).toHaveBeenCalledWith('error', 'Categoria inválida.');
    expect(res.redirect).toHaveBeenCalledWith('/measurements/new');
  });
});

describe('measurementController.show', () => {
  beforeEach(() => vi.clearAllMocks());

  it('deve renderizar detalhes da medição', async () => {
    measurementService.getMeasurementById.mockResolvedValue({ id: 1, value: 120 });

    const req = mockReq({}, { user: SESSION_USER }, { id: '1' });
    const res = mockRes();

    await measurementController.show(req, res);

    expect(res.render).toHaveBeenCalledWith('measurements/show', expect.any(Object));
  });

  it('deve redirecionar para /measurements se medição não encontrada', async () => {
    measurementService.getMeasurementById.mockRejectedValue(new Error('Medição não encontrada.'));

    const req = mockReq({}, { user: SESSION_USER }, { id: '999' });
    const res = mockRes();

    await measurementController.show(req, res);

    expect(res.redirect).toHaveBeenCalledWith('/measurements');
  });
});

describe('measurementController.destroy', () => {
  beforeEach(() => vi.clearAllMocks());

  it('deve deletar medição e redirecionar', async () => {
    measurementService.deleteMeasurement.mockResolvedValue({ success: true });

    const req = mockReq({}, { user: SESSION_USER }, { id: '1' });
    const res = mockRes();

    await measurementController.destroy(req, res);

    expect(res.redirect).toHaveBeenCalledWith('/measurements');
    expect(req.flash).toHaveBeenCalledWith('success', expect.any(String));
  });

  it('deve redirecionar com erro se medição não existir', async () => {
    measurementService.deleteMeasurement.mockRejectedValue(new Error('Medição não encontrada.'));

    const req = mockReq({}, { user: SESSION_USER }, { id: '999' });
    const res = mockRes();

    await measurementController.destroy(req, res);

    expect(req.flash).toHaveBeenCalledWith('error', 'Medição não encontrada.');
  });
});

describe('measurementController.stats', () => {
  beforeEach(() => vi.clearAllMocks());

  it('deve renderizar estatísticas de medições', async () => {
    measurementService.getMeasurementStats.mockResolvedValue({ count: 3, min: 100, max: 140, avg: 120 });

    const req = mockReq({}, { user: SESSION_USER }, {}, { category: 'cardiac' });
    const res = mockRes();

    await measurementController.stats(req, res);

    expect(res.render).toHaveBeenCalledWith('measurements/stats', expect.any(Object));
  });
});
