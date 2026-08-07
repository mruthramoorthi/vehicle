const express = require('express');
const router = express.Router();
const outwardController = require('../controllers/outwardController.cjs');
const { verifyToken, authorizeRoles } = require('../middleware/authMiddleware.cjs');

router.use(verifyToken, authorizeRoles('owner'));

router.get('/stock', outwardController.getStock);
router.get('/history', outwardController.getHistory);
router.get('/:id', outwardController.getOutwardById);
router.get('/:id/receipt', outwardController.generateReceipt);
router.post('/', outwardController.createOutward);
router.put('/:id', outwardController.updateOutward);
router.delete('/:id', outwardController.cancelOutward);

module.exports = router;