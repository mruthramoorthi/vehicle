const express = require('express');
const router = express.Router();
const { verifyToken, authorizeRoles } = require('../middleware/authMiddleware.cjs');
const analyticsController = require('../controllers/analyticsController.cjs');

router.get('/sales', verifyToken, authorizeRoles('owner'), analyticsController.getSalesData);
router.get('/users', verifyToken, authorizeRoles('owner'), analyticsController.getUserMetrics);

module.exports = router;
