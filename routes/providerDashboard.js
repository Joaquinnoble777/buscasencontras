// backend/routes/providerDashboard.js
const express = require('express');
const router = express.Router();
const auth = require('../../frontend/js/auth');
const Provider = require('../models/Provider');
const Service = require('../models/Service');
const Booking = require('../models/Booking');

// Estadísticas del proveedor
router.get('/stats', auth, async (req, res) => {
  try {
    const provider = await Provider.findOne({ user: req.user.id });
    if (!provider) return res.status(404).json({ error: 'Proveedor no encontrado' });
    
    const services = await Service.find({ provider: provider._id });
    const bookings = await Booking.find({ provider: provider._id });
    
    const stats = {
      totalServices: services.length,
      totalBookings: bookings.length,
      pendingBookings: bookings.filter(b => b.status === 'pending').length,
      completedBookings: bookings.filter(b => b.status === 'completed').length,
      monthlyRevenue: bookings
        .filter(b => b.status === 'completed')
        .reduce((sum, booking) => sum + booking.totalPrice, 0)
    };
    
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Actualizar perfil del proveedor
router.put('/profile', auth, async (req, res) => {
  try {
    const provider = await Provider.findOne({ user: req.user.id });
    if (!provider) return res.status(404).json({ error: 'Proveedor no encontrado' });
    
    // Actualizar campos
    const updates = req.body;
    Object.keys(updates).forEach(key => {
      provider[key] = updates[key];
    });
    
    await provider.save();
    res.json(provider);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Crear nuevo servicio
router.post('/services', auth, async (req, res) => {
  try {
    const provider = await Provider.findOne({ user: req.user.id });
    if (!provider) return res.status(404).json({ error: 'Proveedor no encontrado' });
    
    const service = new Service({
      ...req.body,
      provider: provider._id
    });
    
    await service.save();
    res.status(201).json(service);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Actualizar servicio
router.put('/services/:id', auth, async (req, res) => {
  try {
    const provider = await Provider.findOne({ user: req.user.id });
    if (!provider) return res.status(404).json({ error: 'Proveedor no encontrado' });
    
    const service = await Service.findOne({
      _id: req.params.id,
      provider: provider._id
    });
    
    if (!service) return res.status(404).json({ error: 'Servicio no encontrado' });
    
    Object.keys(req.body).forEach(key => {
      service[key] = req.body[key];
    });
    
    await service.save();
    res.json(service);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});