const db = require('../config/db.cjs');
const bcrypt = require('bcryptjs');

class User {
  static async findByUsername(username) {
    const [rows] = await db.query(
      'SELECT * FROM users WHERE (username = ? OR email = ?) AND deleted_at IS NULL',
      [username, username]
    );
    return rows[0];
  }

  static async findByUsernameOnly(username) {
    const [rows] = await db.query(
      'SELECT id FROM users WHERE username = ? AND deleted_at IS NULL',
      [username]
    );
    return rows[0];
  }

  static async findByEmail(email) {
    const [rows] = await db.query(
      'SELECT * FROM users WHERE email = ? AND deleted_at IS NULL',
      [email]
    );
    return rows[0];
  }

  static async findById(id) {
    const [rows] = await db.query(
      'SELECT id, name, username, email, mobile, role, otp_verified, created_at FROM users WHERE id = ? AND deleted_at IS NULL',
      [id]
    );
    return rows[0];
  }

  static async createUser({ name, mobile, username, password, email, role }) {
    const hashedPassword = await bcrypt.hash(password, 10);
    const [result] = await db.query(
      `INSERT INTO users (name, mobile, username, password_hash, email, role) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [name, mobile, username, hashedPassword, email, role || 'customer']
    );
    return result.insertId;
  }

  static async markVerified(email) {
    await db.query(
      'UPDATE users SET otp_verified = true WHERE email = ?',
      [email]
    );
  }

  static async validatePassword(plain, hashed) {
    return bcrypt.compare(plain, hashed);
  }

  static async getTotalUsers() {
    const [rows] = await db.query('SELECT COUNT(*) as count FROM users');
    return rows[0].count;
  }

  static async getUserSignups(startDate, endDate) {
    const [rows] = await db.query(
      `SELECT DATE(created_at) as date, COUNT(*) as count 
       FROM users 
       WHERE created_at BETWEEN ? AND ? 
       GROUP BY DATE(created_at) 
       ORDER BY date ASC`,
      [startDate, endDate]
    );
    return rows;
  }
  static async softDelete(id, { deletedBy, deviceInfo }) {
    const [result] = await db.query(
      `UPDATE users SET deleted_at = NOW(), deleted_by = ?, deleted_device_info = ?
       WHERE id = ? AND deleted_at IS NULL`,
      [deletedBy || null, deviceInfo || null, id]
    );
    return result.affectedRows > 0;
  }
}

module.exports = User;