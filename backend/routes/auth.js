// backend/routes/auth.js — Auth Routes (Web3 + Google)
const express = require('express');
const router  = express.Router();
const jwt     = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const { ethers } = require('ethers');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
const JWT_SECRET   = process.env.JWT_SECRET || 'fallback_secret';
const JWT_EXPIRES  = '7d';

// ──────────────────────────────────────────────────────────────
//  Helper: buat / update user di DB dan kembalikan JWT
// ──────────────────────────────────────────────────────────────
async function upsertUserAndSign(data, loginType, req) {
  const { walletAddress, googleId, email, name, avatar } = data;

  let user;
  if (loginType === 'web3') {
    // Cari berdasarkan wallet
    const [rows] = await db.query(
      'SELECT * FROM users WHERE wallet_address = ?',
      [walletAddress.toLowerCase()]
    );
    if (rows.length > 0) {
      user = rows[0];
      await db.query(
        'UPDATE users SET last_login = NOW(), login_type = IF(google_id IS NOT NULL, "both", "web3") WHERE id = ?',
        [user.id]
      );
    } else {
      const [result] = await db.query(
        'INSERT INTO users (wallet_address, login_type) VALUES (?, "web3")',
        [walletAddress.toLowerCase()]
      );
      user = { id: result.insertId, wallet_address: walletAddress.toLowerCase(), login_type: 'web3' };
    }
  } else {
    // Cari berdasarkan google_id
    const [rows] = await db.query(
      'SELECT * FROM users WHERE google_id = ?',
      [googleId]
    );
    if (rows.length > 0) {
      user = rows[0];
      await db.query(
        'UPDATE users SET email = ?, name = ?, avatar = ?, last_login = NOW(), login_type = IF(wallet_address IS NOT NULL, "both", "google") WHERE id = ?',
        [email, name, avatar, user.id]
      );
      user = { ...user, email, name, avatar };
    } else {
      const [result] = await db.query(
        'INSERT INTO users (google_id, email, name, avatar, login_type) VALUES (?, ?, ?, ?, "google")',
        [googleId, email, name, avatar]
      );
      user = { id: result.insertId, google_id: googleId, email, name, avatar, login_type: 'google' };
    }
  }

  // Simpan session log
  await db.query(
    'INSERT INTO login_sessions (user_id, login_type, ip_address, user_agent) VALUES (?, ?, ?, ?)',
    [user.id, loginType, req.ip, req.headers['user-agent'] || '']
  );

  // Buat JWT
  const token = jwt.sign(
    { userId: user.id, walletAddress: user.wallet_address, googleId: user.google_id, email: user.email },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES }
  );

  return { user, token };
}

// ──────────────────────────────────────────────────────────────
//  [GET] /api/auth/nonce/:address — Minta nonce untuk Web3 login
// ──────────────────────────────────────────────────────────────
router.get('/nonce/:address', async (req, res) => {
  try {
    const address = req.params.address.toLowerCase();
    if (!ethers.isAddress(address)) {
      return res.status(400).json({ error: 'Alamat wallet tidak valid' });
    }

    const nonce = uuidv4().replace(/-/g, '').substring(0, 16);

    // Simpan nonce ke user (buat user jika belum ada)
    await db.query(
      `INSERT INTO users (wallet_address, nonce, login_type) VALUES (?, ?, 'web3')
       ON DUPLICATE KEY UPDATE nonce = ?`,
      [address, nonce, nonce]
    );

    const message = `Welcome to Nexus3!\n\nSign this message to verify your wallet.\n\nNonce: ${nonce}\n\nThis request will not trigger a blockchain transaction or cost any gas fees.`;

    res.json({ nonce, message });
  } catch (err) {
    console.error('[NONCE ERROR]', err);
    res.status(500).json({ error: 'Gagal membuat nonce' });
  }
});

// ──────────────────────────────────────────────────────────────
//  [POST] /api/auth/wallet — Verifikasi signature Web3 & login
// ──────────────────────────────────────────────────────────────
router.post('/wallet', async (req, res) => {
  try {
    const { address, signature, message } = req.body;

    if (!address || !signature || !message) {
      return res.status(400).json({ error: 'Field address, signature, dan message wajib diisi' });
    }

    // Verifikasi signature
    let recoveredAddress;
    try {
      recoveredAddress = ethers.verifyMessage(message, signature);
    } catch {
      return res.status(401).json({ error: 'Signature tidak valid' });
    }

    if (recoveredAddress.toLowerCase() !== address.toLowerCase()) {
      return res.status(401).json({ error: 'Signature tidak cocok dengan alamat wallet' });
    }

    // Pastikan nonce ada di DB (anti-replay)
    const [rows] = await db.query(
      'SELECT * FROM users WHERE wallet_address = ?',
      [address.toLowerCase()]
    );
    if (rows.length === 0) {
      return res.status(401).json({ error: 'Alamat wallet tidak ditemukan, mulai ulang proses login' });
    }

    // Hapus nonce setelah dipakai (one-time use)
    await db.query('UPDATE users SET nonce = NULL WHERE wallet_address = ?', [address.toLowerCase()]);

    const { user, token } = await upsertUserAndSign({ walletAddress: address }, 'web3', req);

    res.json({
      success: true,
      message: 'Login berhasil via Web3',
      token,
      user: {
        id:            user.id,
        walletAddress: user.wallet_address,
        loginType:     user.login_type,
        createdAt:     user.created_at,
      }
    });
  } catch (err) {
    console.error('[WALLET LOGIN ERROR]', err);
    res.status(500).json({ error: 'Server error saat verifikasi wallet' });
  }
});

// ──────────────────────────────────────────────────────────────
//  [POST] /api/auth/google — Verifikasi Google ID Token & login
// ──────────────────────────────────────────────────────────────
router.post('/google', async (req, res) => {
  try {
    const { idToken } = req.body;

    if (!idToken) {
      return res.status(400).json({ error: 'Google ID Token wajib diisi' });
    }

    // Verifikasi token dengan Google
    let payload;
    try {
      const ticket = await googleClient.verifyIdToken({
        idToken,
        audience: process.env.GOOGLE_CLIENT_ID,
      });
      payload = ticket.getPayload();
    } catch {
      return res.status(401).json({ error: 'Google Token tidak valid atau kadaluarsa' });
    }

    const { sub: googleId, email, name, picture: avatar } = payload;

    const { user, token } = await upsertUserAndSign(
      { googleId, email, name, avatar },
      'google',
      req
    );

    res.json({
      success: true,
      message: 'Login berhasil via Google',
      token,
      user: {
        id:        user.id,
        name:      user.name,
        email:     user.email,
        avatar:    user.avatar,
        loginType: user.login_type,
        createdAt: user.created_at,
      }
    });
  } catch (err) {
    console.error('[GOOGLE LOGIN ERROR]', err);
    res.status(500).json({ error: 'Server error saat verifikasi Google' });
  }
});

// ──────────────────────────────────────────────────────────────
//  [GET] /api/auth/me — Ambil profil user dari token
// ──────────────────────────────────────────────────────────────
router.get('/me', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Token tidak ada' });
    }

    const token = authHeader.split(' ')[1];
    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch {
      return res.status(401).json({ error: 'Token tidak valid atau kadaluarsa' });
    }

    const [rows] = await db.query(
      'SELECT id, wallet_address, google_id, email, name, avatar, login_type, created_at, last_login FROM users WHERE id = ?',
      [decoded.userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'User tidak ditemukan' });
    }

    res.json({ success: true, user: rows[0] });
  } catch (err) {
    console.error('[ME ERROR]', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ──────────────────────────────────────────────────────────────
//  [GET] /api/auth/users — List semua user (debug/admin)
// ──────────────────────────────────────────────────────────────
router.get('/users', async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT id, wallet_address, google_id, email, name, login_type, created_at, last_login FROM users ORDER BY created_at DESC LIMIT 100'
    );
    res.json({ success: true, total: rows.length, users: rows });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
