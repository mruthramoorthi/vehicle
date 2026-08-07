const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categoryController.cjs');
const { verifyToken, authorizeRoles } = require('../middleware/authMiddleware.cjs');

// Public - active categories only (used by the Add/Edit vehicle form)
router.get('/', categoryController.listCategories);

// Owner-only category master management
router.get('/all', verifyToken, authorizeRoles('owner'), categoryController.listAllCategories);
router.post('/', verifyToken, authorizeRoles('owner'), categoryController.createCategory);
router.put('/:id', verifyToken, authorizeRoles('owner'), categoryController.updateCategory);
router.delete('/:id', verifyToken, authorizeRoles('owner'), categoryController.deleteCategory);

module.exports = router;
