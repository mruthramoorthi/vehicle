const db = require('../config/db.cjs');

class Dealer {
  static async list() {
    const [rows] = await db.query(
      'SELECT * FROM dealers WHERE deleted_at IS NULL ORDER BY name ASC'
    );
    return rows;
  }

  static async findById(id) {
    const [rows] = await db.query(
      'SELECT * FROM dealers WHERE id = ? AND deleted_at IS NULL',
      [id]
    );
    return rows[0];
  }

  static async create({ name, mobileNumbers, address, createdBy }) {
    const [result] = await db.query(
      'INSERT INTO dealers (name, mobile_numbers, address, created_by) VALUES (?, ?, ?, ?)',
      [name.trim(), mobileNumbers, address || null, createdBy || null]
    );
    return result.insertId;
  }

  static async update(id, { name, mobileNumbers, address }) {
    const updates = [];
    const values = [];
    if (name !== undefined) { updates.push('name = ?'); values.push(name.trim()); }
    if (mobileNumbers !== undefined) { updates.push('mobile_numbers = ?'); values.push(mobileNumbers); }
    if (address !== undefined) { updates.push('address = ?'); values.push(address); }
    if (updates.length === 0) return false;

    values.push(id);
    const [result] = await db.query(
      `UPDATE dealers SET ${updates.join(', ')} WHERE id = ? AND deleted_at IS NULL`,
      values
    );
    return result.affectedRows > 0;
  }

  static async softDelete(id, { deletedBy, deviceInfo }) {
    const [result] = await db.query(
      `UPDATE dealers SET deleted_at = NOW(), deleted_by = ?, deleted_device_info = ?
       WHERE id = ? AND deleted_at IS NULL`,
      [deletedBy || null, deviceInfo || null, id]
    );
    return result.affectedRows > 0;
  }
}

module.exports = Dealer;
