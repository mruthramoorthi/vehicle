const express = require('express');
const router = express.Router();
const interestController = require('../controllers/interestController.cjs');
const { verifyToken } = require('../middleware/authMiddleware.cjs');

router.post('/', verifyToken, interestController.createInterest);
router.delete('/:id', verifyToken, interestController.deleteComment);
router.get('/vehicle/:vehicleId', interestController.getVehicleInterests);

module.exports = router;