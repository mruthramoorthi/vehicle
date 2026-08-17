const Vehicle = require('../models/vehicleModel.cjs');
const Interest = require('../models/interestModel.cjs');
const Sales = require('../models/salesModel.cjs');
const path = require('path');

const getDeviceInfo = (req) => req.headers['x-device-info'] || req.get('user-agent') || null;

const createVehicle = async (req, res) => {
  try {
    const {
      make, model, year, price, category_id,
      condition_notes, mileage, status = 'available',
      fuel_type, transmission, body_type, number_of_owners,
      color, registration_number, registration_state, insurance_valid_till,
      registration_date, registered_owner_name, rc_number, rc_expiry_date,
      fc_valid_till, insurance_provider, insurance_policy_number,
      chassis_number, engine_number
    } = req.body;

    // Validate required fields
    if (!make || !model || !year || !price || !category_id) {
      return res.status(400).json({
        success: false,
        message: 'Make, model, year, price, and category are required'
      });
    }

    // Check for sample image
    if (!req.files || !req.files.sampleImage) {
      return res.status(400).json({
        success: false,
        message: 'Sample image is required'
      });
    }

    const owner_id = req.user.userId;
    const sampleImage = req.files.sampleImage[0].filename;

    // Create vehicle
    const vehicleId = await Vehicle.create({
      owner_id,
      make,
      model,
      year,
      price,
      category_id,
      condition_notes,
      mileage,
      status: req.user.role === 'seller' ? 'pending_review' : status,
      sample_image: sampleImage,
      fuel_type,
      transmission,
      body_type,
      number_of_owners,
      color,
      registration_number,
      registration_state,
      insurance_valid_till: insurance_valid_till || null,
      registration_date: registration_date || null,
      registered_owner_name,
      rc_number,
      rc_expiry_date: rc_expiry_date || null,
      fc_valid_till: fc_valid_till || null,
      insurance_provider,
      insurance_policy_number,
      chassis_number,
      engine_number
    });

    // Save sample image
    await Vehicle.addImage(vehicleId, sampleImage, true);

    // Save extra images
    if (req.files.extraImages) {
      for (const file of req.files.extraImages) {
        await Vehicle.addImage(vehicleId, file.filename, false);
      }
    }

    res.status(201).json({
      success: true,
      message: req.user.role === 'seller' 
        ? 'Listing submitted for review' 
        : 'Vehicle listed successfully',
      data: { id: vehicleId }
    });
  } catch (error) {
    console.error('Create vehicle error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create listing'
    });
  }
};

const getVehicles = async (req, res) => {
  try {
    const { company, minBudget, maxBudget, category_id } = req.query;
    
    const vehicles = await Vehicle.list({
      company,
      minBudget: minBudget ? parseFloat(minBudget) : null,
      maxBudget: maxBudget ? parseFloat(maxBudget) : null,
      category_id
    });

    res.json({
      success: true,
      data: vehicles
    });
  } catch (error) {
    console.error('List vehicles error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch vehicles'
    });
  }
};

const getVehicleDetail = async (req, res) => {
  try {
    const { id } = req.params;
    const { deviceId } = req.query;
    
    const vehicle = await Vehicle.findById(id);
    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: 'Vehicle not found'
      });
    }

    // Only counts once per device, and only for customer views
    await Vehicle.recordView(id, {
      deviceId,
      userId: req.user?.userId,
      role: req.user?.role
    });

    const images = await Vehicle.getImages(id);
    const interestCounts = await Interest.getCounts(id);
    const interests = await Interest.getByVehicle(id);
    const features = await Vehicle.getFeatures(id);

    // Check if user has expressed interest
    let hasInterested = false;
    if (req.user) {
      hasInterested = await Interest.hasInterested(req.user.userId, id);
    }

    // Determine which fields to show
    const isOwner = req.user && req.user.userId === vehicle.owner_id;
    const showExpanded = hasInterested || isOwner;

    const response = {
      ...vehicle,
      images,
      interestCounts,
      interests,
      features,
      isOwner,
      hasInterested,
      showExpanded
    };

    // Hide sensitive fields if not expanded
    if (!showExpanded) {
      delete response.owner_email;
      delete response.condition_notes;
      delete response.mileage;
      delete response.registration_number;
      delete response.rc_number;
      delete response.chassis_number;
      delete response.engine_number;
      delete response.insurance_policy_number;
      delete response.registered_owner_name;
    }

    res.json({
      success: true,
      data: response
    });
  } catch (error) {
    console.error('Vehicle detail error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch vehicle details'
    });
  }
};

const updateVehicleStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      status,
      booking_date,
      booking_time,
      advance_flag,
      advance_amount
    } = req.body;

    const vehicle = await Vehicle.findById(id);
    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: 'Vehicle not found'
      });
    }

    if (vehicle.owner_id !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: 'You are not the owner of this vehicle'
      });
    }

    const updates = { status };
    if (booking_date) updates.booking_date = booking_date;
    if (booking_time) updates.booking_time = booking_time;
    if (advance_flag !== undefined) updates.advance_flag = advance_flag;
    if (advance_amount !== undefined) updates.advance_amount = advance_amount;

    await Vehicle.update(id, updates);

    // If status is 'sold', create sales record
    if (status === 'sold') {
      await Sales.create({
        vehicle_id: id,
        owner_id: req.user.userId,
        sold_price: vehicle.price,
        sold_date: new Date()
      });
    }

    res.json({
      success: true,
      message: `Vehicle status updated to ${status}`
    });
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update vehicle status'
    });
  }
};

const updateVehicle = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      make, model, year, price, category_id,
      condition_notes, mileage,
      fuel_type, transmission, body_type, number_of_owners,
      color, registration_number, registration_state, insurance_valid_till,
      registration_date, registered_owner_name, rc_number, rc_expiry_date,
      fc_valid_till, insurance_provider, insurance_policy_number,
      chassis_number, engine_number
    } = req.body;

    const vehicle = await Vehicle.findById(id);
    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: 'Vehicle not found'
      });
    }

    if (vehicle.owner_id !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: 'You are not the owner of this listing'
      });
    }

    if (!make || !model || !year || !price || !category_id) {
      return res.status(400).json({
        success: false,
        message: 'Make, model, year, price, and category are required'
      });
    }

    const updates = {
      make, model, year, price, category_id, condition_notes, mileage,
      fuel_type, transmission, body_type, number_of_owners,
      color, registration_number, registration_state,
      insurance_valid_till: insurance_valid_till || null,
      registration_date: registration_date || null,
      registered_owner_name, rc_number,
      rc_expiry_date: rc_expiry_date || null,
      fc_valid_till: fc_valid_till || null,
      insurance_provider, insurance_policy_number,
      chassis_number, engine_number
    };

    // Sample image is optional on edit - only replace it if a new one was uploaded
    if (req.files && req.files.sampleImage) {
      const newSample = req.files.sampleImage[0].filename;
      updates.sample_image = newSample;
      await Vehicle.addImage(id, newSample, true);
    }

    if (req.files && req.files.extraImages) {
      for (const file of req.files.extraImages) {
        await Vehicle.addImage(id, file.filename, false);
      }
    }

    await Vehicle.update(id, updates);

    res.json({
      success: true,
      message: 'Listing updated successfully'
    });
  } catch (error) {
    console.error('Update vehicle error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update listing'
    });
  }
};

const deleteVehicle = async (req, res) => {
  try {
    const { id } = req.params;

    const vehicle = await Vehicle.findById(id);
    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: 'Vehicle not found'
      });
    }

    if (vehicle.owner_id !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: 'You are not the owner of this listing'
      });
    }

    await Vehicle.softDelete(id, {
      deletedBy: req.user.userId,
      deviceInfo: getDeviceInfo(req)
    });

    res.json({
      success: true,
      message: 'Listing deleted'
    });
  } catch (error) {
    console.error('Delete vehicle error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete listing'
    });
  }
};

const getMyListings = async (req, res) => {
  try {
    const vehicles = await Vehicle.getByOwner(req.user.userId);
    res.json({
      success: true,
      data: vehicles
    });
  } catch (error) {
    console.error('My listings error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch your listings'
    });
  }
};

const getPendingListings = async (req, res) => {
  try {
    const listings = await Vehicle.getPendingListings();
    res.json({
      success: true,
      data: listings
    });
  } catch (error) {
    console.error('Pending listings error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch pending listings'
    });
  }
};

const approveListing = async (req, res) => {
  try {
    const { id } = req.params;
    const { approve } = req.body;

    const vehicle = await Vehicle.findById(id);
    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: 'Vehicle not found'
      });
    }

    if (vehicle.status !== 'pending_review') {
      return res.status(400).json({
        success: false,
        message: 'This listing is not pending review'
      });
    }

    const newStatus = approve ? 'available' : 'rejected';
    await Vehicle.update(id, { status: newStatus });

    res.json({
      success: true,
      message: `Listing ${approve ? 'approved' : 'rejected'}`
    });
  } catch (error) {
    console.error('Approve listing error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process listing'
    });
  }
};

const getVehicleViewers = async (req, res) => {
  try {
    const { id } = req.params;

    const vehicle = await Vehicle.findById(id);
    if (!vehicle) {
      return res.status(404).json({ success: false, message: 'Vehicle not found' });
    }
    if (vehicle.owner_id !== req.user.userId) {
      return res.status(403).json({ success: false, message: 'You are not the owner of this vehicle' });
    }

    const data = await Vehicle.getViewers(id);
    res.json({
      success: true,
      data: {
        vehicle: { id: vehicle.id, make: vehicle.make, model: vehicle.model, year: vehicle.year },
        ...data
      }
    });
  } catch (error) {
    console.error('Get vehicle viewers error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch viewers' });
  }
};

// Replace this vehicle's selected feature values (from the Vehicle Features
// Master). Body: { features: [{ detail_type_id, option_id }, ...] }
const updateVehicleFeatures = async (req, res) => {
  try {
    const { id } = req.params;
    const { features } = req.body;

    if (!Array.isArray(features)) {
      return res.status(400).json({ success: false, message: 'features must be an array' });
    }

    const vehicle = await Vehicle.findById(id);
    if (!vehicle) {
      return res.status(404).json({ success: false, message: 'Vehicle not found' });
    }
    if (vehicle.owner_id !== req.user.userId) {
      return res.status(403).json({ success: false, message: 'You are not the owner of this listing' });
    }

    await Vehicle.setFeatures(id, features);
    res.json({ success: true, message: 'Vehicle features updated' });
  } catch (error) {
    console.error('Update vehicle features error:', error);
    res.status(500).json({ success: false, message: 'Failed to update vehicle features' });
  }
};

module.exports = {
  createVehicle,
  getVehicles,
  getVehicleDetail,
  getVehicleViewers,
  updateVehicleStatus,
  updateVehicle,
  updateVehicleFeatures,
  deleteVehicle,
  getMyListings,
  getPendingListings,
  approveListing
};
