const db = require('../config/db.cjs');

class Chat {
  static async send({ owner_id, customer_id, vehicle_id, message, sender_role }) {
    const [result] = await db.query(
      `INSERT INTO chats (owner_id, customer_id, vehicle_id, message, sender_role) 
       VALUES (?, ?, ?, ?, ?)`,
      [owner_id, customer_id, vehicle_id, message, sender_role]
    );
    return result.insertId;
  }

  static async getThread(vehicleId, userId, otherUserId) {
    const [rows] = await db.query(
      `SELECT c.*, u.name as sender_name
       FROM chats c 
       LEFT JOIN users u ON (c.sender_role = 'owner' AND u.id = c.owner_id) OR (c.sender_role = 'customer' AND u.id = c.customer_id)
       WHERE c.vehicle_id = ? AND ((c.owner_id = ? AND c.customer_id = ?) OR (c.owner_id = ? AND c.customer_id = ?))
       ORDER BY c.created_at ASC`,
      [vehicleId, userId, otherUserId, otherUserId, userId]
    );
    return rows;
  }

  static async markAsRead(threadId, readerId) {
    await db.query(
      `UPDATE chats 
       SET read_flag = true 
       WHERE id = ? AND (owner_id = ? OR customer_id = ?)`,
      [threadId, readerId, readerId]
    );
  }

  static async getUnreadCount(userId, role) {
    const roleField = role === 'owner' ? 'owner_id' : 'customer_id';
    const [rows] = await db.query(
      `SELECT COUNT(*) as count FROM chats 
       WHERE ${roleField} = ? AND read_flag = false AND sender_role != ?`,
      [userId, role]
    );
    return rows[0].count;
  }

  static async getConversations(userId, role) {
    const roleField = role === 'owner' ? 'owner_id' : 'customer_id';
    const otherField = role === 'owner' ? 'customer_id' : 'owner_id';
    
    const [rows] = await db.query(
      `SELECT 
         c.*,
         u.name as other_user_name,
         v.make, v.model,
         (SELECT image_url FROM vehicle_images WHERE vehicle_id = v.id AND is_sample = true LIMIT 1) as vehicle_thumbnail
       FROM chats c
       LEFT JOIN users u ON c.${otherField} = u.id
       LEFT JOIN vehicles v ON c.vehicle_id = v.id
       WHERE c.${roleField} = ? 
       AND c.id IN (SELECT MAX(id) FROM chats GROUP BY vehicle_id, ${roleField}, ${otherField})
       ORDER BY c.created_at DESC`,
      [userId]
    );
    return rows;
  }
}

module.exports = Chat;