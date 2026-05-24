import { describe, it, expect } from 'vitest';
import { getHealth } from '../health.service.js';

describe('Health Service', () => {
  it('deve retornar status OK quando o serviço está saudável', () => {
    const result = getHealth();
    expect(result.status).toBe('OK');
    expect(result.message).toContain('saudável');
    expect(result).toHaveProperty('timestamp');
  });

  it('deve retornar uma versão no objeto de saúde', () => {
    const result = getHealth();
    expect(result).toHaveProperty('version', '1.0.0');
  });

  it('deve retornar timestamp no formato ISO 8601', () => {
    const result = getHealth();
    expect(() => new Date(result.timestamp)).not.toThrow();
    expect(result.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });
});
