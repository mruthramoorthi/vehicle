const Offer = require('../models/offerModel.cjs');
const Vehicle = require('../models/vehicleModel.cjs');

const createOffer = async (req, res) => {
  try {
    const { vehicle_id, offer_amount } = req.body;

    if (!vehicle_id || !offer_amount) {
      return res.status(400).json({
        success: false,
        message: 'Vehicle ID and offer amount are required'
      });
    }

    const vehicle = await Vehicle.findById(vehicle_id);
    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: 'Vehicle not found'
      });
    }

    if (vehicle.status !== 'available') {
      return res.status(400).json({
        success: false,
        message: 'This vehicle is not available for offers'
      });
    }

    if (vehicle.owner_id === req.user.userId) {
      return res.status(400).json({
        success: false,
        message: 'You cannot make an offer on your own vehicle'
      });
    }

    const offerId = await Offer.create({
      vehicle_id,
      customer_id: req.user.userId,
      offer_amount
    });

    res.status(201).json({
      success: true,
      data: { id: offerId }
    });
  } catch (error) {
    console.error('Create offer error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to submit offer'
    });
  }
};

// Unified accept / reject / counter action, usable by either the owner or the
// customer on an offer - whoever it is NOT currently "their turn" gets blocked.
const respondToOffer = async (req, res) => {
  try {
    const { id } = req.params;
    const { action, counter_amount } = req.body;

    if (!['accept', 'reject', 'counter'].includes(action)) {
      return res.status(400).json({
        success: false,
        message: 'Action must be "accept", "reject", or "counter"'
      });
    }

    const offer = await Offer.findById(id);
    if (!offer) {
      return res.status(404).json({ success: false, message: 'Offer not found' });
    }

    if (!['pending', 'countered'].includes(offer.status)) {
      return res.status(400).json({ success: false, message: 'This offer is already closed' });
    }

    const isOwner = offer.owner_id === req.user.userId;
    const isCustomer = offer.customer_id === req.user.userId;

    if (!isOwner && !isCustomer) {
      return res.status(403).json({ success: false, message: 'You are not part of this offer' });
    }

    // Whose turn is it?
    const ownersTurn = offer.status === 'pending' || (offer.status === 'countered' && offer.last_action_by === 'customer');
    const customersTurn = offer.status === 'countered' && offer.last_action_by === 'owner';

    if (isOwner && !ownersTurn) {
      return res.status(400).json({ success: false, message: 'Waiting on the customer to respond' });
    }
    if (isCustomer && !customersTurn) {
      return res.status(400).json({ success: false, message: 'Waiting on the owner to respond' });
    }

    let updated = false;
    let finalPrice = null;

    if (action === 'accept') {
      updated = await Offer.accept(id);
      finalPrice = offer.status === 'countered' ? offer.counter_amount : offer.offer_amount;
      if (updated) {
        await Vehicle.update(offer.vehicle_id, { status: 'booked' });
      }
    } else if (action === 'reject') {
      updated = await Offer.reject(id);
    } else if (action === 'counter') {
      const amt = Number(counter_amount);
      if (!counter_amount || isNaN(amt) || amt <= 0) {
        return res.status(400).json({ success: false, message: 'A valid counter amount is required' });
      }
      updated = await Offer.counter(id, amt, isOwner ? 'owner' : 'customer');
    }

    if (!updated) {
      return res.status(400).json({ success: false, message: 'This offer is no longer open to respond to' });
    }

    res.json({
      success: true,
      message: action === 'accept' ? 'Offer accepted' : action === 'reject' ? 'Offer rejected' : 'Counter-offer sent',
      data: finalPrice !== null ? { final_price: finalPrice } : undefined
    });
  } catch (error) {
    console.error('Respond to offer error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to respond to offer'
    });
  }
};

const getMyOffers = async (req, res) => {
  try {
    const offers = await Offer.findByCustomer(req.user.userId);
    res.json({
      success: true,
      data: offers
    });
  } catch (error) {
    console.error('My offers error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch your offers'
    });
  }
};

const getPendingOffers = async (req, res) => {
  try {
    const offers = await Offer.getActionableByOwner(req.user.userId);
    res.json({
      success: true,
      data: offers
    });
  } catch (error) {
    console.error('Pending offers error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch pending offers'
    });
  }
};

const getAllOffers = async (req, res) => {
  try {
    const offers = await Offer.getAllByOwner(req.user.userId);
    res.json({
      success: true,
      data: offers
    });
  } catch (error) {
    console.error('All offers error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch offers'
    });
  }
};

module.exports = {
  createOffer,
  respondToOffer,
  getMyOffers,
  getPendingOffers,
  getAllOffers
};
