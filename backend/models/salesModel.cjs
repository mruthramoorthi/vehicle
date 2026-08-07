const db = require('../config/db.cjs');

// Sourced from vehicle_outward (the Outward/sold-scrap feature) - this is the
// real record of sales now, replacing the older, unused `sales` table.
class Sales {
  static async getAggregated(ownerId, range = 'monthly', from = null, to = null) {
    let dateFormat;
    switch (range) {
      case 'weekly':
        dateFormat = '%x-W%v';
        break;
      case 'monthly':
        dateFormat = '%Y-%m';
        break;
      case 'yearly':
        dateFormat = '%Y';
        break;
      default:
        dateFormat = '%Y-%m-%d';
    }

    let query = `
      SELECT 
        DATE_FORMAT(o.sold_date, ?) as period,
        COUNT(*) as totalSales,
        SUM(o.final_amount) as totalRevenue
      FROM vehicle_outward o
      LEFT JOIN vehicles v ON o.vehicle_id = v.id
      WHERE v.owner_id = ? AND o.deleted_at IS NULL
    `;
    const params = [dateFormat, ownerId];

    if (from && to) {
      query += ' AND o.sold_date BETWEEN ? AND ?';
      params.push(from, to);
    }

    query += ' GROUP BY period ORDER BY period ASC';

    const [rows] = await db.query(query, params);
    return rows;
  }

  static async getTotalRevenue(ownerId) {
    const [rows] = await db.query(
      `SELECT SUM(o.final_amount) as totalRevenue, COUNT(*) as totalSales
       FROM vehicle_outward o
       LEFT JOIN vehicles v ON o.vehicle_id = v.id
       WHERE v.owner_id = ? AND o.deleted_at IS NULL`,
      [ownerId]
    );
    return rows[0] || { totalRevenue: 0, totalSales: 0 };
  }
}

module.exports = Sales;
