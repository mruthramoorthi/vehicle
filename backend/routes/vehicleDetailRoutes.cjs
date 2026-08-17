const express = require('express');
const router = express.Router();
const vehicleDetailController = require('../controllers/vehicleDetailController.cjs');
const { verifyToken, authorizeRoles } = require('../middleware/authMiddleware.cjs');

// ---------- Vehicle Details Master (categories) ----------
router.get('/types', vehicleDetailController.listDetailTypes);
router.get('/types/all', verifyToken, authorizeRoles('owner'), vehicleDetailController.listAllDetailTypes);
router.post('/types', verifyToken, authorizeRoles('owner'), vehicleDetailController.createDetailType);
router.put('/types/:id', verifyToken, authorizeRoles('owner'), vehicleDetailController.updateDetailType);
router.delete('/types/:id', verifyToken, authorizeRoles('owner'), vehicleDetailController.deleteDetailType);

// ---------- Vehicle Features Master (options per category) ----------
router.get('/options', vehicleDetailController.listDetailOptions);
router.get('/options/all', verifyToken, authorizeRoles('owner'), vehicleDetailController.listAllDetailOptions);
router.post('/options', verifyToken, authorizeRoles('owner'), vehicleDetailController.createDetailOption);
router.put('/options/:id', verifyToken, authorizeRoles('owner'), vehicleDetailController.updateDetailOption);
router.delete('/options/:id', verifyToken, authorizeRoles('owner'), vehicleDetailController.deleteDetailOption);

module.exports = router;
