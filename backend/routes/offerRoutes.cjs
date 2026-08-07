const express = require('express');
const router = express.Router();
const offerController = require('../controllers/offerController.cjs');
const { verifyToken, authorizeRoles } = require('../middleware/authMiddleware.cjs');

router.post('/', verifyToken, authorizeRoles('customer'), offerController.createOffer);
router.get('/my', verifyToken, authorizeRoles('customer'), offerController.getMyOffers);
router.get('/pending', verifyToken, authorizeRoles('owner'), offerController.getPendingOffers);
router.get('/all', verifyToken, authorizeRoles('owner'), offerController.getAllOffers);

// Accept / reject / counter - usable by either the owner or the customer on
// that specific offer (ownership/turn checked inside the controller)
router.patch('/:id/respond', verifyToken, authorizeRoles('owner', 'customer'), offerController.respondToOffer);

module.exports = router;
