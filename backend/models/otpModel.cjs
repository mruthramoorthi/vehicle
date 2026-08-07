const db = require('../config/db.cjs');

const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

class OTP {
  static generate() {
    return generateOTP();
  }

  static async create({ userId, email, otpCode, purpose = 'register', deviceInfo, expiryMinutes = 10 }) {
    const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000);
    const [result] = await db.query(
      `INSERT INTO otp_verifications (user_id, email, otp_code, purpose, expires_at, device_info)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId || null, email, otpCode, purpose, expiresAt, deviceInfo || null]
    );
    return result.insertId;
  }

  // Latest, unverified, unexpired OTP row for this email+purpose
  static async findLatest(email, purpose = 'register') {
    const [rows] = await db.query(
      `SELECT * FROM otp_verifications
       WHERE email = ? AND purpose = ? AND verified_at IS NULL
       ORDER BY created_at DESC LIMIT 1`,
      [email, purpose]
    );
    return rows[0];
  }

  static async verify(email, otpCode, purpose = 'register') {
    const [rows] = await db.query(
      `SELECT * FROM otp_verifications
       WHERE email = ? AND purpose = ? AND verified_at IS NULL
       ORDER BY created_at DESC LIMIT 1`,
      [email, purpose]
    );
    const record = rows[0];
    if (!record) return { ok: false, reason: 'not_found' };

    if (new Date(record.expires_at) < new Date()) {
      return { ok: false, reason: 'expired' };
    }

    // Track attempts, lock after 5 wrong tries on this OTP
    if (record.attempts >= 5) {
      return { ok: false, reason: 'locked' };
    }

    if (record.otp_code !== otpCode) {
      await db.query('UPDATE otp_verifications SET attempts = attempts + 1 WHERE id = ?', [record.id]);
      return { ok: false, reason: 'mismatch' };
    }

    await db.query('UPDATE otp_verifications SET verified_at = NOW() WHERE id = ?', [record.id]);
    return { ok: true };
  }

  // Invalidate any older pending OTPs for this email+purpose (called before issuing a new one)
  static async invalidatePending(email, purpose = 'register') {
    await db.query(
      `UPDATE otp_verifications SET verified_at = NOW()
       WHERE email = ? AND purpose = ? AND verified_at IS NULL`,
      [email, purpose]
    );
  }
}

module.exports = OTP;
