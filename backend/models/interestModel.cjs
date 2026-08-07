const db = require('../config/db.cjs');

class Interest {
  static async create({ vehicle_id, user_id, type, comment_text = null }) {
    const [result] = await db.query(
      `INSERT INTO interests (vehicle_id, user_id, type, comment_text) 
       VALUES (?, ?, ?, ?)`,
      [vehicle_id, user_id, type, comment_text]
    );
    return result.insertId;
  }

  static async findByUserAndVehicle(userId, vehicleId) {
    const [rows] = await db.query(
      `SELECT * FROM interests 
       WHERE user_id = ? AND vehicle_id = ? AND deleted_at IS NULL`,
      [userId, vehicleId]
    );
    return rows;
  }

  static async findById(id) {
    const [rows] = await db.query(
      `SELECT i.*, u.name as user_name, v.make, v.model
       FROM interests i 
       LEFT JOIN users u ON i.user_id = u.id 
       LEFT JOIN vehicles v ON i.vehicle_id = v.id 
       WHERE i.id = ? AND i.deleted_at IS NULL`,
      [id]
    );
    return rows[0];
  }

  static async delete(id, userId) {
    const [result] = await db.query(
      'UPDATE interests SET deleted_at = NOW() WHERE id = ? AND user_id = ? AND type = "comment"',
      [id, userId]
    );
    return result.affectedRows > 0;
  }

  static async getByVehicle(vehicleId) {
    const [rows] = await db.query(
      `SELECT i.*, u.name as user_name
       FROM interests i 
       LEFT JOIN users u ON i.user_id = u.id 
       WHERE i.vehicle_id = ? AND i.deleted_at IS NULL 
       ORDER BY i.created_at DESC`,
      [vehicleId]
    );
    return rows;
  }

  static async hasInterested(userId, vehicleId) {
    const [rows] = await db.query(
      `SELECT 1 FROM interests 
       WHERE user_id = ? AND vehicle_id = ? AND type = 'interest' AND deleted_at IS NULL`,
      [userId, vehicleId]
    );
    return rows.length > 0;
  }

  static async getCounts(vehicleId) {
    const [rows] = await db.query(
      `SELECT 
         COUNT(CASE WHEN type = 'like' AND deleted_at IS NULL THEN 1 END) as likes,
         COUNT(CASE WHEN type = 'interest' AND deleted_at IS NULL THEN 1 END) as interests,
         COUNT(CASE WHEN type = 'share' AND deleted_at IS NULL THEN 1 END) as shares,
         COUNT(CASE WHEN type = 'comment' AND deleted_at IS NULL THEN 1 END) as comments
       FROM interests 
       WHERE vehicle_id = ?`,
      [vehicleId]
    );
    return rows[0];
  }
}

module.exports = Interest;