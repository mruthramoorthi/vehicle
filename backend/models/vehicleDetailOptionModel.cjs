const db = require('../config/db.cjs');

class VehicleDetailOption {
  static async listByType(detailTypeId, { includeInactive = false } = {}) {
    let query = 'SELECT * FROM vehicle_detail_options WHERE detail_type_id = ? AND deleted_at IS NULL';
    if (!includeInactive) query += ' AND is_active = 1';
    query += ' ORDER BY option_value ASC';
    const [rows] = await db.query(query, [detailTypeId]);
    return rows;
  }

  // All options, with their parent detail type name, for the master listing page
  static async listAll({ includeInactive = false } = {}) {
    let query = `
      SELECT o.*, t.name as detail_type_name, t.slug as detail_type_slug
      FROM vehicle_detail_options o
      JOIN vehicle_detail_types t ON o.detail_type_id = t.id
      WHERE o.deleted_at IS NULL AND t.deleted_at IS NULL
    `;
    if (!includeInactive) query += ' AND o.is_active = 1';
    query += ' ORDER BY t.name ASC, o.option_value ASC';
    const [rows] = await db.query(query);
    return rows;
  }

  static async findById(id) {
    const [rows] = await db.query(
      'SELECT * FROM vehicle_detail_options WHERE id = ? AND deleted_at IS NULL',
      [id]
    );
    return rows[0];
  }

  static async findByTypeAndValue(detailTypeId, optionValue) {
    const [rows] = await db.query(
      'SELECT * FROM vehicle_detail_options WHERE detail_type_id = ? AND option_value = ? AND deleted_at IS NULL',
      [detailTypeId, optionValue]
    );
    return rows[0];
  }

  static async create({ detail_type_id, option_value, is_active = 1 }) {
    const existing = await VehicleDetailOption.findByTypeAndValue(detail_type_id, option_value.trim());
    if (existing) {
      const err = new Error('This option already exists for the selected detail type');
      err.code = 'DUPLICATE';
      throw err;
    }
    const [result] = await db.query(
      'INSERT INTO vehicle_detail_options (detail_type_id, option_value, is_active) VALUES (?, ?, ?)',
      [detail_type_id, option_value.trim(), is_active ? 1 : 0]
    );
    return result.insertId;
  }

  static async update(id, { option_value, is_active }) {
    const updates = [];
    const values = [];

    if (option_value !== undefined) {
      updates.push('option_value = ?');
      values.push(option_value.trim());
    }
    if (is_active !== undefined) {
      updates.push('is_active = ?');
      values.push(is_active ? 1 : 0);
    }

    if (updates.length === 0) return false;

    values.push(id);
    const [result] = await db.query(
      `UPDATE vehicle_detail_options SET ${updates.join(', ')} WHERE id = ? AND deleted_at IS NULL`,
      values
    );
    return result.affectedRows > 0;
  }

  static async softDelete(id, { deletedBy, deviceInfo }) {
    const [result] = await db.query(
      `UPDATE vehicle_detail_options
       SET deleted_at = NOW(), deleted_by = ?, deleted_device_info = ?, is_active = 0
       WHERE id = ? AND deleted_at IS NULL`,
      [deletedBy || null, deviceInfo || null, id]
    );
    return result.affectedRows > 0;
  }
}

module.exports = VehicleDetailOption;
