const Chat = require('../models/chatModel.cjs');
const Vehicle = require('../models/vehicleModel.cjs');
const User = require('../models/userModel.cjs');

const sendMessage = async (req, res) => {
  try {
    const { vehicle_id, to_user_id, message } = req.body;

    if (!vehicle_id || !to_user_id || !message) {
      return res.status(400).json({
        success: false,
        message: 'Vehicle ID, recipient, and message are required'
      });
    }

    const vehicle = await Vehicle.findById(vehicle_id);
    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: 'Vehicle not found'
      });
    }

    const senderId = req.user.userId;
    const senderRole = req.user.role;

    let ownerId, customerId;
    if (senderRole === 'owner') {
      ownerId = senderId;
      customerId = to_user_id;
    } else {
      ownerId = to_user_id;
      customerId = senderId;
    }

    const otherUser = await User.findById(to_user_id);
    if (!otherUser) {
      return res.status(404).json({
        success: false,
        message: 'Recipient not found'
      });
    }

    const chatId = await Chat.send({
      owner_id: ownerId,
      customer_id: customerId,
      vehicle_id,
      message,
      sender_role: senderRole
    });

    res.status(201).json({
      success: true,
      data: { id: chatId }
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send message'
    });
  }
};

const getThread = async (req, res) => {
  try {
    const { vehicleId, otherUserId } = req.params;

    const messages = await Chat.getThread(
      vehicleId,
      req.user.userId,
      otherUserId
    );

    res.json({
      success: true,
      data: messages
    });
  } catch (error) {
    console.error('Get thread error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch messages'
    });
  }
};

const getConversations = async (req, res) => {
  try {
    const conversations = await Chat.getConversations(
      req.user.userId,
      req.user.role
    );

    res.json({
      success: true,
      data: conversations
    });
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch conversations'
    });
  }
};

const markAsRead = async (req, res) => {
  try {
    const { threadId } = req.params;
    await Chat.markAsRead(threadId, req.user.userId);
    res.json({
      success: true,
      message: 'Messages marked as read'
    });
  } catch (error) {
    console.error('Mark as read error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark messages as read'
    });
  }
};

module.exports = {
  sendMessage,
  getThread,
  getConversations,
  markAsRead
};