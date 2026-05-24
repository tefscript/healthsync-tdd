import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import MockAdapter from 'axios-mock-adapter';
import apiClient, {
  fetchReferenceValues,
  analyzeMeasurement,
  fetchHealthRecommendations,
  checkExternalApiStatus
} from '../healthApi.service.js';

// ─── Setup do Mock da API ─────────────────────────────────────────────────────

let mock;

beforeEach(() => {
  mock = new MockAdapter(apiClient);
});

afterEach(() => {
  mock.restore();
});

// ─── fetchReferenceValues ─────────────────────────────────────────────────────

describe('fetchReferenceValues', () => {
  it('deve retornar valores de referência para pressão arterial', async () => {
    const responseData = {
      type: 'blood_pressure',
      normalRange: { min: 90, max: 120 },
      unit: 'mmHg',
      description: 'Pressão arterial sistólica normal'
    };
    mock.onGet('/references/blood_pressure').reply(200, responseData);

    const result = await fetchReferenceValues('blood_pressure');

    expect(result).toHaveProperty('type', 'blood_pressure');
    expect(result).toHaveProperty('normalRange');
    expect(result.normalRange.min).toBe(90);
    expect(result.normalRange.max).toBe(120);
  });

  it('deve lançar erro quando tipo de medição não for encontrado na API', async () => {
    mock.onGet('/references/invalido').reply(404, { message: 'Not Found' });

    await expect(fetchReferenceValues('invalido')).rejects.toThrow();
  });

  it('deve lançar erro quando a API estiver indisponível', async () => {
    mock.onGet('/references/blood_pressure').networkError();

    await expect(fetchReferenceValues('blood_pressure')).rejects.toThrow();
  });
});

// ─── analyzeMeasurement ───────────────────────────────────────────────────────

describe('analyzeMeasurement', () => {
  it('deve retornar análise de medição normal', async () => {
    const measurementData = { type: 'blood_pressure', value: 115, unit: 'mmHg' };
    const responseData = {
      status: 'normal',
      message: 'Pressão arterial dentro dos valores normais.',
      recommendation: 'Continue monitorando regularmente.'
    };
    mock.onPost('/analyze').reply(200, responseData);

    const result = await analyzeMeasurement(measurementData);

    expect(result).toHaveProperty('status', 'normal');
    expect(result).toHaveProperty('recommendation');
  });

  it('deve retornar alerta para medição fora do normal', async () => {
    const measurementData = { type: 'blood_pressure', value: 180, unit: 'mmHg' };
    const responseData = {
      status: 'alert',
      message: 'Pressão arterial elevada. Procure um médico.',
      recommendation: 'Consulte um cardiologista.'
    };
    mock.onPost('/analyze').reply(200, responseData);

    const result = await analyzeMeasurement(measurementData);

    expect(result.status).toBe('alert');
    expect(result.message).toContain('elevada');
  });

  it('deve lançar erro se a API retornar status 500', async () => {
    mock.onPost('/analyze').reply(500, { error: 'Internal Server Error' });

    await expect(analyzeMeasurement({ type: 'blood_pressure', value: 120 })).rejects.toThrow();
  });
});

// ─── fetchHealthRecommendations ───────────────────────────────────────────────

describe('fetchHealthRecommendations', () => {
  it('deve retornar recomendações de saúde para o usuário', async () => {
    const responseData = {
      userId: 1,
      category: 'cardiac',
      recommendations: [
        'Praticar 30 minutos de exercício diariamente',
        'Reduzir consumo de sal',
        'Monitorar pressão 2x por dia'
      ]
    };
    mock.onGet('/recommendations').reply(200, responseData);

    const result = await fetchHealthRecommendations(1, 'cardiac');

    expect(result).toHaveProperty('recommendations');
    expect(Array.isArray(result.recommendations)).toBe(true);
    expect(result.recommendations.length).toBeGreaterThan(0);
  });

  it('deve retornar lista vazia se não houver recomendações', async () => {
    mock.onGet('/recommendations').reply(200, { userId: 1, category: 'other', recommendations: [] });

    const result = await fetchHealthRecommendations(1, 'other');
    expect(result.recommendations).toHaveLength(0);
  });
});

// ─── checkExternalApiStatus ───────────────────────────────────────────────────

describe('checkExternalApiStatus', () => {
  it('deve retornar status online quando a API externa está disponível', async () => {
    mock.onGet('/ping').reply(200, { status: 'online', latency: 42 });

    const result = await checkExternalApiStatus();

    expect(result).toHaveProperty('status', 'online');
  });

  it('deve lançar erro quando a API externa está offline (timeout)', async () => {
    mock.onGet('/ping').timeout();

    await expect(checkExternalApiStatus()).rejects.toThrow();
  });
});
