import 'dotenv/config';

const PORT = process.env.PORT || 3000;

const { default: app } = await import('./app.js');

app.listen(PORT, () => {
  console.log(`HealthSync rodando em http://localhost:${PORT}`);
  console.log(`DB: SQLite em memória (sem config)`);
});
