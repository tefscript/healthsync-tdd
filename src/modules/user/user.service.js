import bcrypt from 'bcryptjs';

// ─── Register ────────────────────────────────────────────────────────────────

export const registerUser = async (data, UserModel) => {
  const { name, email, password, birthdate } = data;

  if (!name || !email || !password) {
    throw new Error('Nome, e-mail e senha são obrigatórios.');
  }

  if (password.length < 6) {
    throw new Error('A senha deve ter no mínimo 6 caracteres.');
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    throw new Error('E-mail inválido.');
  }

  const existing = await UserModel.findOne({ where: { email } });
  if (existing) {
    throw new Error('E-mail já cadastrado.');
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await UserModel.create({
    name,
    email,
    password: hashedPassword,
    birthdate: birthdate || null,
    role: 'user',
    status: 'active'
  });

  return { id: user.id, name: user.name, email: user.email, role: user.role };
};

// ─── Login ───────────────────────────────────────────────────────────────────

export const loginUser = async (email, password, UserModel) => {
  if (!email || !password) {
    throw new Error('E-mail e senha são obrigatórios.');
  }

  const user = await UserModel.findOne({ where: { email } });
  if (!user) {
    throw new Error('Credenciais inválidas.');
  }

  if (user.status === 'banned') {
    throw new Error('Conta suspensa. Entre em contato com o suporte.');
  }

  const passwordMatch = await bcrypt.compare(password, user.password);
  if (!passwordMatch) {
    throw new Error('Credenciais inválidas.');
  }

  return { id: user.id, name: user.name, email: user.email, role: user.role };
};

// ─── List All (admin) ─────────────────────────────────────────────────────────

export const listUsers = async (UserModel) => {
  const users = await UserModel.findAll({
    attributes: ['id', 'name', 'email', 'role', 'status', 'createdAt']
  });
  return users;
};

// ─── Get by ID ────────────────────────────────────────────────────────────────

export const getUserById = async (id, UserModel) => {
  if (!id) throw new Error('ID é obrigatório.');

  const user = await UserModel.findByPk(id, {
    attributes: ['id', 'name', 'email', 'role', 'status', 'birthdate', 'createdAt']
  });

  if (!user) throw new Error('Usuário não encontrado.');

  return user;
};

// ─── Update ───────────────────────────────────────────────────────────────────

export const updateUser = async (id, data, UserModel) => {
  const user = await UserModel.findByPk(id);
  if (!user) throw new Error('Usuário não encontrado.');

  const { name, birthdate } = data;
  if (!name) throw new Error('Nome é obrigatório.');

  await user.update({ name, birthdate: birthdate || null });

  return { id: user.id, name: user.name, email: user.email };
};

// ─── Change Password ──────────────────────────────────────────────────────────

export const changePassword = async (id, currentPassword, newPassword, UserModel) => {
  if (!currentPassword || !newPassword) {
    throw new Error('Senha atual e nova senha são obrigatórias.');
  }

  if (newPassword.length < 6) {
    throw new Error('A nova senha deve ter no mínimo 6 caracteres.');
  }

  const user = await UserModel.findByPk(id);
  if (!user) throw new Error('Usuário não encontrado.');

  const match = await bcrypt.compare(currentPassword, user.password);
  if (!match) throw new Error('Senha atual incorreta.');

  const hashed = await bcrypt.hash(newPassword, 10);
  await user.update({ password: hashed });

  return { success: true };
};

// ─── Ban / Unban (admin) ──────────────────────────────────────────────────────

export const setUserStatus = async (id, status, UserModel) => {
  const validStatuses = ['active', 'banned'];
  if (!validStatuses.includes(status)) {
    throw new Error('Status inválido.');
  }

  const user = await UserModel.findByPk(id);
  if (!user) throw new Error('Usuário não encontrado.');

  await user.update({ status });
  return { id: user.id, status: user.status };
};

// ─── Delete ───────────────────────────────────────────────────────────────────

export const deleteUser = async (id, UserModel) => {
  const user = await UserModel.findByPk(id);
  if (!user) throw new Error('Usuário não encontrado.');

  await user.destroy();
  return { success: true };
};
