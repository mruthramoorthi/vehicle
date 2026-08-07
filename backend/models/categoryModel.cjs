const db = require('../config/db.cjs');

const slugify = (name) =>
  name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

class Category {
  static async list({ includeInactive = false, type = null } = {}) {
    let query = 'SELECT * FROM categories WHERE deleted_at IS NULL';
    const params = [];
    if (!includeInactive) query += ' AND is_active = 1';
    if (type) {
      query += ' AND type = ?';
      params.push(type);
    }
    query += ' ORDER BY name ASC';
    const [rows] = await db.query(query, params);
    return rows;
  }

  static async findById(id) {
    const [rows] = await db.query(
      'SELECT * FROM categories WHERE id = ? AND deleted_at IS NULL',
      [id]
    );
    return rows[0];
  }

  static async findBySlug(slug) {
    const [rows] = await db.query(
      'SELECT * FROM categories WHERE slug = ? AND deleted_at IS NULL',
      [slug]
    );
    return rows[0];
  }

  static async create({ name, description, is_active = 1, type = 'in' }) {
    const slug = slugify(name);
    const existing = await Category.findBySlug(slug);
    if (existing) {
      const err = new Error('A category with this name already exists');
      err.code = 'DUPLICATE';
      throw err;
    }
    const [result] = await db.query(
      'INSERT INTO categories (name, slug, description, is_active, type) VALUES (?, ?, ?, ?, ?)',
      [name.trim(), slug, description || null, is_active ? 1 : 0, type === 'out' ? 'out' : 'in']
    );
    return result.insertId;
  }

  static async update(id, { name, description, is_active, type }) {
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
    if (type !== undefined) {
      updates.push('type = ?');
      values.push(type === 'out' ? 'out' : 'in');
    }

    if (updates.length === 0) return false;

    values.push(id);
    const [result] = await db.query(
      `UPDATE categories SET ${updates.join(', ')} WHERE id = ? AND deleted_at IS NULL`,
      values
    );
    return result.affectedRows > 0;
  }

  static async softDelete(id, { deletedBy, deviceInfo }) {
    const [result] = await db.query(
      `UPDATE categories
       SET deleted_at = NOW(), deleted_by = ?, deleted_device_info = ?, is_active = 0
       WHERE id = ? AND deleted_at IS NULL`,
      [deletedBy || null, deviceInfo || null, id]
    );
    return result.affectedRows > 0;
  }

  static async isInUse(id) {
    const [rows] = await db.query(
      'SELECT COUNT(*) as count FROM vehicles WHERE category_id = ? AND deleted_at IS NULL',
      [id]
    );
    return rows[0].count > 0;
  }
}

module.exports = Category;
