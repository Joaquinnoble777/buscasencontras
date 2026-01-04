const express = require('express');
const router = express.Router();
const auth = require('../../frontend/js/auth');
const Booking = require('../models/Booking');
const Service = require('../models/Service');
const Provider = require('../models/Provider');
const User = require('../models/User');

// Crear nueva reserva
router.post('/', auth, async (req, res) => {
  try {
    const { providerId, serviceId, date, time, duration, address, notes } = req.body;
    
    // Validar datos requeridos
    if (!providerId || !serviceId || !date || !time || !duration || !address) {
      return res.status(400).json({ error: 'Faltan campos obligatorios' });
    }
    
    // Verificar que el servicio existe y obtener precio
    const service = await Service.findById(serviceId);
    if (!service) {
      return res.status(404).json({ error: 'Servicio no encontrado' });
    }
    
    // Verificar que el proveedor existe
    const provider = await Provider.findById(providerId);
    if (!provider) {
      return res.status(404).json({ error: 'Proveedor no encontrado' });
    }
    
    // Calcular precio total
    const totalPrice = service.price * duration;
    
    // Crear la reserva
    const booking = new Booking({
      user: req.user.id,
      provider: providerId,
      service: serviceId,
      date: new Date(date),
      time,
      duration,
      address,
      notes: notes || '',
      totalPrice
    });
    
    await booking.save();
    
    // Populate para enviar datos completos
    await booking.populate([
      { path: 'user', select: 'name email phone' },
      { path: 'provider', select: 'businessName contactName phone email' },
      { path: 'service', select: 'name description price category' }
    ]);
    
    res.status(201).json({
      success: true,
      message: 'Reserva creada exitosamente',
      booking
    });
    
  } catch (error) {
    console.error('Error creando reserva:', error);
    res.status(500).json({ error: 'Error del servidor al crear reserva' });
  }
});

// Obtener reservas del usuario actual
router.get('/my-bookings', auth, async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user.id })
      .populate('provider', 'businessName contactName phone')
      .populate('service', 'name description price category')
      .sort({ createdAt: -1 });
    
    res.json({
      success: true,
      count: bookings.length,
      bookings
    });
    
  } catch (error) {
    console.error('Error obteniendo reservas:', error);
    res.status(500).json({ error: 'Error del servidor al obtener reservas' });
  }
});

// Obtener reservas de un proveedor (para el dashboard)
router.get('/provider', auth, async (req, res) => {
  try {
    // Encontrar el proveedor asociado al usuario
    const provider = await Provider.findOne({ user: req.user.id });
    
    if (!provider) {
      return res.status(404).json({ error: 'Proveedor no encontrado' });
    }
    
    const bookings = await Booking.find({ provider: provider._id })
      .populate('user', 'name email phone')
      .populate('service', 'name price')
      .sort({ date: 1, time: 1 });
    
    res.json({
      success: true,
      count: bookings.length,
      bookings
    });
    
  } catch (error) {
    console.error('Error obteniendo reservas del proveedor:', error);
    res.status(500).json({ error: 'Error del servidor' });
  }
});

// Actualizar estado de una reserva
router.patch('/:id/status', auth, async (req, res) => {
  try {
    const { status } = req.body;
    const bookingId = req.params.id;
    
    // Validar estado
    const validStatuses = ['pending', 'confirmed', 'completed', 'cancelled', 'rejected'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Estado no válido' });
    }
    
    // Encontrar la reserva
    const booking = await Booking.findById(bookingId);
    
    if (!booking) {
      return res.status(404).json({ error: 'Reserva no encontrada' });
    }
    
    // Verificar que el usuario es el proveedor de la reserva
    const provider = await Provider.findOne({ user: req.user.id });
    
    if (!provider || booking.provider.toString() !== provider._id.toString()) {
      return res.status(403).json({ error: 'No autorizado para modificar esta reserva' });
    }
    
    // Actualizar estado
    booking.status = status;
    booking.updatedAt = Date.now();
    
    await booking.save();
    
    // Populate para respuesta
    await booking.populate('user', 'name email phone');
    
    res.json({
      success: true,
      message: `Estado actualizado a "${status}"`,
      booking
    });
    
  } catch (error) {
    console.error('Error actualizando estado:', error);
    res.status(500).json({ error: 'Error del servidor' });
  }
});

// Cancelar reserva (usuario)
router.patch('/:id/cancel', auth, async (req, res) => {
  try {
    const bookingId = req.params.id;
    
    const booking = await Booking.findById(bookingId);
    
    if (!booking) {
      return res.status(404).json({ error: 'Reserva no encontrada' });
    }
    
    // Verificar que el usuario es el dueño de la reserva
    if (booking.user.toString() !== req.user.id) {
      return res.status(403).json({ error: 'No autorizado para cancelar esta reserva' });
    }
    
    // Solo se puede cancelar si está pendiente o confirmada
    if (!['pending', 'confirmed'].includes(booking.status)) {
      return res.status(400).json({ error: 'No se puede cancelar una reserva en este estado' });
    }
    
    booking.status = 'cancelled';
    booking.updatedAt = Date.now();
    
    await booking.save();
    
    res.json({
      success: true,
      message: 'Reserva cancelada exitosamente',
      booking
    });
    
  } catch (error) {
    console.error('Error cancelando reserva:', error);
    res.status(500).json({ error: 'Error del servidor' });
  }
});

// Obtener una reserva específica
router.get('/:id', auth, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('user', 'name email phone')
      .populate('provider', 'businessName contactName phone email')
      .populate('service', 'name description price category');
    
    if (!booking) {
      return res.status(404).json({ error: 'Reserva no encontrada' });
    }
    
    // Verificar que el usuario tenga acceso a esta reserva
    const isUser = booking.user._id.toString() === req.user.id;
    const provider = await Provider.findOne({ user: req.user.id });
    const isProvider = provider && booking.provider._id.toString() === provider._id.toString();
    
    if (!isUser && !isProvider) {
      return res.status(403).json({ error: 'No autorizado' });
    }
    
    res.json({
      success: true,
      booking
    });
    
  } catch (error) {
    console.error('Error obteniendo reserva:', error);
    res.status(500).json({ error: 'Error del servidor' });
  }
});

module.exports = router;