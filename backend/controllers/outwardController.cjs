const Outward = require('../models/outwardModel.cjs');
const Vehicle = require('../models/vehicleModel.cjs');

const getDeviceInfo = (req) => req.headers['x-device-info'] || req.get('user-agent') || null;

const PAYMENT_METHODS = ['cash', 'card', 'upi', 'bank_transfer', 'cheque', 'other'];

const getStock = async (req, res) => {
  try {
    const { q, category } = req.query;
    
    const stock = await Outward.searchStock({ 
      q, 
      category, 
      ownerId: req.user.userId 
    });
    
    
    res.json({ success: true, data: stock });
  } catch (error) {
    console.error('Get stock error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch stock', error: error.message });
  }
};

const getOutwardById = async (req, res) => {
  try {
    const { id } = req.params;
    const outward = await Outward.getById(id);
    
    if (!outward) {
      return res.status(404).json({ success: false, message: 'Outward record not found' });
    }

    // Check if vehicle belongs to this owner
    if (outward.owner_id !== req.user.userId) {
      return res.status(403).json({ success: false, message: 'You do not have permission to view this record' });
    }

    const payments = await Outward.getPayments(id);
    outward.payments = payments;

    res.json({ success: true, data: outward });
  } catch (error) {
    console.error('Get outward by id error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch outward record' });
  }
};

const createOutward = async (req, res) => {
  try {
    const {
      vehicle_id, party_type, dealer_id,
      customer_name, customer_mobile, category_id,
      sale_amount, discount, commission, round_off, tax_amount,
      sold_date, sold_time, notes, payments
    } = req.body;


    // --- Mandatory field checks ---
    if (!vehicle_id) {
      return res.status(400).json({ success: false, message: 'Vehicle is required' });
    }
    if (!sold_date || !sold_time) {
      return res.status(400).json({ success: false, message: 'Date and time of sale are required' });
    }
    if (sale_amount === undefined || sale_amount === null || isNaN(Number(sale_amount))) {
      return res.status(400).json({ success: false, message: 'Sale amount is required' });
    }
    if (!Array.isArray(payments) || payments.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one payment method is required' });
    }
    for (const p of payments) {
      if (!PAYMENT_METHODS.includes(p.method)) {
        return res.status(400).json({ success: false, message: `Invalid payment method: ${p.method}` });
      }
      if (p.amount === undefined || isNaN(Number(p.amount)) || Number(p.amount) <= 0) {
        return res.status(400).json({ success: false, message: 'Each payment must have a valid amount' });
      }
    }

    // Party type is required for sales
    if (!party_type || !['customer', 'dealer'].includes(party_type)) {
      return res.status(400).json({ success: false, message: 'Party type (customer or dealer) is required' });
    }
    if (party_type === 'dealer' && !dealer_id) {
      return res.status(400).json({ success: false, message: 'Please select a dealer' });
    }
    if (party_type === 'customer' && (!customer_name || !customer_mobile)) {
      return res.status(400).json({ success: false, message: 'Customer name and mobile number are required' });
    }

    const vehicle = await Vehicle.findById(vehicle_id);
    
    if (!vehicle) {
      return res.status(404).json({ success: false, message: 'Vehicle not found' });
    }
    if (vehicle.owner_id !== req.user.userId) {
      return res.status(403).json({ success: false, message: 'You are not the owner of this vehicle' });
    }
    if (vehicle.status === 'sold') {
      return res.status(409).json({ success: false, message: 'This vehicle has already been marked as sold' });
    }

    const saleAmt = Number(sale_amount) || 0;
    const discountAmt = Number(discount) || 0;
    const commissionAmt = Number(commission) || 0;
    const roundOffAmt = Number(round_off) || 0;
    const taxAmt = Number(tax_amount) || 0;
    const finalAmount = Number((saleAmt - discountAmt - commissionAmt + taxAmt + roundOffAmt).toFixed(2));

    const paymentTotal = Number(payments.reduce((sum, p) => sum + Number(p.amount), 0).toFixed(2));
    if (Math.abs(paymentTotal - finalAmount) > 0.01) {
      return res.status(400).json({
        success: false,
        message: `Payment total (${paymentTotal}) must match the final amount (${finalAmount})`
      });
    }

    const outwardId = await Outward.create({
      vehicle_id,
      party_type,
      dealer_id: party_type === 'dealer' ? dealer_id : null,
      customer_name: party_type === 'customer' ? customer_name : null,
      customer_mobile: party_type === 'customer' ? customer_mobile : null,
      category_id: category_id || null,
      sale_amount: saleAmt,
      discount: discountAmt,
      commission: commissionAmt,
      round_off: roundOffAmt,
      tax_amount: taxAmt,
      final_amount: finalAmount,
      sold_date,
      sold_time,
      notes,
      created_by: req.user.userId,
      device_info: getDeviceInfo(req),
      payments
    });

    res.status(201).json({
      success: true,
      message: 'Vehicle marked as sold',
      data: { id: outwardId, final_amount: finalAmount }
    });
  } catch (error) {
    console.error('Create outward error:', error);
    res.status(500).json({ success: false, message: 'Failed to record outward transaction', error: error.message });
  }
};

const updateOutward = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      party_type, dealer_id, customer_name, customer_mobile,
      category_id, sale_amount, discount, commission, round_off,
      tax_amount, sold_date, sold_time, notes, payments
    } = req.body;

    // Check if outward exists and belongs to owner
    const existing = await Outward.getById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Outward record not found' });
    }
    if (existing.owner_id !== req.user.userId) {
      return res.status(403).json({ success: false, message: 'You do not have permission to update this record' });
    }

    // Validate required fields
    if (!sold_date || !sold_time) {
      return res.status(400).json({ success: false, message: 'Date and time of sale are required' });
    }
    if (sale_amount === undefined || sale_amount === null || isNaN(Number(sale_amount))) {
      return res.status(400).json({ success: false, message: 'Sale amount is required' });
    }
    if (!party_type || !['customer', 'dealer'].includes(party_type)) {
      return res.status(400).json({ success: false, message: 'Party type is required' });
    }
    if (party_type === 'dealer' && !dealer_id) {
      return res.status(400).json({ success: false, message: 'Please select a dealer' });
    }
    if (party_type === 'customer' && (!customer_name || !customer_mobile)) {
      return res.status(400).json({ success: false, message: 'Customer name and mobile number are required' });
    }
    if (!Array.isArray(payments) || payments.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one payment method is required' });
    }

    const saleAmt = Number(sale_amount) || 0;
    const discountAmt = Number(discount) || 0;
    const commissionAmt = Number(commission) || 0;
    const roundOffAmt = Number(round_off) || 0;
    const taxAmt = Number(tax_amount) || 0;
    const finalAmount = Number((saleAmt - discountAmt - commissionAmt + taxAmt + roundOffAmt).toFixed(2));

    const paymentTotal = Number(payments.reduce((sum, p) => sum + Number(p.amount), 0).toFixed(2));
    if (Math.abs(paymentTotal - finalAmount) > 0.01) {
      return res.status(400).json({
        success: false,
        message: `Payment total (${paymentTotal}) must match the final amount (${finalAmount})`
      });
    }

    await Outward.update(id, {
      party_type,
      dealer_id: party_type === 'dealer' ? dealer_id : null,
      customer_name: party_type === 'customer' ? customer_name : null,
      customer_mobile: party_type === 'customer' ? customer_mobile : null,
      category_id: category_id || null,
      sale_amount: saleAmt,
      discount: discountAmt,
      commission: commissionAmt,
      round_off: roundOffAmt,
      tax_amount: taxAmt,
      final_amount: finalAmount,
      sold_date,
      sold_time,
      notes,
      payments
    });

    res.json({
      success: true,
      message: 'Outward record updated successfully'
    });
  } catch (error) {
    console.error('Update outward error:', error);
    res.status(500).json({ success: false, message: 'Failed to update outward record' });
  }
};

const cancelOutward = async (req, res) => {
  try {
    const { id } = req.params;

    const existing = await Outward.getById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Outward record not found' });
    }
    if (existing.owner_id !== req.user.userId) {
      return res.status(403).json({ success: false, message: 'You do not have permission to cancel this record' });
    }

    await Outward.cancel(id, req.user.userId, getDeviceInfo(req));

    res.json({
      success: true,
      message: 'Outward record cancelled successfully. Vehicle status reverted to available.'
    });
  } catch (error) {
    console.error('Cancel outward error:', error);
    res.status(500).json({ success: false, message: 'Failed to cancel outward record' });
  }
};

const getHistory = async (req, res) => {
  try {
    const history = await Outward.getHistory(req.user.userId);
    
    // Get payments for each outward
    for (const h of history) {
      h.payments = await Outward.getPayments(h.id);
    }
    
    res.json({ success: true, data: history });
  } catch (error) {
    console.error('Outward history error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch outward history' });
  }
};

const generateReceipt = async (req, res) => {
  try {
    const { id } = req.params;
    const outward = await Outward.getById(id);
    
    if (!outward) {
      return res.status(404).json({ success: false, message: 'Outward record not found' });
    }
    if (outward.owner_id !== req.user.userId) {
      return res.status(403).json({ success: false, message: 'You do not have permission to view this record' });
    }

    const payments = await Outward.getPayments(id);
    outward.payments = payments;

    // Return data for receipt generation
    res.json({ success: true, data: outward });
  } catch (error) {
    console.error('Generate receipt error:', error);
    res.status(500).json({ success: false, message: 'Failed to generate receipt' });
  }
};

module.exports = { 
  getStock, 
  getOutwardById,
  createOutward, 
  updateOutward,
  cancelOutward,
  getHistory,
  generateReceipt
};