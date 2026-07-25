const bcrypt = require('bcryptjs');
const prisma = require('../config/db');
const { generateToken } = require('../config/jwt');
const stripe = require('../config/stripe');
const logger = require('../utils/logger');

/**
 * Register a new user account with hashed password and Stripe Customer profile
 */
const registerUser = async ({ email, password, name }) => {
  // Check if user already exists
  const existingUser = await prisma.user.findUnique({
    where: { email: email.toLowerCase() }
  });

  if (existingUser) {
    const error = new Error('User account with this email already exists.');
    error.statusCode = 400;
    throw error;
  }

  // Hash password
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  // Attempt Stripe customer creation (fallback gracefully if test key failure)
  let stripeCustomerId = null;
  try {
    const customer = await stripe.customers.create({
      email: email.toLowerCase(),
      name: name
    });
    stripeCustomerId = customer.id;
  } catch (stripeErr) {
    logger.warn('Stripe customer creation skipped or test mode active:', { message: stripeErr.message });
    stripeCustomerId = `cus_mock_${Date.now()}`;
  }

  // Create user in database
  const user = await prisma.user.create({
    data: {
      email: email.toLowerCase(),
      password: hashedPassword,
      name,
      stripeCustomerId
    },
    select: {
      id: true,
      email: true,
      name: true,
      stripeCustomerId: true,
      createdAt: true
    }
  });

  // Generate JWT token
  const token = generateToken({ id: user.id, email: user.email });

  return { user, token };
};

/**
 * Authenticate existing user login credentials
 */
const loginUser = async ({ email, password }) => {
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() }
  });

  if (!user) {
    const error = new Error('Invalid credentials. User not found.');
    error.statusCode = 401;
    throw error;
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    const error = new Error('Invalid credentials. Password incorrect.');
    error.statusCode = 401;
    throw error;
  }

  const token = generateToken({ id: user.id, email: user.email });

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      stripeCustomerId: user.stripeCustomerId,
      createdAt: user.createdAt
    },
    token
  };
};

module.exports = {
  registerUser,
  loginUser
};
