require('dotenv').config({ path: './backend/.env' });
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();

// Middleware
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000'],
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files for uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Import routes
const authRoutes = require('./routes/authRoutes.cjs');
const vehicleRoutes = require('./routes/vehicleRoutes.cjs');
const offerRoutes = require('./routes/offerRoutes.cjs');
const interestRoutes = require('./routes/interestRoutes.cjs');
const chatRoutes = require('./routes/chatRoutes.cjs');
const analyticsRoutes = require('./routes/analyticsRoutes.cjs');
const categoryRoutes = require('./routes/categoryRoutes.cjs');
const dealerRoutes = require('./routes/dealerRoutes.cjs');
const outwardRoutes = require('./routes/outwardRoutes.cjs');
const vehicleDetailRoutes = require('./routes/vehicleDetailRoutes.cjs');

// Mount routes
app.use('/api/auth', authRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/offers', offerRoutes);
app.use('/api/interests', interestRoutes);
app.use('/api/chats', chatRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/dealers', dealerRoutes);
app.use('/api/outward', outwardRoutes);
app.use('/api/vehicle-details', vehicleDetailRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', db: process.env.DB_NAME });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  const status = err.status || 500;
  res.status(status).json({
    success: false,
    message: err.message || 'Internal Server Error'
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});