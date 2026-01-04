// Sistema de Reservas - Buscas, Encontrás

let selectedService = null;

// Función para abrir modal de reserva
function openBookingModal(providerId, serviceId, serviceName, price) {
  if (!isLoggedIn()) {
    alert('Debes iniciar sesión para reservar un servicio');
    showLoginModal();
    return;
  }
  
  selectedService = {
    providerId,
    serviceId,
    serviceName,
    price
  };
  
  // Resetear formulario
  document.getElementById('bookingForm').reset();
  
  // Establecer fecha mínima (mañana)
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDate = tomorrow.toISOString().split('T')[0];
  document.getElementById('bookingDate').min = minDate;
  
  // Establecer valores por defecto
  document.getElementById('bookingDate').value = minDate;
  document.getElementById('bookingTime').value = '09:00';
  document.getElementById('bookingDuration').value = '1';
  
  // Actualizar información del servicio
  document.getElementById('serviceNameDisplay').textContent = serviceName;
  document.getElementById('pricePerHour').textContent = `$${price}`;
  
  // Actualizar precio total
  updateTotalPrice();
  
  // Mostrar modal
  document.getElementById('bookingModal').style.display = 'block';
}

// Actualizar precio total
function updateTotalPrice() {
  if (!selectedService) return;
  
  const duration = parseInt(document.getElementById('bookingDuration').value);
  const total = selectedService.price * duration;
  
  document.getElementById('totalPrice').textContent = `$${total}`;
}

// Enviar reserva
document.getElementById('bookingForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  if (!isLoggedIn()) {
    alert('Debes iniciar sesión para reservar');
    showLoginModal();
    return;
  }
  
  if (!selectedService) {
    alert('Error: No se ha seleccionado un servicio');
    return;
  }
  
  const token = localStorage.getItem('token');
  const userData = JSON.parse(localStorage.getItem('user') || '{}');
  
  const bookingData = {
    providerId: selectedService.providerId,
    serviceId: selectedService.serviceId,
    date: document.getElementById('bookingDate').value,
    time: document.getElementById('bookingTime').value,
    duration: parseInt(document.getElementById('bookingDuration').value),
    address: document.getElementById('bookingAddress').value || `${userData.address || 'Dirección no especificada'}`,
    notes: document.getElementById('bookingNotes').value
  };
  
  // Validaciones
  if (!bookingData.address.trim()) {
    alert('Por favor ingresa la dirección donde se realizará el servicio');
    return;
  }
  
  try {
    showLoading();
    
    const response = await fetch('http://localhost:5001/api/bookings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(bookingData)
    });
    
    hideLoading();
    
    if (response.ok) {
      const result = await response.json();
      alert('✅ ¡Reserva creada exitosamente!');
      closeModal('bookingModal');
      
      // Redirigir a mis reservas
      window.location.href = 'mis-reservas.html';
      
    } else {
      const error = await response.json();
      alert(`❌ Error: ${error.error || 'No se pudo crear la reserva'}`);
    }
    
  } catch (error) {
    hideLoading();
    console.error('Error al crear reserva:', error);
    alert('❌ Error de conexión. Por favor intenta nuevamente.');
  }
});

// Cargar reservas del usuario
async function loadMyBookings() {
  const token = localStorage.getItem('token');
  
  if (!token) {
    window.location.href = 'index.html';
    return;
  }
  
  try {
    showLoading();
    
    const response = await fetch('http://localhost:5001/api/bookings/my-bookings', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    hideLoading();
    
    if (response.ok) {
      const result = await response.json();
      displayBookings(result.bookings || []);
    } else {
      console.error('Error cargando reservas');
      document.getElementById('bookingsContainer').innerHTML = `
        <div class="no-data">
          <i class="fas fa-exclamation-triangle fa-2x"></i>
          <p>Error al cargar las reservas</p>
        </div>
      `;
    }
    
  } catch (error) {
    hideLoading();
    console.error('Error cargando reservas:', error);
    document.getElementById('bookingsContainer').innerHTML = `
      <div class="no-data">
        <i class="fas fa-wifi fa-2x"></i>
        <p>Error de conexión</p>
      </div>
    `;
  }
}

// Mostrar reservas en la página
function displayBookings(bookings) {
  const container = document.getElementById('bookingsContainer');
  if (!container) return;
  
  if (bookings.length === 0) {
    container.innerHTML = `
      <div class="no-data">
        <i class="fas fa-calendar-plus fa-2x"></i>
        <p>No tienes reservas aún</p>
        <a href="index.html#services" class="btn btn-primary mt-3">Buscar Servicios</a>
      </div>
    `;
    return;
  }
  
  container.innerHTML = bookings.map(booking => `
    <div class="booking-card">
      <div class="booking-header">
        <h3>${booking.service.name}</h3>
        <span class="booking-status ${booking.status}">${getStatusText(booking.status)}</span>
      </div>
      <div class="booking-details">
        <p><i class="fas fa-user-tie"></i> Proveedor: ${booking.provider.businessName}</p>
        <p><i class="fas fa-user"></i> Contacto: ${booking.provider.contactName}</p>
        <p><i class="fas fa-phone"></i> Tel: ${booking.provider.phone}</p>
        <p><i class="fas fa-calendar-alt"></i> Fecha: ${formatDate(booking.date)}</p>
        <p><i class="fas fa-clock"></i> Hora: ${booking.time} (${booking.duration} hora${booking.duration > 1 ? 's' : ''})</p>
        <p><i class="fas fa-map-marker-alt"></i> Dirección: ${booking.address}</p>
        <p><i class="fas fa-dollar-sign"></i> Total: $${booking.totalPrice}</p>
        ${booking.notes ? `<p><i class="fas fa-sticky-note"></i> Notas: ${booking.notes}</p>` : ''}
        <p><i class="fas fa-calendar-plus"></i> Reserva creada: ${formatDate(booking.createdAt)}</p>
      </div>
      <div class="booking-actions">
        ${booking.status === 'pending' ? `
          <button class="btn btn-secondary" onclick="cancelBooking('${booking._id}')">
            <i class="fas fa-times"></i> Cancelar
          </button>
        ` : ''}
        ${booking.status === 'confirmed' ? `
          <button class="btn btn-primary" onclick="contactProvider('${booking.provider.phone}')">
            <i class="fas fa-phone"></i> Contactar
          </button>
        ` : ''}
      </div>
    </div>
  `).join('');
}

// Cancelar reserva
async function cancelBooking(bookingId) {
  if (!confirm('¿Estás seguro de que deseas cancelar esta reserva?')) {
    return;
  }
  
  const token = localStorage.getItem('token');
  
  try {
    showLoading();
    
    const response = await fetch(`http://localhost:5001/api/bookings/${bookingId}/cancel`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    hideLoading();
    
    if (response.ok) {
      alert('✅ Reserva cancelada exitosamente');
      loadMyBookings(); // Recargar lista
    } else {
      const error = await response.json();
      alert(`❌ Error: ${error.error || 'No se pudo cancelar la reserva'}`);
    }
    
  } catch (error) {
    hideLoading();
    console.error('Error cancelando reserva:', error);
    alert('❌ Error de conexión');
  }
}

// Contactar proveedor
function contactProvider(phoneNumber) {
  window.open(`https://wa.me/${phoneNumber.replace(/\D/g, '')}`, '_blank');
}

// Funciones de utilidad
function getStatusText(status) {
  const statusMap = {
    'pending': 'Pendiente',
    'confirmed': 'Confirmada',
    'completed': 'Completada',
    'cancelled': 'Cancelada',
    'rejected': 'Rechazada'
  };
  return statusMap[status] || status;
}

function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString('es-UY', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

function isLoggedIn() {
  return localStorage.getItem('token') !== null;
}

function showLoading() {
  const loading = document.getElementById('loading');
  if (loading) loading.style.display = 'flex';
}

function hideLoading() {
  const loading = document.getElementById('loading');
  if (loading) loading.style.display = 'none';
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', function() {
  // Si estamos en la página de mis reservas, cargarlas
  if (window.location.pathname.includes('mis-reservas.html')) {
    loadMyBookings();
  }
  
  // Escuchar cambios en la duración para actualizar precio
  const durationSelect = document.getElementById('bookingDuration');
  if (durationSelect) {
    durationSelect.addEventListener('change', updateTotalPrice);
  }
});