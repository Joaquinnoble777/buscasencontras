// backend/routes/payments.js
const express = require('express');
const router = express.Router();
const auth = require('../../frontend/js/auth');
const stripe = require('../config/stripe');
const Booking = require('../models/Booking');

// Crear sesión de pago
router.post('/create-checkout-session', auth, async (req, res) => {
  try {
    const { bookingId } = req.body;
    const booking = await Booking.findById(bookingId)
      .populate('service', 'name')
      .populate('provider', 'businessName');
    
    if (!booking) return res.status(404).json({ error: 'Reserva no encontrada' });
    
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [{
        price_data: {
          currency: 'usd',
          product_data: {
            name: `Reserva: ${booking.service.name}`,
            description: `Proveedor: ${booking.provider.businessName} - ${booking.date} ${booking.time}`
          },
          unit_amount: booking.totalPrice * 100, // Convertir a centavos
        },
        quantity: 1,
      }],
      mode: 'payment',
      success_url: `${process.env.FRONTEND_URL}/mis-reservas.html?payment=success`,
      cancel_url: `${process.env.FRONTEND_URL}/mis-reservas.html?payment=cancelled`,
      metadata: {
        bookingId: bookingId.toString()
      }
    });
    
    res.json({ id: session.id });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Webhook para actualizar estado de pago
router.post('/webhook', express.raw({type: 'application/json'}), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;
  
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }
  
  // Manejar el evento
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const bookingId = session.metadata.bookingId;
    
    // Actualizar estado de pago en la base de datos
    await Booking.findByIdAndUpdate(bookingId, {
      paymentStatus: 'paid'
    });
  }
  
  res.json({ received: true });
});