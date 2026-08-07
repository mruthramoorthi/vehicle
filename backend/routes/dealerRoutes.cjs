const express = require('express');
const router = express.Router();
const dealerController = require('../controllers/dealerController.cjs');
const { verifyToken, authorizeRoles } = require('../middleware/authMiddleware.cjs');

router.use(verifyToken, authorizeRoles('owner'));

router.get('/', dealerController.listDealers);
router.post('/', dealerController.createDealer);
router.put('/:id', dealerController.updateDealer);
router.delete('/:id', dealerController.deleteDealer);

module.exports = router;
