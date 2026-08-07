const db = require('../config/db.cjs');

class Offer {
  static async create({ vehicle_id, customer_id, offer_amount }) {
    const [result] = await db.query(
      `INSERT INTO offers (vehicle_id, customer_id, offer_amount, status, last_action_by)
       VALUES (?, ?, ?, 'pending', 'customer')`,
      [vehicle_id, customer_id, offer_amount]
    );
    return result.insertId;
  }

  static async findById(id) {
    const [rows] = await db.query(
      `SELECT o.*, v.make, v.model, v.year, v.owner_id, u.name as customer_name, u.email as customer_email
       FROM offers o 
       LEFT JOIN vehicles v ON o.vehicle_id = v.id 
       LEFT JOIN users u ON o.customer_id = u.id 
       WHERE o.id = ?`,
      [id]
    );
    return rows[0];
  }

  static async findByVehicle(vehicleId) {
    const [rows] = await db.query(
      `SELECT o.*, u.name as customer_name, u.email as customer_email
       FROM offers o 
       LEFT JOIN users u ON o.customer_id = u.id 
       WHERE o.vehicle_id = ? 
       ORDER BY o.created_at DESC`,
      [vehicleId]
    );
    return rows;
  }

  // All offers this customer has made, across every vehicle - includes
  // terminal (accepted/rejected) ones so rejections are visible to them.
  static async findByCustomer(customerId) {
    const [rows] = await db.query(
      `SELECT o.*, v.make, v.model, v.year,
       (SELECT image_url FROM vehicle_images WHERE vehicle_id = v.id AND is_sample = true AND deleted_at IS NULL LIMIT 1) as thumbnail
       FROM offers o 
       LEFT JOIN vehicles v ON o.vehicle_id = v.id 
       WHERE o.customer_id = ? 
       ORDER BY o.updated_at DESC`,
      [customerId]
    );
    return rows;
  }

  // Offers waiting on the OWNER to respond (pending, or countered by the customer)
  static async getActionableByOwner(ownerId) {
    const [rows] = await db.query(
      `SELECT o.*, v.make, v.model, v.year, u.name as customer_name, u.email as customer_email
       FROM offers o 
       LEFT JOIN vehicles v ON o.vehicle_id = v.id 
       LEFT JOIN users u ON o.customer_id = u.id 
       WHERE v.owner_id = ?
         AND ((o.status = 'pending') OR (o.status = 'countered' AND o.last_action_by = 'customer'))
       ORDER BY o.updated_at ASC`,
      [ownerId]
    );
    return rows;
  }

  // Every offer across the owner's vehicles (for a full history/visibility view)
  static async getAllByOwner(ownerId) {
    const [rows] = await db.query(
      `SELECT o.*, v.make, v.model, v.year, u.name as customer_name, u.email as customer_email
       FROM offers o 
       LEFT JOIN vehicles v ON o.vehicle_id = v.id 
       LEFT JOIN users u ON o.customer_id = u.id 
       WHERE v.owner_id = ?
       ORDER BY o.updated_at DESC`,
      [ownerId]
    );
    return rows;
  }

  static async accept(id) {
    const [result] = await db.query(
      `UPDATE offers SET status = 'accepted' WHERE id = ? AND status IN ('pending', 'countered')`,
      [id]
    );
    return result.affectedRows > 0;
  }

  static async reject(id) {
    const [result] = await db.query(
      `UPDATE offers SET status = 'rejected' WHERE id = ? AND status IN ('pending', 'countered')`,
      [id]
    );
    return result.affectedRows > 0;
  }

  static async counter(id, amount, actedBy) {
    const [result] = await db.query(
      `UPDATE offers SET status = 'countered', counter_amount = ?, last_action_by = ?
       WHERE id = ? AND status IN ('pending', 'countered')`,
      [amount, actedBy, id]
    );
    return result.affectedRows > 0;
  }
}

module.exports = Offer;
