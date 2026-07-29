const roleMiddleware = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        status: 'error',
        message: 'Akses ditolak. Anda belum terautentikasi.',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        status: 'error',
        message: `Akses ditolak. Hanya ${allowedRoles.join(' / ')} yang dapat mengakses fitur ini.`,
      });
    }

    next();
  };
};

export default roleMiddleware;
