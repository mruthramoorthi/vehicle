const express = require('express');
const router = express.Router();
const vehicleController = require('../controllers/vehicleController.cjs');
const { verifyToken, optionalAuth, authorizeRoles } = require('../middleware/authMiddleware.cjs');
const upload = require('../middleware/uploadMiddleware.cjs');

// Public routes
router.get('/', vehicleController.getVehicles);
router.get('/:id', optionalAuth, vehicleController.getVehicleDetail);

// Protected routes
router.post(
  '/',
  verifyToken,
  authorizeRoles('owner', 'seller'),
  upload.fields([
    { name: 'sampleImage', maxCount: 1 },
    { name: 'extraImages', maxCount: 10 }
  ]),
  vehicleController.createVehicle
);

router.put(
  '/:id',
  verifyToken,
  authorizeRoles('owner', 'seller'),
  upload.fields([
    { name: 'sampleImage', maxCount: 1 },
    { name: 'extraImages', maxCount: 10 }
  ]),
  vehicleController.updateVehicle
);

router.delete(
  '/:id',
  verifyToken,
  authorizeRoles('owner', 'seller'),
  vehicleController.deleteVehicle
);

router.get(
  '/:id/viewers',
  verifyToken,
  authorizeRoles('owner'),
  vehicleController.getVehicleViewers
);

router.put(
  '/:id/features',
  verifyToken,
  authorizeRoles('owner', 'seller'),
  vehicleController.updateVehicleFeatures
);

router.patch(
  '/:id/status',
  verifyToken,
  authorizeRoles('owner'),
  vehicleController.updateVehicleStatus
);

router.get(
  '/my/listings',
  verifyToken,
  authorizeRoles('owner', 'seller'),
  vehicleController.getMyListings
);

router.get(
  '/pending/listings',
  verifyToken,
  authorizeRoles('owner'),
  vehicleController.getPendingListings
);

router.patch(
  '/:id/approve',
  verifyToken,
  authorizeRoles('owner'),
  vehicleController.approveListing
);

module.exports = router;
