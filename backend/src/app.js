const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const authRoutes = require('./routes/auth.routes');
const planRoutes = require('./routes/plan.routes');
const checkoutRoutes = require('./routes/checkout.routes');
const webhookRoutes = require('./routes/webhook.routes');
const subscriptionRoutes = require('./routes/subscription.routes');
const invoiceRoutes = require('./routes/invoice.routes');

const errorHandler = require('./middleware/error.middleware');

const app = express();

// Production CORS Configuration
const allowedOrigins = process.env.FRONTEND_URL
  ? process.env.FRONTEND_URL.split(',').map(url => url.trim())
  : ['http://localhost:5173', 'http://localhost:3000'];

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps, curl, or server-to-server)
    if (!origin) return callback(null, true);
    
    const isAllowed = allowedOrigins.includes(origin) || /\.vercel\.app$/.test(origin);
    if (isAllowed || process.env.NODE_ENV !== 'production') {
      return callback(null, true);
    }
    return callback(new Error('CORS policy violation: Origin not permitted.'));
  },
  credentials: true
}));

// Mount Webhook route FIRST before global JSON middleware
app.use('/webhook', webhookRoutes);

// Global JSON and URLencoded middleware for standard API endpoints
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health Check Endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'UP', timestamp: new Date().toISOString() });
});

// API Routes Mapping
app.use('/', authRoutes);        // Enables POST /register, POST /login, GET /me
app.use('/api/auth', authRoutes); // Enables POST /api/auth/register, POST /api/auth/login, GET /api/auth/me

app.use('/plans', planRoutes);
app.use('/api/plans', planRoutes);

app.use('/checkout', checkoutRoutes);
app.use('/api/checkout', checkoutRoutes);

app.use('/subscription', subscriptionRoutes);
app.use('/api/subscription', subscriptionRoutes);

app.use('/invoices', invoiceRoutes);
app.use('/api/invoices', invoiceRoutes);

// Global Error Handler
app.use(errorHandler);

module.exports = app;
