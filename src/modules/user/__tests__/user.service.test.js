import { describe, it, expect, vi, beforeEach } from 'vitest';
import bcrypt from 'bcryptjs';
import {
  registerUser,
  loginUser,
  listUsers,
  getUserById,
  updateUser,
  changePassword,
  setUserStatus,
  deleteUser
} from '../user.service.js';

// ─── Mock do modelo User ──────────────────────────────────────────────────────

const createMockUser = (overrides = {}) => ({
  id: 1,
  name: 'João Silva',
  email: 'joao@email.com',
  password: '$2a$10$hashedpassword',
  role: 'user',
  status: 'active',
  birthdate: null,
  update: vi.fn().mockResolvedValue(true),
  destroy: vi.fn().mockResolvedValue(true),
  ...overrides
});

const createMockModel = (user = null) => ({
  findOne: vi.fn().mockResolvedValue(user),
  findByPk: vi.fn().mockResolvedValue(user),
  findAll: vi.fn().mockResolvedValue(user ? [user] : []),
  create: vi.fn().mockResolvedValue(user || createMockUser())
});

// ─── registerUser ─────────────────────────────────────────────────────────────

describe('registerUser', () => {
  it('deve cadastrar um usuário com dados válidos', async () => {
    const mockModel = createMockModel();
    mockModel.findOne.mockResolvedValue(null); // email não existe
    const newUser = createMockUser({ id: 1 });
    mockModel.create.mockResolvedValue(newUser);

    const result = await registerUser(
      { name: 'João', email: 'joao@email.com', password: 'senha123' },
      mockModel
    );

    expect(result).toHaveProperty('id');
    expect(result).toHaveProperty('email', 'joao@email.com');
    expect(result).not.toHaveProperty('password');
  });

  it('deve lançar erro se nome estiver ausente', async () => {
    const mockModel = createMockModel();
    await expect(
      registerUser({ email: 'joao@email.com', password: 'senha123' }, mockModel)
    ).rejects.toThrow('Nome, e-mail e senha são obrigatórios.');
  });

  it('deve lançar erro se email estiver ausente', async () => {
    const mockModel = createMockModel();
    await expect(
      registerUser({ name: 'João', password: 'senha123' }, mockModel)
    ).rejects.toThrow('Nome, e-mail e senha são obrigatórios.');
  });

  it('deve lançar erro se senha for muito curta', async () => {
    const mockModel = createMockModel();
    await expect(
      registerUser({ name: 'João', email: 'joao@email.com', password: '123' }, mockModel)
    ).rejects.toThrow('A senha deve ter no mínimo 6 caracteres.');
  });

  it('deve lançar erro se email tiver formato inválido', async () => {
    const mockModel = createMockModel();
    await expect(
      registerUser({ name: 'João', email: 'emailinvalido', password: 'senha123' }, mockModel)
    ).rejects.toThrow('E-mail inválido.');
  });

  it('deve lançar erro se email já estiver cadastrado', async () => {
    const existingUser = createMockUser();
    const mockModel = createMockModel(existingUser);
    mockModel.findOne.mockResolvedValue(existingUser);

    await expect(
      registerUser({ name: 'João', email: 'joao@email.com', password: 'senha123' }, mockModel)
    ).rejects.toThrow('E-mail já cadastrado.');
  });

  it('deve salvar senha com hash (não em texto puro)', async () => {
    const mockModel = createMockModel();
    mockModel.findOne.mockResolvedValue(null);
    const capturedData = {};
    mockModel.create.mockImplementation(async (data) => {
      Object.assign(capturedData, data);
      return createMockUser();
    });

    await registerUser({ name: 'João', email: 'joao@email.com', password: 'senha123' }, mockModel);

    expect(capturedData.password).not.toBe('senha123');
    expect(capturedData.password).toMatch(/^\$2[ab]\$/);
  });
});

// ─── loginUser ────────────────────────────────────────────────────────────────

describe('loginUser', () => {
  it('deve retornar dados do usuário com credenciais válidas', async () => {
    const hashedPassword = await bcrypt.hash('senha123', 10);
    const mockUser = createMockUser({ password: hashedPassword });
    const mockModel = createMockModel(mockUser);

    const result = await loginUser('joao@email.com', 'senha123', mockModel);

    expect(result).toHaveProperty('id');
    expect(result).toHaveProperty('email');
    expect(result).not.toHaveProperty('password');
  });

  it('deve lançar erro se usuário não for encontrado', async () => {
    const mockModel = createMockModel(null);

    await expect(
      loginUser('naoexiste@email.com', 'senha123', mockModel)
    ).rejects.toThrow('Credenciais inválidas.');
  });

  it('deve lançar erro se senha estiver incorreta', async () => {
    const hashedPassword = await bcrypt.hash('senhaCorreta', 10);
    const mockUser = createMockUser({ password: hashedPassword });
    const mockModel = createMockModel(mockUser);

    await expect(
      loginUser('joao@email.com', 'senhaErrada', mockModel)
    ).rejects.toThrow('Credenciais inválidas.');
  });

  it('deve lançar erro se conta estiver banida', async () => {
    const hashedPassword = await bcrypt.hash('senha123', 10);
    const mockUser = createMockUser({ password: hashedPassword, status: 'banned' });
    const mockModel = createMockModel(mockUser);

    await expect(
      loginUser('joao@email.com', 'senha123', mockModel)
    ).rejects.toThrow('Conta suspensa.');
  });

  it('deve lançar erro se campos estiverem vazios', async () => {
    const mockModel = createMockModel();
    await expect(loginUser('', '', mockModel)).rejects.toThrow('E-mail e senha são obrigatórios.');
  });
});

// ─── getUserById ──────────────────────────────────────────────────────────────

describe('getUserById', () => {
  it('deve retornar o usuário quando ID é válido', async () => {
    const mockUser = createMockUser();
    const mockModel = createMockModel(mockUser);

    const result = await getUserById(1, mockModel);
    expect(result).toHaveProperty('id', 1);
  });

  it('deve lançar erro se usuário não for encontrado', async () => {
    const mockModel = createMockModel(null);
    await expect(getUserById(999, mockModel)).rejects.toThrow('Usuário não encontrado.');
  });

  it('deve lançar erro se ID não for fornecido', async () => {
    const mockModel = createMockModel();
    await expect(getUserById(null, mockModel)).rejects.toThrow('ID é obrigatório.');
  });
});

// ─── updateUser ───────────────────────────────────────────────────────────────

describe('updateUser', () => {
  it('deve atualizar o nome do usuário com sucesso', async () => {
    const mockUser = createMockUser();
    mockUser.update.mockImplementation(async (data) => {
      Object.assign(mockUser, data);
      return mockUser;
    });
    const mockModel = createMockModel(mockUser);

    const result = await updateUser(1, { name: 'João Atualizado' }, mockModel);
    expect(result).toHaveProperty('id');
  });

  it('deve lançar erro se nome estiver vazio', async () => {
    const mockUser = createMockUser();
    const mockModel = createMockModel(mockUser);

    await expect(updateUser(1, { name: '' }, mockModel)).rejects.toThrow('Nome é obrigatório.');
  });

  it('deve lançar erro se usuário não existir', async () => {
    const mockModel = createMockModel(null);
    await expect(updateUser(999, { name: 'Teste' }, mockModel)).rejects.toThrow('Usuário não encontrado.');
  });
});

// ─── changePassword ───────────────────────────────────────────────────────────

describe('changePassword', () => {
  it('deve alterar a senha com sucesso quando a senha atual está correta', async () => {
    const hashedPassword = await bcrypt.hash('senhaAtual', 10);
    const mockUser = createMockUser({ password: hashedPassword });
    const mockModel = createMockModel(mockUser);

    const result = await changePassword(1, 'senhaAtual', 'novaSenha123', mockModel);
    expect(result).toEqual({ success: true });
  });

  it('deve lançar erro se a senha atual estiver incorreta', async () => {
    const hashedPassword = await bcrypt.hash('senhaCorreta', 10);
    const mockUser = createMockUser({ password: hashedPassword });
    const mockModel = createMockModel(mockUser);

    await expect(
      changePassword(1, 'senhaErrada', 'novaSenha123', mockModel)
    ).rejects.toThrow('Senha atual incorreta.');
  });

  it('deve lançar erro se nova senha for muito curta', async () => {
    const mockModel = createMockModel(createMockUser());
    await expect(changePassword(1, 'senhaAtual', '123', mockModel)).rejects.toThrow(
      'A nova senha deve ter no mínimo 6 caracteres.'
    );
  });
});

// ─── setUserStatus ────────────────────────────────────────────────────────────

describe('setUserStatus', () => {
  it('deve banir um usuário com sucesso', async () => {
    const mockUser = createMockUser();
    mockUser.update.mockImplementation(async (data) => {
      Object.assign(mockUser, data);
      return mockUser;
    });
    const mockModel = createMockModel(mockUser);

    const result = await setUserStatus(1, 'banned', mockModel);
    expect(result).toHaveProperty('status', 'banned');
  });

  it('deve lançar erro para status inválido', async () => {
    const mockModel = createMockModel(createMockUser());
    await expect(setUserStatus(1, 'suspended', mockModel)).rejects.toThrow('Status inválido.');
  });
});

// ─── deleteUser ───────────────────────────────────────────────────────────────

describe('deleteUser', () => {
  it('deve deletar um usuário com sucesso', async () => {
    const mockUser = createMockUser();
    const mockModel = createMockModel(mockUser);

    const result = await deleteUser(1, mockModel);
    expect(result).toEqual({ success: true });
    expect(mockUser.destroy).toHaveBeenCalled();
  });

  it('deve lançar erro se usuário não existir', async () => {
    const mockModel = createMockModel(null);
    await expect(deleteUser(999, mockModel)).rejects.toThrow('Usuário não encontrado.');
  });
});

// ─── listUsers ────────────────────────────────────────────────────────────────

describe('listUsers', () => {
  it('deve retornar lista de usuários', async () => {
    const mockUser = createMockUser();
    const mockModel = createMockModel(mockUser);
    mockModel.findAll.mockResolvedValue([mockUser]);

    const result = await listUsers(mockModel);
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeGreaterThan(0);
  });
});
