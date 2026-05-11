-- ============================================
--  Nexus3 - Database Schema MySQL
--  Jalankan file ini di MySQL / phpMyAdmin
-- ============================================

CREATE DATABASE IF NOT EXISTS nexus3_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE nexus3_db;

-- Tabel Users: menyimpan semua user baik Web3 maupun Google
CREATE TABLE IF NOT EXISTS users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  wallet_address VARCHAR(42)   UNIQUE DEFAULT NULL  COMMENT 'Ethereum wallet address (Web3 login)',
  google_id     VARCHAR(255)  UNIQUE DEFAULT NULL  COMMENT 'Google OAuth user ID',
  email         VARCHAR(255)  DEFAULT NULL,
  name          VARCHAR(255)  DEFAULT NULL,
  avatar        TEXT          DEFAULT NULL,
  nonce         VARCHAR(64)   DEFAULT NULL         COMMENT 'Challenge nonce untuk verifikasi signature Web3',
  login_type    ENUM('web3', 'google', 'both') DEFAULT 'web3',
  is_active     TINYINT(1)    DEFAULT 1,
  created_at    TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  last_login    TIMESTAMP     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_wallet (wallet_address),
  INDEX idx_google (google_id),
  INDEX idx_email  (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabel Login Sessions (opsional, untuk audit trail)
CREATE TABLE IF NOT EXISTS login_sessions (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  user_id       INT NOT NULL,
  login_type    ENUM('web3', 'google') NOT NULL,
  ip_address    VARCHAR(45)  DEFAULT NULL,
  user_agent    TEXT         DEFAULT NULL,
  logged_in_at  TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_session (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
