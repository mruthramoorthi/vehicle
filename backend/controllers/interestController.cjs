const Interest = require('../models/interestModel.cjs');
const Vehicle = require('../models/vehicleModel.cjs');

const createInterest = async (req, res) => {
  try {
    const { vehicle_id, type, comment_text } = req.body;

    if (!vehicle_id || !type) {
      return res.status(400).json({
        success: false,
        message: 'Vehicle ID and type are required'
      });
    }

    if (!['like', 'interest', 'share', 'comment'].includes(type)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid interest type'
      });
    }

    if (type === 'comment' && !comment_text) {
      return res.status(400).json({
        success: false,
        message: 'Comment text is required for comments'
      });
    }

    const vehicle = await Vehicle.findById(vehicle_id);
    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: 'Vehicle not found'
      });
    }

    // Check if already liked/interested
    if (type !== 'comment' && type !== 'share') {
      const existing = await Interest.findByUserAndVehicle(
        req.user.userId,
        vehicle_id
      );
      const existingAction = existing.find(i => i.type === type);
      if (existingAction) {
        return res.status(400).json({
          success: false,
          message: `You already ${type}d this vehicle`
        });
      }
    }

    const interestId = await Interest.create({
      vehicle_id,
      user_id: req.user.userId,
      type,
      comment_text
    });

    res.status(201).json({
      success: true,
      data: { id: interestId }
    });
  } catch (error) {
    console.error('Create interest error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to record interest'
    });
  }
};

const deleteComment = async (req, res) => {
  try {
    const { id } = req.params;

    const deleted = await Interest.delete(id, req.user.userId);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found or you do not have permission to delete it'
      });
    }

    res.json({
      success: true,
      message: 'Comment deleted successfully'
    });
  } catch (error) {
    console.error('Delete comment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete comment'
    });
  }
};

const getVehicleInterests = async (req, res) => {
  try {
    const { vehicleId } = req.params;
    
    const interests = await Interest.getByVehicle(vehicleId);
    const counts = await Interest.getCounts(vehicleId);

    res.json({
      success: true,
      data: { interests, counts }
    });
  } catch (error) {
    console.error('Get interests error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch interests'
    });
  }
};

module.exports = {
  createInterest,
  deleteComment,
  getVehicleInterests
};