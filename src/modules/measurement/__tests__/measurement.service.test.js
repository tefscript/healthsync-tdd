import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  createMeasurement,
  getMeasurementsByUser,
  getMeasurementById,
  updateMeasurement,
  deleteMeasurement,
  getMeasurementStats
} from '../measurement.service.js';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const createMockMeasurement = (overrides = {}) => ({
  id: 1,
  userId: 1,
  category: 'cardiac',
  type: 'Pressão Arterial',
  value: 120,
  unit: 'mmHg',
  measuredAt: new Date('2024-01-15T10:00:00Z'),
  notes: 'Normal',
  update: vi.fn().mockResolvedValue(true),
  destroy: vi.fn().mockResolvedValue(true),
  ...overrides
});

const createMockModel = (measurement = null) => ({
  findOne: vi.fn().mockResolvedValue(measurement),
  findByPk: vi.fn().mockResolvedValue(measurement),
  findAll: vi.fn().mockResolvedValue(measurement ? [measurement] : []),
  create: vi.fn().mockResolvedValue(measurement || createMockMeasurement())
});

const validData = {
  userId: 1,
  category: 'cardiac',
  type: 'Pressão Arterial',
  value: 120,
  unit: 'mmHg',
  measuredAt: '2024-01-15T10:00:00Z'
};

// ─── createMeasurement ────────────────────────────────────────────────────────

describe('createMeasurement', () => {
  it('deve criar medição com dados válidos', async () => {
    const mockModel = createMockModel();
    mockModel.create.mockResolvedValue(createMockMeasurement());

    const result = await createMeasurement(validData, mockModel);
    expect(result).toHaveProperty('id');
    expect(mockModel.create).toHaveBeenCalledOnce();
  });

  it('deve lançar erro se campos obrigatórios estiverem ausentes', async () => {
    const mockModel = createMockModel();
    await expect(
      createMeasurement({ userId: 1, category: 'cardiac' }, mockModel)
    ).rejects.toThrow('Todos os campos obrigatórios devem ser preenchidos.');
  });

  it('deve lançar erro para categoria inválida', async () => {
    const mockModel = createMockModel();
    await expect(
      createMeasurement({ ...validData, category: 'invalida' }, mockModel)
    ).rejects.toThrow('Categoria inválida.');
  });

  it('deve lançar erro se o valor não for numérico', async () => {
    const mockModel = createMockModel();
    await expect(
      createMeasurement({ ...validData, value: 'abc' }, mockModel)
    ).rejects.toThrow('O valor da medição deve ser numérico.');
  });

  it('deve lançar erro se o valor for negativo', async () => {
    const mockModel = createMockModel();
    await expect(
      createMeasurement({ ...validData, value: -5 }, mockModel)
    ).rejects.toThrow('O valor da medição não pode ser negativo.');
  });

  it('deve aceitar todas as categorias válidas', async () => {
    const categories = ['cardiac', 'diabetes', 'weight', 'other'];
    for (const category of categories) {
      const mockModel = createMockModel();
      mockModel.create.mockResolvedValue(createMockMeasurement({ category }));
      await expect(
        createMeasurement({ ...validData, category }, mockModel)
      ).resolves.toBeDefined();
    }
  });

  it('deve permitir criar medição sem notas (campo opcional)', async () => {
    const mockModel = createMockModel();
    const dataWithoutNotes = { ...validData };
    delete dataWithoutNotes.notes;

    const result = await createMeasurement(dataWithoutNotes, mockModel);
    expect(result).toBeDefined();
  });
});

// ─── getMeasurementsByUser ────────────────────────────────────────────────────

describe('getMeasurementsByUser', () => {
  it('deve retornar medições do usuário', async () => {
    const mockMeasurement = createMockMeasurement();
    const mockModel = createMockModel(mockMeasurement);
    mockModel.findAll.mockResolvedValue([mockMeasurement]);

    const result = await getMeasurementsByUser(1, {}, mockModel);
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBe(1);
  });

  it('deve filtrar por categoria quando informada', async () => {
    const mockModel = createMockModel();
    mockModel.findAll.mockResolvedValue([]);

    await getMeasurementsByUser(1, { category: 'cardiac' }, mockModel);
    expect(mockModel.findAll).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ category: 'cardiac' })
      })
    );
  });

  it('deve lançar erro se userId não for fornecido', async () => {
    const mockModel = createMockModel();
    await expect(getMeasurementsByUser(null, {}, mockModel)).rejects.toThrow(
      'ID do usuário é obrigatório.'
    );
  });

  it('deve lançar erro para categoria de filtro inválida', async () => {
    const mockModel = createMockModel();
    await expect(
      getMeasurementsByUser(1, { category: 'invalida' }, mockModel)
    ).rejects.toThrow('Categoria inválida para filtro.');
  });

  it('não deve adicionar category ao where quando filtro não é passado', async () => {
    const mockModel = createMockModel();
    mockModel.findAll.mockResolvedValue([]);
    await getMeasurementsByUser(1, {}, mockModel);
    const callArgs = mockModel.findAll.mock.calls[0][0];
    expect(callArgs.where).not.toHaveProperty('category');
  });

  it('deve retornar lista vazia quando usuário não tem medições', async () => {
    const mockModel = createMockModel();
    mockModel.findAll.mockResolvedValue([]);
    const result = await getMeasurementsByUser(42, {}, mockModel);
    expect(result).toEqual([]);
  });
});

// ─── getMeasurementById ───────────────────────────────────────────────────────

describe('getMeasurementById', () => {
  it('deve retornar a medição quando encontrada', async () => {
    const mockMeasurement = createMockMeasurement();
    const mockModel = createMockModel(mockMeasurement);
    mockModel.findOne.mockResolvedValue(mockMeasurement);

    const result = await getMeasurementById(1, 1, mockModel);
    expect(result).toHaveProperty('id', 1);
  });

  it('deve lançar erro se medição não for encontrada', async () => {
    const mockModel = createMockModel(null);
    mockModel.findOne.mockResolvedValue(null);

    await expect(getMeasurementById(999, 1, mockModel)).rejects.toThrow('Medição não encontrada.');
  });

  it('deve lançar erro se ID não for fornecido', async () => {
    const mockModel = createMockModel();
    await expect(getMeasurementById(null, 1, mockModel)).rejects.toThrow('ID é obrigatório.');
  });
});

// ─── updateMeasurement ────────────────────────────────────────────────────────

describe('updateMeasurement', () => {
  it('deve atualizar o valor da medição com sucesso', async () => {
    const mockMeasurement = createMockMeasurement();
    const mockModel = createMockModel(mockMeasurement);
    mockModel.findOne.mockResolvedValue(mockMeasurement);

    const result = await updateMeasurement(1, 1, { value: 130 }, mockModel);
    expect(mockMeasurement.update).toHaveBeenCalled();
  });

  it('deve lançar erro se valor de atualização for negativo', async () => {
    const mockMeasurement = createMockMeasurement();
    const mockModel = createMockModel(mockMeasurement);
    mockModel.findOne.mockResolvedValue(mockMeasurement);

    await expect(updateMeasurement(1, 1, { value: -10 }, mockModel)).rejects.toThrow(
      'O valor da medição não pode ser negativo.'
    );
  });

  it('deve lançar erro se medição não for encontrada', async () => {
    const mockModel = createMockModel(null);
    mockModel.findOne.mockResolvedValue(null);

    await expect(updateMeasurement(999, 1, { value: 100 }, mockModel)).rejects.toThrow(
      'Medição não encontrada.'
    );
  });

  it('deve aceitar value igual a 0 (zero é válido)', async () => {
    const mockMeasurement = createMockMeasurement();
    const mockModel = createMockModel(mockMeasurement);
    mockModel.findOne.mockResolvedValue(mockMeasurement);
    await expect(updateMeasurement(1, 1, { value: 0 }, mockModel)).resolves.toBeDefined();
    expect(mockMeasurement.update).toHaveBeenCalledWith(expect.objectContaining({ value: 0 }));
  });

  it('deve lançar erro se value de update não for numérico', async () => {
    const mockMeasurement = createMockMeasurement();
    const mockModel = createMockModel(mockMeasurement);
    mockModel.findOne.mockResolvedValue(mockMeasurement);
    await expect(updateMeasurement(1, 1, { value: 'abc' }, mockModel)).rejects.toThrow(
      'O valor da medição deve ser numérico.'
    );
  });

  it('deve atualizar apenas as notes sem alterar o value', async () => {
    const mockMeasurement = createMockMeasurement({ value: 120 });
    const mockModel = createMockModel(mockMeasurement);
    mockModel.findOne.mockResolvedValue(mockMeasurement);
    const result = await updateMeasurement(1, 1, { notes: 'Nova observação' }, mockModel);
    expect(mockMeasurement.update).toHaveBeenCalledWith(
      expect.objectContaining({ notes: 'Nova observação' })
    );
  });
});

// ─── deleteMeasurement ────────────────────────────────────────────────────────

describe('deleteMeasurement', () => {
  it('deve deletar medição com sucesso', async () => {
    const mockMeasurement = createMockMeasurement();
    const mockModel = createMockModel(mockMeasurement);
    mockModel.findOne.mockResolvedValue(mockMeasurement);

    const result = await deleteMeasurement(1, 1, mockModel);
    expect(result).toEqual({ success: true });
    expect(mockMeasurement.destroy).toHaveBeenCalled();
  });

  it('deve lançar erro se medição não existir', async () => {
    const mockModel = createMockModel(null);
    mockModel.findOne.mockResolvedValue(null);

    await expect(deleteMeasurement(999, 1, mockModel)).rejects.toThrow('Medição não encontrada.');
  });
});

// ─── getMeasurementStats ──────────────────────────────────────────────────────

describe('getMeasurementStats', () => {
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

  it('deve retornar avg correto com decimais arredondados', async () => {
    const measurements = [
      createMockMeasurement({ value: 100 }),
      createMockMeasurement({ value: 101 }),
    ];
    const mockModel = createMockModel();
    mockModel.findAll.mockResolvedValue(measurements);
    const result = await getMeasurementStats(1, 'cardiac', mockModel);
    expect(result.avg).toBe(100.50);
    expect(result.min).toBe(100);
    expect(result.max).toBe(101);
    expect(result.count).toBe(2);
  });

  it('deve retornar count 1 com uma única medição', async () => {
    const mockModel = createMockModel();
    mockModel.findAll.mockResolvedValue([createMockMeasurement({ value: 75 })]);
    const result = await getMeasurementStats(1, 'weight', mockModel);
    expect(result.count).toBe(1);
    expect(result.min).toBe(75);
    expect(result.max).toBe(75);
    expect(result.avg).toBe(75);
  });

  it('deve retornar zeros/nulls quando não há medições', async () => {
    const mockModel = createMockModel();
    mockModel.findAll.mockResolvedValue([]);

    const result = await getMeasurementStats(1, 'cardiac', mockModel);
    expect(result.count).toBe(0);
    expect(result.min).toBeNull();
    expect(result.max).toBeNull();
    expect(result.avg).toBeNull();
  });

  it('deve lançar erro se userId não for fornecido', async () => {
    const mockModel = createMockModel();
    await expect(getMeasurementStats(null, 'cardiac', mockModel)).rejects.toThrow(
      'ID do usuário é obrigatório.'
    );
  });

  it('deve lançar erro se categoria não for fornecida', async () => {
    const mockModel = createMockModel();
    await expect(getMeasurementStats(1, null, mockModel)).rejects.toThrow(
      'Categoria é obrigatória para estatísticas.'
    );
  });
});
