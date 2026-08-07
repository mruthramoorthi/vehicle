const Category = require('../models/categoryModel.cjs');

const listCategories = async (req, res) => {
  try {
    const { type } = req.query; // 'in' | 'out' - filters which categories show in Add Vehicle vs Outward page
    const categories = await Category.list({ includeInactive: false, type });
    res.json({ success: true, data: categories });
  } catch (error) {
    console.error('List categories error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch categories' });
  }
};

const listAllCategories = async (req, res) => {
  try {
    const categories = await Category.list({ includeInactive: true });
    res.json({ success: true, data: categories });
  } catch (error) {
    console.error('List all categories error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch categories' });
  }
};

const createCategory = async (req, res) => {
  try {
    const { name, description, is_active, type } = req.body;

    if (!name || name.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Category name must be at least 2 characters'
      });
    }

    if (!['in', 'out'].includes(type)) {
      return res.status(400).json({
        success: false,
        message: 'Category type must be "in" (Add Vehicle) or "out" (Outward)'
      });
    }

    const id = await Category.create({ name, description, is_active, type });
    res.status(201).json({ success: true, message: 'Category created', data: { id } });
  } catch (error) {
    if (error.code === 'DUPLICATE') {
      return res.status(409).json({ success: false, message: error.message });
    }
    console.error('Create category error:', error);
    res.status(500).json({ success: false, message: 'Failed to create category' });
  }
};

const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, is_active, type } = req.body;

    if (name !== undefined && name.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Category name must be at least 2 characters'
      });
    }

    if (type !== undefined && !['in', 'out'].includes(type)) {
      return res.status(400).json({
        success: false,
        message: 'Category type must be "in" or "out"'
      });
    }

    const existing = await Category.findById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    const updated = await Category.update(id, { name, description, is_active, type });
    if (!updated) {
      return res.status(400).json({ success: false, message: 'Nothing to update' });
    }

    res.json({ success: true, message: 'Category updated' });
  } catch (error) {
    console.error('Update category error:', error);
    res.status(500).json({ success: false, message: 'Failed to update category' });
  }
};

const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;

    const existing = await Category.findById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    const inUse = await Category.isInUse(existing.id);
    if (inUse) {
      return res.status(409).json({
        success: false,
        message: 'This category is used by existing vehicle listings and cannot be deleted. Deactivate it instead.'
      });
    }

    const deviceInfo = req.headers['x-device-info'] || req.get('user-agent') || null;
    await Category.softDelete(id, { deletedBy: req.user.userId, deviceInfo });

    res.json({ success: true, message: 'Category deleted' });
  } catch (error) {
    console.error('Delete category error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete category' });
  }
};

module.exports = { listCategories, listAllCategories, createCategory, updateCategory, deleteCategory };
