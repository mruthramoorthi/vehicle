const express = require('express');
const router = express.Router();

// Import all route modules
const authRoutes = require('./authRoutes.cjs');
const vehicleRoutes = require('./vehicleRoutes.cjs');
const categoryRoutes = require('./categoryRoutes.cjs');
const dealerRoutes = require('./dealerRoutes.cjs');
const outwardRoutes = require('./outwardRoutes.cjs');
const analyticsRoutes = require('./analyticsRoutes.cjs');
const offerRoutes = require('./offerRoutes.cjs');
const interestRoutes = require('./interestRoutes.cjs');
const chatRoutes = require('./chatRoutes.cjs');

// Mount routes
router.use('/auth', authRoutes);
router.use('/vehicles', vehicleRoutes);
router.use('/categories', categoryRoutes);
router.use('/dealers', dealerRoutes);
router.use('/outward', outwardRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/offers', offerRoutes);
router.use('/interests', interestRoutes);
router.use('/chats', chatRoutes);

module.exports = router;