import * as measurementService from './measurement.service.js';
import Measurement from './Measurement.js';

// GET /measurements
export const index = async (req, res) => {
  try {
    const filters = { category: req.query.category };
    const measurements = await measurementService.getMeasurementsByUser(
      req.session.user.id,
      filters,
      Measurement
    );
    res.render('measurements/index', { title: 'Minhas Medições', measurements });
  } catch (err) {
    req.flash('error', err.message);
    res.redirect('/dashboard');
  }
};

// GET /measurements/new
export const showNew = (req, res) => {
  res.render('measurements/new', { title: 'Nova Medição' });
};

// POST /measurements
export const create = async (req, res) => {
  try {
    const data = {
      ...req.body,
      userId: req.session.user.id,
      value: parseFloat(req.body.value)
    };
    await measurementService.createMeasurement(data, Measurement);
    req.flash('success', 'Medição registrada com sucesso!');
    res.redirect('/measurements');
  } catch (err) {
    req.flash('error', err.message);
    res.redirect('/measurements/new');
  }
};

// GET /measurements/:id
export const show = async (req, res) => {
  try {
    const measurement = await measurementService.getMeasurementById(
      req.params.id,
      req.session.user.id,
      Measurement
    );
    res.render('measurements/show', { title: 'Detalhes da Medição', measurement });
  } catch (err) {
    req.flash('error', err.message);
    res.redirect('/measurements');
  }
};

// POST /measurements/:id/update
export const update = async (req, res) => {
  try {
    const data = { value: parseFloat(req.body.value), notes: req.body.notes };
    await measurementService.updateMeasurement(req.params.id, req.session.user.id, data, Measurement);
    req.flash('success', 'Medição atualizada!');
    res.redirect('/measurements');
  } catch (err) {
    req.flash('error', err.message);
    res.redirect('/measurements');
  }
};

// POST /measurements/:id/delete
export const destroy = async (req, res) => {
  try {
    await measurementService.deleteMeasurement(req.params.id, req.session.user.id, Measurement);
    req.flash('success', 'Medição removida.');
    res.redirect('/measurements');
  } catch (err) {
    req.flash('error', err.message);
    res.redirect('/measurements');
  }
};

// GET /measurements/stats
export const stats = async (req, res) => {
  try {
    const category = req.query.category || 'cardiac';
    const data = await measurementService.getMeasurementStats(
      req.session.user.id,
      category,
      Measurement
    );
    res.render('measurements/stats', { title: 'Estatísticas', stats: data, category });
  } catch (err) {
    req.flash('error', err.message);
    res.redirect('/measurements');
  }
};
