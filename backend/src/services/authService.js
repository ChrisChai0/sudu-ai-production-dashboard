const jwt = require('jsonwebtoken');
const { config } = require('../config/env');

class AuthError extends Error {
  constructor(message, statusCode = 401) {
    super(message);
    this.name = 'AuthError';
    this.statusCode = statusCode;
  }
}

class AuthService {
  login(email, password) {
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const expectedEmail = config.demoUser.email.toLowerCase();

    if (!normalizedEmail || !password) {
      throw new AuthError('Email and password are required', 401);
    }

    if (normalizedEmail !== expectedEmail || password !== config.demoUser.password) {
      throw new AuthError('Invalid email or password', 401);
    }

    const user = {
      email: config.demoUser.email,
      name: config.demoUser.name,
      role: config.demoUser.role,
    };

    const token = jwt.sign(
      {
        sub: user.email,
        email: user.email,
        name: user.name,
        role: user.role,
      },
      config.jwtSecret,
      { expiresIn: config.jwtExpiresIn }
    );

    return { token, user };
  }
}

module.exports = {
  AuthService: new AuthService(),
  AuthError,
};
