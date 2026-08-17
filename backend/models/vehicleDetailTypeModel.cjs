const db = require('../config/db.cjs');

const slugify = (name) =>
  name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

class VehicleDetailType {
  static async list({ includeInactive = false } = {}) {
    let query = 'SELECT * FROM vehicle_detail_types WHERE deleted_at IS NULL';
    if (!includeInactive) query += ' AND is_active = 1';
    query += ' ORDER BY name ASC';
    const [rows] = await db.query(query);
    return rows;
  }

  static async findById(id) {
    const [rows] = await db.query(
      'SELECT * FROM vehicle_detail_types WHERE id = ? AND deleted_at IS NULL',
      [id]
    );
    return rows[0];
  }

  static async findBySlug(slug) {
    const [rows] = await db.query(
      'SELECT * FROM vehicle_detail_types WHERE slug = ? AND deleted_at IS NULL',
      [slug]
    );
    return rows[0];
  }

  static async create({ name, description, is_active = 1 }) {
    const slug = slugify(name);
    const existing = await VehicleDetailType.findBySlug(slug);
    if (existing) {
      const err = new Error('A detail type with this name already exists');
      err.code = 'DUPLICATE';
      throw err;
    }
    const [result] = await db.query(
      'INSERT INTO vehicle_detail_types (name, slug, description, is_active) VALUES (?, ?, ?, ?)',
      [name.trim(), slug, description || null, is_active ? 1 : 0]
    );
    return result.insertId;
  }

  static async update(id, { name, description, is_active }) {
    const updates = [];
    const values = [];

    if (name !== undefined) {
      updates.push('name = ?', 'slug = ?');
      values.push(name.trim(), slugify(name));
    }
    if (description !== undefined) {
      updates.push('description = ?');
      values.push(description);
    }
    if (is_active !== undefined) {
      updates.push('is_active = ?');
      values.push(is_active ? 1 : 0);
    }

    if (updates.length === 0) return false;

    values.push(id);
    const [result] = await db.query(
      `UPDATE vehicle_detail_types SET ${updates.join(', ')} WHERE id = ? AND deleted_at IS NULL`,
      values
    );
    return result.affectedRows > 0;
  }

  static async softDelete(id, { deletedBy, deviceInfo }) {
    const [result] = await db.query(
      `UPDATE vehicle_detail_types
       SET deleted_at = NOW(), deleted_by = ?, deleted_device_info = ?, is_active = 0
       WHERE id = ? AND deleted_at IS NULL`,
      [deletedBy || null, deviceInfo || null, id]
    );
    return result.affectedRows > 0;
  }

  static async isInUse(id) {
    const [rows] = await db.query(
      'SELECT COUNT(*) as count FROM vehicle_detail_options WHERE detail_type_id = ? AND deleted_at IS NULL',
      [id]
    );
    return rows[0].count > 0;
  }
}

module.exports = VehicleDetailType;
