const Dealer = require('../models/dealerModel.cjs');

const MOBILE_REGEX = /^\+?\d{6,15}$/;

const getDeviceInfo = (req) => req.headers['x-device-info'] || req.get('user-agent') || null;

// Accepts "9876543210, 9123456780" and returns a clean comma-separated string,
// or null + an error message if any number is invalid.
const normalizeMobileNumbers = (raw) => {
  const parts = raw.split(',').map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0) return { error: 'At least one mobile number is required' };
  for (const p of parts) {
    if (!MOBILE_REGEX.test(p)) {
      return { error: `"${p}" is not a valid mobile number` };
    }
  }
  return { value: parts.join(',') };
};

const listDealers = async (req, res) => {
  try {
    const dealers = await Dealer.list();
    res.json({ success: true, data: dealers });
  } catch (error) {
    console.error('List dealers error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch dealers' });
  }
};

const createDealer = async (req, res) => {
  try {
    const { name, mobileNumbers, address } = req.body;

    if (!name || name.trim().length < 2) {
      return res.status(400).json({ success: false, message: 'Dealer name is required' });
    }
    if (!mobileNumbers) {
      return res.status(400).json({ success: false, message: 'At least one mobile number is required' });
    }

    const normalized = normalizeMobileNumbers(mobileNumbers);
    if (normalized.error) {
      return res.status(400).json({ success: false, message: normalized.error });
    }

    const id = await Dealer.create({
      name,
      mobileNumbers: normalized.value,
      address,
      createdBy: req.user.userId
    });

    res.status(201).json({ success: true, message: 'Dealer added', data: { id } });
  } catch (error) {
    console.error('Create dealer error:', error);
    res.status(500).json({ success: false, message: 'Failed to add dealer' });
  }
};

const updateDealer = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, mobileNumbers, address } = req.body;

    const existing = await Dealer.findById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Dealer not found' });
    }

    let normalizedMobiles;
    if (mobileNumbers !== undefined) {
      const normalized = normalizeMobileNumbers(mobileNumbers);
      if (normalized.error) {
        return res.status(400).json({ success: false, message: normalized.error });
      }
      normalizedMobiles = normalized.value;
    }

    await Dealer.update(id, { name, mobileNumbers: normalizedMobiles, address });
    res.json({ success: true, message: 'Dealer updated' });
  } catch (error) {
    console.error('Update dealer error:', error);
    res.status(500).json({ success: false, message: 'Failed to update dealer' });
  }
};

const deleteDealer = async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await Dealer.findById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Dealer not found' });
    }
    await Dealer.softDelete(id, { deletedBy: req.user.userId, deviceInfo: getDeviceInfo(req) });
    res.json({ success: true, message: 'Dealer deleted' });
  } catch (error) {
    console.error('Delete dealer error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete dealer' });
  }
};

module.exports = { listDealers, createDealer, updateDealer, deleteDealer };
