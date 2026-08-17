const db = require('../config/db.cjs');

class Vehicle {
  static async create(data) {
    const {
      owner_id, make, model, year, price, category_id,
      condition_notes, mileage, status = 'available',
      sample_image, fuel_type, transmission, body_type,
      number_of_owners, color, registration_number,
      registration_state, insurance_valid_till,
      registration_date, registered_owner_name, rc_number,
      rc_expiry_date, fc_valid_till, insurance_provider,
      insurance_policy_number, chassis_number, engine_number
    } = data;

    const [result] = await db.query(
      `INSERT INTO vehicles 
       (owner_id, make, model, year, price, category_id, condition_notes, 
        mileage, status, sample_image, fuel_type, transmission, body_type,
        number_of_owners, color, registration_number, registration_state,
        insurance_valid_till, registration_date, registered_owner_name,
        rc_number, rc_expiry_date, fc_valid_till, insurance_provider,
        insurance_policy_number, chassis_number, engine_number) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [owner_id, make, model, year, price, category_id, condition_notes,
       mileage, status, sample_image, fuel_type || null, transmission || null,
       body_type || null, number_of_owners || null, color || null,
       registration_number || null, registration_state || null,
       insurance_valid_till || null, registration_date || null,
       registered_owner_name || null, rc_number || null,
       rc_expiry_date || null, fc_valid_till || null,
       insurance_provider || null, insurance_policy_number || null,
       chassis_number || null, engine_number || null]
    );
    return result.insertId;
  }

  static async addImage(vehicleId, imageUrl, isSample = false) {
    const [result] = await db.query(
      'INSERT INTO vehicle_images (vehicle_id, image_url, is_sample) VALUES (?, ?, ?)',
      [vehicleId, imageUrl, isSample]
    );
    return result.insertId;
  }

  static async findById(id) {
    const [rows] = await db.query(
      `SELECT v.*, u.name as owner_name, u.email as owner_email,
       c.name as category_name, c.slug as category_slug
       FROM vehicles v 
       LEFT JOIN users u ON v.owner_id = u.id 
       LEFT JOIN categories c ON v.category_id = c.id
       WHERE v.id = ? AND v.deleted_at IS NULL`,
      [id]
    );
    return rows[0];
  }

  static async getImages(vehicleId) {
    const [rows] = await db.query(
      'SELECT * FROM vehicle_images WHERE vehicle_id = ? AND deleted_at IS NULL ORDER BY is_sample DESC',
      [vehicleId]
    );
    return rows;
  }

  // Selected feature values for this vehicle (from the Vehicle Features Master),
  // grouped with their detail-type name for display - e.g. "AC: Automatic Climate Control"
  static async getFeatures(vehicleId) {
    const [rows] = await db.query(
      `SELECT f.detail_type_id, t.name as detail_type_name, t.slug as detail_type_slug,
              f.option_id, o.option_value
       FROM vehicle_feature_values f
       JOIN vehicle_detail_types t ON f.detail_type_id = t.id
       JOIN vehicle_detail_options o ON f.option_id = o.id
       WHERE f.vehicle_id = ?
       ORDER BY t.name ASC`,
      [vehicleId]
    );
    return rows;
  }

  // Replace all selected features for a vehicle in one go.
  // featureSelections: [{ detail_type_id, option_id }, ...]
  static async setFeatures(vehicleId, featureSelections) {
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query('DELETE FROM vehicle_feature_values WHERE vehicle_id = ?', [vehicleId]);
      for (const f of featureSelections) {
        if (!f.detail_type_id || !f.option_id) continue;
        await conn.query(
          'INSERT INTO vehicle_feature_values (vehicle_id, detail_type_id, option_id) VALUES (?, ?, ?)',
          [vehicleId, f.detail_type_id, f.option_id]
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

  static async list(filters = {}) {
    let query = `
      SELECT v.*, u.name as owner_name,
      c.name as category_name, c.slug as category_slug,
      (SELECT image_url FROM vehicle_images WHERE vehicle_id = v.id AND is_sample = true AND deleted_at IS NULL LIMIT 1) as thumbnail
      FROM vehicles v
      LEFT JOIN users u ON v.owner_id = u.id
      LEFT JOIN categories c ON v.category_id = c.id
      WHERE v.status NOT IN ('pending_review', 'sold', 'scrap') AND v.deleted_at IS NULL
    `;
    const params = [];

    if (filters.company) {
      query += ' AND v.make = ?';
      params.push(filters.company);
    }

    if (filters.minBudget) {
      query += ' AND v.price >= ?';
      params.push(filters.minBudget);
    }

    if (filters.maxBudget) {
      query += ' AND v.price <= ?';
      params.push(filters.maxBudget);
    }

    if (filters.category_id) {
      query += ' AND v.category_id = ?';
      params.push(filters.category_id);
    }

    query += ' ORDER BY v.created_at DESC';

    const [rows] = await db.query(query, params);
    return rows;
  }

  static async update(id, data) {
    const allowedFields = [
      'make', 'model', 'year', 'price', 'category_id',
      'condition_notes', 'mileage', 'status',
      'booking_date', 'booking_time', 'advance_flag',
      'advance_amount', 'asked_flag', 'sample_image',
      'fuel_type', 'transmission', 'body_type', 'number_of_owners',
      'color', 'registration_number', 'registration_state', 'insurance_valid_till',
      'registration_date', 'registered_owner_name', 'rc_number', 'rc_expiry_date',
      'fc_valid_till', 'insurance_provider', 'insurance_policy_number',
      'chassis_number', 'engine_number'
    ];
    
    const updates = [];
    const values = [];

    for (const field of allowedFields) {
      if (data[field] !== undefined) {
        updates.push(`${field} = ?`);
        values.push(data[field]);
      }
    }

    if (updates.length === 0) return null;

    values.push(id);
    const [result] = await db.query(
      `UPDATE vehicles SET ${updates.join(', ')} WHERE id = ? AND deleted_at IS NULL`,
      values
    );
    return result.affectedRows > 0;
  }

  static async softDelete(id, { deletedBy, deviceInfo }) {
    const [result] = await db.query(
      `UPDATE vehicles
       SET deleted_at = NOW(), deleted_by = ?, deleted_device_info = ?
       WHERE id = ? AND deleted_at IS NULL`,
      [deletedBy || null, deviceInfo || null, id]
    );
    return result.affectedRows > 0;
  }

  // Only counts a view once per device (device_id from the frontend), and only
  // for customer views - owner/seller/labour views never increment the counter.
  static async recordView(vehicleId, { deviceId, userId, role }) {
    if (!deviceId) return { counted: false };
    if (role && role !== 'customer') return { counted: false };

    try {
      await db.query(
        'INSERT INTO vehicle_views (vehicle_id, device_id, user_id) VALUES (?, ?, ?)',
        [vehicleId, deviceId, userId || null]
      );
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        // Already viewed from this device before - don't count again
        return { counted: false };
      }
      throw err;
    }

    await db.query(
      'UPDATE vehicles SET total_views = total_views + 1, current_views = current_views + 1 WHERE id = ?',
      [vehicleId]
    );
    return { counted: true };
  }

  static async resetCurrentViews() {
    await db.query('UPDATE vehicles SET current_views = 0');
  }

  // Distinct customers who viewed this vehicle, with their view count and last-viewed time.
  // Anonymous views (no logged-in user) are counted separately.
  static async getViewers(vehicleId) {
    const [rows] = await db.query(
      `SELECT u.id as user_id, u.name, u.email,
              COUNT(*) as view_count, MAX(vv.viewed_at) as last_viewed_at
       FROM vehicle_views vv
       JOIN users u ON vv.user_id = u.id
       WHERE vv.vehicle_id = ?
       GROUP BY u.id, u.name, u.email
       ORDER BY last_viewed_at DESC`,
      [vehicleId]
    );

    const [anon] = await db.query(
      `SELECT COUNT(DISTINCT device_id) as anonymous_devices
       FROM vehicle_views WHERE vehicle_id = ? AND user_id IS NULL`,
      [vehicleId]
    );

    return { viewers: rows, anonymousDevices: anon[0]?.anonymous_devices || 0 };
  }

  static async getByOwner(ownerId) {
    const [rows] = await db.query(
      `SELECT v.*, c.name as category_name, c.slug as category_slug,
       (SELECT image_url FROM vehicle_images WHERE vehicle_id = v.id AND is_sample = true AND deleted_at IS NULL LIMIT 1) as thumbnail
       FROM vehicles v 
       LEFT JOIN categories c ON v.category_id = c.id
       WHERE v.owner_id = ? AND v.deleted_at IS NULL
       ORDER BY v.created_at DESC`,
      [ownerId]
    );
    return rows;
  }

  static async getPendingListings() {
    const [rows] = await db.query(
      `SELECT v.*, u.name as seller_name, u.email as seller_email,
       c.name as category_name, c.slug as category_slug,
       (SELECT image_url FROM vehicle_images WHERE vehicle_id = v.id AND is_sample = true AND deleted_at IS NULL LIMIT 1) as thumbnail
       FROM vehicles v 
       LEFT JOIN users u ON v.owner_id = u.id 
       LEFT JOIN categories c ON v.category_id = c.id
       WHERE v.status = 'pending_review' AND v.deleted_at IS NULL
       ORDER BY v.created_at ASC`
    );
    return rows;
  }
}

module.exports = Vehicle;
