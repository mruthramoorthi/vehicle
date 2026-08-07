const Sales = require('../models/salesModel.cjs');
const User = require('../models/userModel.cjs');
const Vehicle = require('../models/vehicleModel.cjs');

const getSalesData = async (req, res) => {
  try {
    const { range = 'monthly', from, to } = req.query;

    const salesData = await Sales.getAggregated(
      req.user.userId,
      range,
      from,
      to
    );

    const total = await Sales.getTotalRevenue(req.user.userId);

    res.json({
      success: true,
      data: {
        sales: salesData,
        totalSales: total.totalSales || 0,
        totalRevenue: total.totalRevenue || 0
      }
    });
  } catch (error) {
    console.error('Sales data error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch sales data'
    });
  }
};

const getUserMetrics = async (req, res) => {
  try {
    const totalUsers = await User.getTotalUsers();

    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 30);

    const signups = await User.getUserSignups(startDate, endDate);

    const vehicles = await Vehicle.list({});
    const activeCount = vehicles.length;

    res.json({
      success: true,
      data: {
        totalUsers,
        signups: signups || [],
        activeListings: activeCount
      }
    });
  } catch (error) {
    console.error('User metrics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user metrics'
    });
  }
};

module.exports = {
  getSalesData,
  getUserMetrics
};