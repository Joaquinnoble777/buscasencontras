// backend/utils/notifications.js
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

async function sendBookingNotification(email, bookingDetails) {
  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: email,
    subject: 'Nueva Reserva - Buscas, Encontrás',
    html: `
      <h2>¡Tienes una nueva reserva!</h2>
      <p>Servicio: ${bookingDetails.serviceName}</p>
      <p>Fecha: ${bookingDetails.date}</p>
      <p>Hora: ${bookingDetails.time}</p>
      <p>Cliente: ${bookingDetails.clientName}</p>
      <p>Teléfono: ${bookingDetails.clientPhone}</p>
    `
  };
  
  await transporter.sendMail(mailOptions);
}