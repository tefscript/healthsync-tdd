export const getHealth = () => ({
  status: 'OK',
  message: 'HealthSync está saudável e pronto para TDD',
  timestamp: new Date().toISOString(),
  version: '1.0.0'
});
