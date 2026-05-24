export const requireAuth = (req, res, next) => {
  if (!req.session.user) {
    req.flash('error', 'Você precisa estar logado para acessar esta página.');
    return res.redirect('/login');
  }
  next();
};

export const requireGuest = (req, res, next) => {
  if (req.session.user) {
    return res.redirect('/dashboard');
  }
  next();
};

export const requireAdmin = (req, res, next) => {
  if (!req.session.user || req.session.user.role !== 'admin') {
    req.flash('error', 'Acesso negado. Apenas administradores.');
    return res.redirect('/dashboard');
  }
  next();
};
