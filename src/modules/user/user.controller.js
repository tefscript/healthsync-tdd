import * as userService from './user.service.js';
import User from './User.js';

// GET /register
export const showRegister = (req, res) => {
  res.render('register', { title: 'Criar Conta' });
};

// POST /register
export const register = async (req, res) => {
  try {
    await userService.registerUser(req.body, User);
    req.flash('success', 'Conta criada com sucesso! Faça login.');
    res.redirect('/login');
  } catch (err) {
    req.flash('error', err.message);
    res.redirect('/register');
  }
};

// GET /login
export const showLogin = (req, res) => {
  res.render('login', { title: 'Entrar' });
};

// POST /login
export const login = async (req, res) => {
  try {
    const user = await userService.loginUser(req.body.email, req.body.password, User);
    req.session.user = user;
    req.flash('success', `Bem-vindo, ${user.name}!`);
    res.redirect('/dashboard');
  } catch (err) {
    req.flash('error', err.message);
    res.redirect('/login');
  }
};

// POST /logout
export const logout = (req, res) => {
  req.session.destroy();
  res.redirect('/');
};

// GET /profile
export const showProfile = async (req, res) => {
  try {
    const user = await userService.getUserById(req.session.user.id, User);
    res.render('profile', { title: 'Meu Perfil', profileUser: user });
  } catch (err) {
    req.flash('error', err.message);
    res.redirect('/dashboard');
  }
};

// POST /profile
export const updateProfile = async (req, res) => {
  try {
    const updated = await userService.updateUser(req.session.user.id, req.body, User);
    req.session.user.name = updated.name;
    req.flash('success', 'Perfil atualizado com sucesso!');
    res.redirect('/profile');
  } catch (err) {
    req.flash('error', err.message);
    res.redirect('/profile');
  }
};

// POST /profile/password
export const updatePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    await userService.changePassword(req.session.user.id, currentPassword, newPassword, User);
    req.flash('success', 'Senha alterada com sucesso!');
    res.redirect('/profile');
  } catch (err) {
    req.flash('error', err.message);
    res.redirect('/profile');
  }
};

// GET /admin/users
export const listUsers = async (req, res) => {
  try {
    const users = await userService.listUsers(User);
    res.render('admin/users', { title: 'Gerenciar Usuários', users });
  } catch (err) {
    req.flash('error', err.message);
    res.redirect('/dashboard');
  }
};

// POST /admin/users/:id/status
export const setStatus = async (req, res) => {
  try {
    await userService.setUserStatus(req.params.id, req.body.status, User);
    req.flash('success', 'Status atualizado.');
    res.redirect('/admin/users');
  } catch (err) {
    req.flash('error', err.message);
    res.redirect('/admin/users');
  }
};
