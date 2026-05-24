import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock do user.service ANTES de importar o controller
vi.mock('../user.service.js', () => ({
  registerUser: vi.fn(),
  loginUser: vi.fn(),
  getUserById: vi.fn(),
  updateUser: vi.fn(),
  changePassword: vi.fn(),
  listUsers: vi.fn(),
  setUserStatus: vi.fn()
}));

vi.mock('../User.js', () => ({ default: {} }));

import * as userService from '../user.service.js';
import * as userController from '../user.controller.js';

// ─── register ─────────────────────────────────────────────────────────────────

describe('userController.register', () => {
  beforeEach(() => vi.clearAllMocks());

  it('deve redirecionar para /login após cadastro bem-sucedido', async () => {
    userService.registerUser.mockResolvedValue({ id: 1, name: 'João', email: 'joao@email.com', role: 'user' });

    const req = mockReq({ name: 'João', email: 'joao@email.com', password: 'senha123' });
    const res = mockRes();

    await userController.register(req, res);

    expect(res.redirect).toHaveBeenCalledWith('/login');
    expect(req.flash).toHaveBeenCalledWith('success', expect.any(String));
  });

  it('deve redirecionar para /register com flash de erro em caso de falha', async () => {
    userService.registerUser.mockRejectedValue(new Error('E-mail já cadastrado.'));

    const req = mockReq({ name: 'João', email: 'joao@email.com', password: 'senha123' });
    const res = mockRes();

    await userController.register(req, res);

    expect(res.redirect).toHaveBeenCalledWith('/register');
    expect(req.flash).toHaveBeenCalledWith('error', 'E-mail já cadastrado.');
  });
});

// ─── login ────────────────────────────────────────────────────────────────────

describe('userController.login', () => {
  beforeEach(() => vi.clearAllMocks());

  it('deve salvar usuário na sessão e redirecionar para /dashboard', async () => {
    const userData = { id: 1, name: 'João', email: 'joao@email.com', role: 'user' };
    userService.loginUser.mockResolvedValue(userData);

    const req = mockReq({ email: 'joao@email.com', password: 'senha123' }, {});
    const res = mockRes();

    await userController.login(req, res);

    expect(req.session.user).toEqual(userData);
    expect(res.redirect).toHaveBeenCalledWith('/dashboard');
  });

  it('deve redirecionar para /login com erro se credenciais inválidas', async () => {
    userService.loginUser.mockRejectedValue(new Error('Credenciais inválidas.'));

    const req = mockReq({ email: 'joao@email.com', password: 'errada' }, {});
    const res = mockRes();

    await userController.login(req, res);

    expect(res.redirect).toHaveBeenCalledWith('/login');
    expect(req.flash).toHaveBeenCalledWith('error', 'Credenciais inválidas.');
  });
});

// ─── logout ───────────────────────────────────────────────────────────────────

describe('userController.logout', () => {
  it('deve destruir sessão e redirecionar para /', () => {
    const req = { session: { destroy: vi.fn() }, flash: vi.fn() };
    const res = mockRes();

    userController.logout(req, res);

    expect(req.session.destroy).toHaveBeenCalled();
    expect(res.redirect).toHaveBeenCalledWith('/');
  });
});

// ─── showProfile ──────────────────────────────────────────────────────────────

describe('userController.showProfile', () => {
  beforeEach(() => vi.clearAllMocks());

  it('deve renderizar a página de perfil com dados do usuário', async () => {
    const userData = { id: 1, name: 'João', email: 'joao@email.com' };
    userService.getUserById.mockResolvedValue(userData);

    const req = mockReq({}, { user: { id: 1 } });
    const res = mockRes();

    await userController.showProfile(req, res);

    expect(res.render).toHaveBeenCalledWith('profile', expect.objectContaining({
      profileUser: userData
    }));
  });

  it('deve redirecionar para /dashboard se usuário não for encontrado', async () => {
    userService.getUserById.mockRejectedValue(new Error('Usuário não encontrado.'));

    const req = mockReq({}, { user: { id: 999 } });
    const res = mockRes();

    await userController.showProfile(req, res);

    expect(res.redirect).toHaveBeenCalledWith('/dashboard');
  });
});

// ─── updateProfile ────────────────────────────────────────────────────────────

describe('userController.updateProfile', () => {
  beforeEach(() => vi.clearAllMocks());

  it('deve atualizar o perfil e redirecionar', async () => {
    userService.updateUser.mockResolvedValue({ id: 1, name: 'Novo Nome', email: 'joao@email.com' });

    const req = mockReq({ name: 'Novo Nome' }, { user: { id: 1, name: 'Old' } });
    const res = mockRes();

    await userController.updateProfile(req, res);

    expect(req.session.user.name).toBe('Novo Nome');
    expect(res.redirect).toHaveBeenCalledWith('/profile');
  });
});

// ─── updatePassword ───────────────────────────────────────────────────────────

describe('userController.updatePassword', () => {
  beforeEach(() => vi.clearAllMocks());

  it('deve alterar senha com sucesso e redirecionar', async () => {
    userService.changePassword.mockResolvedValue({ success: true });

    const req = mockReq(
      { currentPassword: 'atual123', newPassword: 'nova12345' },
      { user: { id: 1 } }
    );
    const res = mockRes();

    await userController.updatePassword(req, res);

    expect(res.redirect).toHaveBeenCalledWith('/profile');
    expect(req.flash).toHaveBeenCalledWith('success', expect.any(String));
  });

  it('deve redirecionar para /profile com erro se senha atual errada', async () => {
    userService.changePassword.mockRejectedValue(new Error('Senha atual incorreta.'));

    const req = mockReq(
      { currentPassword: 'errada', newPassword: 'nova12345' },
      { user: { id: 1 } }
    );
    const res = mockRes();

    await userController.updatePassword(req, res);

    expect(req.flash).toHaveBeenCalledWith('error', 'Senha atual incorreta.');
    expect(res.redirect).toHaveBeenCalledWith('/profile');
  });
});
