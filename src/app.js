import express from 'express';
import path from 'path';
import cookieParser from 'cookie-parser';
import logger from 'morgan';
import session from 'express-session';
import flash from 'connect-flash';
import expressLayouts from 'express-ejs-layouts';

import sequelize from './config/database.js';
import './modules/index.js'; // registra todos os modelos e associações

import healthRoutes from './modules/health/health.routes.js';
import userRoutes from './modules/user/user.routes.js';
import measurementRoutes from './modules/measurement/measurement.routes.js';

const app = express();

app.set('views', path.join(process.cwd(), 'src/views/pages'));
app.set('layout', path.join(process.cwd(), 'src/views/layouts/main'));
app.use(expressLayouts);
app.set('view engine', 'ejs');

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(process.cwd(), 'src/public')));

app.use(session({
  secret: process.env.SESSION_SECRET || 'healthsync-secret-key',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 24 }
}));
app.use(flash());
app.use((req, res, next) => {
  res.locals.messages = req.flash();
  res.locals.user = req.session.user || null;
  res.locals.title = 'HealthSync';
  next();
});

// Sincroniza o banco SQLite na inicialização
await sequelize.sync({ force: false });

app.get('/', (req, res) => res.render('index', { title: 'HealthSync' }));
app.get('/dashboard', (req, res) => {
  if (!req.session.user) return res.redirect('/login');
  res.render('dashboard', { title: 'Dashboard' });
});

app.use('/', healthRoutes);
app.use('/', userRoutes);
app.use('/measurements', measurementRoutes);

app.use((req, res) => res.status(404).render('error'));

export default app;
