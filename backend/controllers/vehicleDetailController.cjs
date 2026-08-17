const VehicleDetailType = require('../models/vehicleDetailTypeModel.cjs');
const VehicleDetailOption = require('../models/vehicleDetailOptionModel.cjs');

const getDeviceInfo = (req) => req.headers['x-device-info'] || req.get('user-agent') || null;

// ---------- Vehicle Details Master (detail type categories) ----------

const listDetailTypes = async (req, res) => {
  try {
    const types = await VehicleDetailType.list({ includeInactive: false });
    res.json({ success: true, data: types });
  } catch (error) {
    console.error('List detail types error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch detail types' });
  }
};

const listAllDetailTypes = async (req, res) => {
  try {
    const types = await VehicleDetailType.list({ includeInactive: true });
    res.json({ success: true, data: types });
  } catch (error) {
    console.error('List all detail types error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch detail types' });
  }
};

const createDetailType = async (req, res) => {
  try {
    const { name, description, is_active } = req.body;
    if (!name || name.trim().length < 2) {
      return res.status(400).json({ success: false, message: 'Name must be at least 2 characters' });
    }
    const id = await VehicleDetailType.create({ name, description, is_active });
    res.status(201).json({ success: true, message: 'Detail type created', data: { id } });
  } catch (error) {
    if (error.code === 'DUPLICATE') {
      return res.status(409).json({ success: false, message: error.message });
    }
    console.error('Create detail type error:', error);
    res.status(500).json({ success: false, message: 'Failed to create detail type' });
  }
};

const updateDetailType = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, is_active } = req.body;

    if (name !== undefined && name.trim().length < 2) {
      return res.status(400).json({ success: false, message: 'Name must be at least 2 characters' });
    }

    const existing = await VehicleDetailType.findById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Detail type not found' });
    }

    const updated = await VehicleDetailType.update(id, { name, description, is_active });
    if (!updated) {
      return res.status(400).json({ success: false, message: 'Nothing to update' });
    }

    res.json({ success: true, message: 'Detail type updated' });
  } catch (error) {
    console.error('Update detail type error:', error);
    res.status(500).json({ success: false, message: 'Failed to update detail type' });
  }
};

const deleteDetailType = async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await VehicleDetailType.findById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Detail type not found' });
    }

    const inUse = await VehicleDetailType.isInUse(id);
    if (inUse) {
      return res.status(409).json({
        success: false,
        message: 'This detail type has feature options under it. Delete those first, or deactivate this instead.'
      });
    }

    await VehicleDetailType.softDelete(id, { deletedBy: req.user.userId, deviceInfo: getDeviceInfo(req) });
    res.json({ success: true, message: 'Detail type deleted' });
  } catch (error) {
    console.error('Delete detail type error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete detail type' });
  }
};

// ---------- Vehicle Features Master (options per detail type) ----------

const listDetailOptions = async (req, res) => {
  try {
    const { detailTypeId } = req.query;
    const data = detailTypeId
      ? await VehicleDetailOption.listByType(detailTypeId, { includeInactive: false })
      : await VehicleDetailOption.listAll({ includeInactive: false });
    res.json({ success: true, data });
  } catch (error) {
    console.error('List detail options error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch feature options' });
  }
};

const listAllDetailOptions = async (req, res) => {
  try {
    const data = await VehicleDetailOption.listAll({ includeInactive: true });
    res.json({ success: true, data });
  } catch (error) {
    console.error('List all detail options error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch feature options' });
  }
};

const createDetailOption = async (req, res) => {
  try {
    const { detail_type_id, option_value, is_active } = req.body;

    if (!detail_type_id) {
      return res.status(400).json({ success: false, message: 'Please select a detail type' });
    }
    if (!option_value || option_value.trim().length < 1) {
      return res.status(400).json({ success: false, message: 'Option value is required' });
    }

    const detailType = await VehicleDetailType.findById(detail_type_id);
    if (!detailType) {
      return res.status(404).json({ success: false, message: 'Selected detail type not found' });
    }

    const id = await VehicleDetailOption.create({ detail_type_id, option_value, is_active });
    res.status(201).json({ success: true, message: 'Feature option added', data: { id } });
  } catch (error) {
    if (error.code === 'DUPLICATE') {
      return res.status(409).json({ success: false, message: error.message });
    }
    console.error('Create detail option error:', error);
    res.status(500).json({ success: false, message: 'Failed to add feature option' });
  }
};

const updateDetailOption = async (req, res) => {
  try {
    const { id } = req.params;
    const { option_value, is_active } = req.body;

    if (option_value !== undefined && option_value.trim().length < 1) {
      return res.status(400).json({ success: false, message: 'Option value is required' });
    }

    const existing = await VehicleDetailOption.findById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Feature option not found' });
    }

    const updated = await VehicleDetailOption.update(id, { option_value, is_active });
    if (!updated) {
      return res.status(400).json({ success: false, message: 'Nothing to update' });
    }

    res.json({ success: true, message: 'Feature option updated' });
  } catch (error) {
    console.error('Update detail option error:', error);
    res.status(500).json({ success: false, message: 'Failed to update feature option' });
  }
};

const deleteDetailOption = async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await VehicleDetailOption.findById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Feature option not found' });
    }

    await VehicleDetailOption.softDelete(id, { deletedBy: req.user.userId, deviceInfo: getDeviceInfo(req) });
    res.json({ success: true, message: 'Feature option deleted' });
  } catch (error) {
    console.error('Delete detail option error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete feature option' });
  }
};

module.exports = {
  listDetailTypes,
  listAllDetailTypes,
  createDetailType,
  updateDetailType,
  deleteDetailType,
  listDetailOptions,
  listAllDetailOptions,
  createDetailOption,
  updateDetailOption,
  deleteDetailOption
};
