// backend/server.js — Main Express Server
require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const path    = require('path');

const app  = express();
const PORT = process.env.PORT || 3001;

// ── Middleware ──────────────────────────────────────────────
app.use(cors({
  origin: [
    process.env.FRONTEND_URL || 'http://localhost:5500',
    'http://127.0.0.1:5500',
    'http://localhost:5501',
    'http://127.0.0.1:5501',
    'http://localhost:5173',   // Vite React dev server
    'http://127.0.0.1:5173',
    'null', // file:// origin (buka langsung dari browser)
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Logging sederhana
app.use((req, _res, next) => {
  const time = new Date().toLocaleTimeString('id-ID');
  console.log(`[${time}] ${req.method} ${req.originalUrl}`);
  next();
});

// ── Routes ──────────────────────────────────────────────────
const authRouter = require('./routes/auth');
app.use('/api/auth', authRouter);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'OK',
    service: 'Nexus3 Backend',
    timestamp: new Date().toISOString(),
    env: process.env.NODE_ENV,
  });
});

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ error: 'Endpoint tidak ditemukan' });
});

// Error handler
app.use((err, _req, res, _next) => {
  console.error('[UNHANDLED ERROR]', err);
  res.status(500).json({ error: 'Internal server error' });
});

// ── Start ───────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log('');
  console.log('╔═══════════════════════════════════════╗');
  console.log('║      🚀 Nexus3 Backend Running        ║');
  console.log(`║      http://localhost:${PORT}           ║`);
  console.log('╚═══════════════════════════════════════╝');
  console.log('');
  console.log('Endpoints:');
  console.log(`  GET  http://localhost:${PORT}/api/health`);
  console.log(`  GET  http://localhost:${PORT}/api/auth/nonce/:address`);
  console.log(`  POST http://localhost:${PORT}/api/auth/wallet`);
  console.log(`  POST http://localhost:${PORT}/api/auth/google`);
  console.log(`  GET  http://localhost:${PORT}/api/auth/me`);
  console.log(`  GET  http://localhost:${PORT}/api/auth/users`);
  console.log('');
});
