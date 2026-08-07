const db = require('../config/db.cjs');

class Outward {
  // Vehicles still "in stock" - not sold, not soft-deleted.
  static async searchStock({ q, category, ownerId } = {}) {
    let query = `
      SELECT v.*, c.name as category_name, c.slug as category_slug,
      (SELECT image_url FROM vehicle_images WHERE vehicle_id = v.id AND is_sample = true AND deleted_at IS NULL LIMIT 1) as thumbnail
      FROM vehicles v
      LEFT JOIN categories c ON v.category_id = c.id
      WHERE v.deleted_at IS NULL
        AND v.status NOT IN ('sold', 'scrap', 'pending_review', 'rejected')
    `;
    const params = [];

    if (ownerId) {
      query += ' AND v.owner_id = ?';
      params.push(ownerId);
    }

    if (q) {
      query += ' AND (v.make LIKE ? OR v.model LIKE ? OR v.id = ?)';
      const like = `%${q}%`;
      params.push(like, like, isNaN(Number(q)) ? -1 : Number(q));
    }

    if (category) {
      query += ' AND v.category_id = ?';
      params.push(category);
    }

    query += ' ORDER BY v.created_at DESC';


    const [rows] = await db.query(query, params);
    return rows;
  }

  static async create(data) {
    const {
      vehicle_id, party_type, dealer_id,
      customer_name, customer_mobile, category_id,
      sale_amount, discount, commission, round_off, tax_amount, final_amount,
      sold_date, sold_time, notes, created_by, device_info, payments
    } = data;

    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      const [result] = await conn.query(
        `INSERT INTO vehicle_outward
         (vehicle_id, party_type, dealer_id, customer_name, customer_mobile,
          category_id, sale_amount, discount, commission, round_off, tax_amount, final_amount,
          sold_date, sold_time, notes, created_by, device_info)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [vehicle_id, party_type || null, dealer_id || null,
         customer_name || null, customer_mobile || null, category_id || null,
         sale_amount, discount, commission, round_off, tax_amount, final_amount,
         sold_date, sold_time, notes || null, created_by, device_info || null]
      );
      const outwardId = result.insertId;

      for (const p of payments) {
        await conn.query(
          `INSERT INTO vehicle_outward_payments (outward_id, payment_method, amount, reference_note)
           VALUES (?, ?, ?, ?)`,
          [outwardId, p.method, p.amount, p.reference_note || null]
        );
      }

      // Mark the vehicle as sold - this was missing, which is why sold vehicles
      // kept showing as "available" everywhere after being marked outward.
      await conn.query(
        `UPDATE vehicles SET status = 'sold' WHERE id = ? AND deleted_at IS NULL`,
        [vehicle_id]
      );

      await conn.commit();
      return outwardId;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  static async getById(id) {
    const [rows] = await db.query(
      `SELECT o.*, v.make, v.model, v.year, v.price, v.owner_id,
       d.name as dealer_name,
       c.name as category_name
       FROM vehicle_outward o
       LEFT JOIN vehicles v ON o.vehicle_id = v.id
       LEFT JOIN dealers d ON o.dealer_id = d.id
       LEFT JOIN categories c ON o.category_id = c.id
       WHERE o.id = ? AND o.deleted_at IS NULL`,
      [id]
    );
    return rows[0];
  }

  static async getPayments(outwardId) {
    const [rows] = await db.query(
      'SELECT * FROM vehicle_outward_payments WHERE outward_id = ? AND deleted_at IS NULL',
      [outwardId]
    );
    return rows;
  }

  static async update(id, data) {
    const {
      party_type, dealer_id, customer_name, customer_mobile,
      category_id, sale_amount, discount, commission, round_off,
      tax_amount, final_amount, sold_date, sold_time, notes, payments
    } = data;

    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      await conn.query(
        `UPDATE vehicle_outward SET
         party_type = ?, dealer_id = ?, customer_name = ?, customer_mobile = ?,
         category_id = ?, sale_amount = ?, discount = ?, commission = ?,
         round_off = ?, tax_amount = ?, final_amount = ?,
         sold_date = ?, sold_time = ?, notes = ?
         WHERE id = ? AND deleted_at IS NULL`,
        [party_type || null, dealer_id || null, customer_name || null,
         customer_mobile || null, category_id || null, sale_amount,
         discount, commission, round_off, tax_amount, final_amount,
         sold_date, sold_time, notes || null, id]
      );

      // Soft delete old payments
      await conn.query(
        `UPDATE vehicle_outward_payments SET
         deleted_at = NOW()
         WHERE outward_id = ? AND deleted_at IS NULL`,
        [id]
      );

      // Insert new payments
      for (const p of payments) {
        await conn.query(
          `INSERT INTO vehicle_outward_payments (outward_id, payment_method, amount, reference_note)
           VALUES (?, ?, ?, ?)`,
          [id, p.method, p.amount, p.reference_note || null]
        );
      }

      await conn.commit();
      return true;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  static async cancel(id, userId, deviceInfo) {
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      // Get the vehicle_id before soft deleting
      const [outward] = await conn.query(
        `SELECT vehicle_id FROM vehicle_outward WHERE id = ? AND deleted_at IS NULL`,
        [id]
      );

      if (outward.length === 0) {
        throw new Error('Outward record not found');
      }

      // Soft delete outward record
      await conn.query(
        `UPDATE vehicle_outward SET
         deleted_at = NOW(), deleted_by = ?, deleted_device_info = ?
         WHERE id = ? AND deleted_at IS NULL`,
        [userId, deviceInfo, id]
      );

      // Soft delete payments
      await conn.query(
        `UPDATE vehicle_outward_payments SET
         deleted_at = NOW(), deleted_by = ?, deleted_device_info = ?
         WHERE outward_id = ? AND deleted_at IS NULL`,
        [userId, deviceInfo, id]
      );

      // Revert vehicle status to available
      await conn.query(
        `UPDATE vehicles SET status = 'available' WHERE id = ? AND deleted_at IS NULL`,
        [outward[0].vehicle_id]
      );

      await conn.commit();
      return true;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  static async getHistory(ownerId) {
    const [rows] = await db.query(
      `SELECT o.*, v.make, v.model, v.year, d.name as dealer_name, c.name as category_name
       FROM vehicle_outward o
       LEFT JOIN vehicles v ON o.vehicle_id = v.id
       LEFT JOIN dealers d ON o.dealer_id = d.id
       LEFT JOIN categories c ON o.category_id = c.id
       WHERE o.deleted_at IS NULL AND v.owner_id = ?
       ORDER BY o.sold_date DESC, o.sold_time DESC`,
      [ownerId]
    );
    return rows;
  }
}

module.exports = Outward;