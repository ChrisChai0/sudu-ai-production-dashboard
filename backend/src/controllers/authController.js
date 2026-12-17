const { AuthService } = require('../services/authService');

function login(req, res, next) {
  try {
    const { email, password } = req.body || {};
    const result = AuthService.login(email, password);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  login,
};
