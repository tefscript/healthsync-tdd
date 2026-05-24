import axios from 'axios';

const BASE_URL = process.env.HEALTH_API_URL || 'https://api.healthdata.example.com/v1';

const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 5000,
  headers: { 'Content-Type': 'application/json' }
});

// ─── Buscar referências de valores normais por tipo de medição ────────────────

export const fetchReferenceValues = async (measurementType) => {
  const response = await apiClient.get(`/references/${measurementType}`);
  return response.data;
};

// ─── Enviar medição para análise externa ──────────────────────────────────────

export const analyzeMeasurement = async (measurementData) => {
  const response = await apiClient.post('/analyze', measurementData);
  return response.data;
};

// ─── Buscar recomendações de saúde ────────────────────────────────────────────

export const fetchHealthRecommendations = async (userId, category) => {
  const response = await apiClient.get(`/recommendations`, {
    params: { userId, category }
  });
  return response.data;
};

// ─── Verificar status da API externa ─────────────────────────────────────────

export const checkExternalApiStatus = async () => {
  const response = await apiClient.get('/ping');
  return response.data;
};

export default apiClient;
