const VALID_CATEGORIES = ['cardiac', 'diabetes', 'weight', 'other'];

// ─── Create ───────────────────────────────────────────────────────────────────

export const createMeasurement = async (data, MeasurementModel) => {
  const { userId, category, type, value, unit, measuredAt, notes } = data;

  if (!userId || !category || !type || value === undefined || !unit || !measuredAt) {
    throw new Error('Todos os campos obrigatórios devem ser preenchidos.');
  }

  if (!VALID_CATEGORIES.includes(category)) {
    throw new Error('Categoria inválida. Use: cardiac, diabetes, weight ou other.');
  }

  if (typeof value !== 'number' || isNaN(value)) {
    throw new Error('O valor da medição deve ser numérico.');
  }

  if (value < 0) {
    throw new Error('O valor da medição não pode ser negativo.');
  }

  const measurement = await MeasurementModel.create({
    userId,
    category,
    type,
    value,
    unit,
    measuredAt: new Date(measuredAt),
    notes: notes || null
  });

  return measurement;
};

// ─── List by User ─────────────────────────────────────────────────────────────

export const getMeasurementsByUser = async (userId, filters, MeasurementModel) => {
  if (!userId) throw new Error('ID do usuário é obrigatório.');

  const where = { userId };

  if (filters?.category) {
    if (!VALID_CATEGORIES.includes(filters.category)) {
      throw new Error('Categoria inválida para filtro.');
    }
    where.category = filters.category;
  }

  const measurements = await MeasurementModel.findAll({
    where,
    order: [['measuredAt', 'DESC']]
  });

  return measurements;
};

// ─── Get by ID ────────────────────────────────────────────────────────────────

export const getMeasurementById = async (id, userId, MeasurementModel) => {
  if (!id) throw new Error('ID é obrigatório.');

  const measurement = await MeasurementModel.findOne({ where: { id, userId } });
  if (!measurement) throw new Error('Medição não encontrada.');

  return measurement;
};

// ─── Update ───────────────────────────────────────────────────────────────────

export const updateMeasurement = async (id, userId, data, MeasurementModel) => {
  const measurement = await MeasurementModel.findOne({ where: { id, userId } });
  if (!measurement) throw new Error('Medição não encontrada.');

  const { value, notes } = data;

  if (value !== undefined) {
    if (typeof value !== 'number' || isNaN(value)) {
      throw new Error('O valor da medição deve ser numérico.');
    }
    if (value < 0) {
      throw new Error('O valor da medição não pode ser negativo.');
    }
  }

  await measurement.update({ value: value ?? measurement.value, notes: notes ?? measurement.notes });
  return measurement;
};

// ─── Delete ───────────────────────────────────────────────────────────────────

export const deleteMeasurement = async (id, userId, MeasurementModel) => {
  const measurement = await MeasurementModel.findOne({ where: { id, userId } });
  if (!measurement) throw new Error('Medição não encontrada.');

  await measurement.destroy();
  return { success: true };
};

// ─── Statistics ───────────────────────────────────────────────────────────────

export const getMeasurementStats = async (userId, category, MeasurementModel) => {
  if (!userId) throw new Error('ID do usuário é obrigatório.');
  if (!category) throw new Error('Categoria é obrigatória para estatísticas.');

  const measurements = await MeasurementModel.findAll({
    where: { userId, category },
    order: [['measuredAt', 'ASC']]
  });

  if (measurements.length === 0) {
    return { count: 0, min: null, max: null, avg: null };
  }

  const values = measurements.map(m => m.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const avg = values.reduce((a, b) => a + b, 0) / values.length;

  return { count: measurements.length, min, max, avg: parseFloat(avg.toFixed(2)) };
};
