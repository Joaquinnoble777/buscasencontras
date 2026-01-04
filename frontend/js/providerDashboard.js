// frontend/js/providerDashboard.js
async function loadProviderDashboard() {
  const token = localStorage.getItem('token');
  if (!token) {
    window.location.href = 'index.html';
    return;
  }
  
  try {
    // Cargar estadísticas
    const statsResponse = await fetch('http://localhost:5001/api/provider-dashboard/stats', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    // Cargar servicios del proveedor
    const servicesResponse = await fetch('http://localhost:5001/api/provider/services', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    // Cargar reservas
    const bookingsResponse = await fetch('http://localhost:5001/api/bookings/provider-bookings', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    if (statsResponse.ok && servicesResponse.ok && bookingsResponse.ok) {
      const stats = await statsResponse.json();
      const services = await servicesResponse.json();
      const bookings = await bookingsResponse.json();
      
      displayDashboardStats(stats);
      displayProviderServices(services);
      displayProviderBookings(bookings);
    }
  } catch (error) {
    console.error('Error cargando dashboard:', error);
  }
}

function displayDashboardStats(stats) {
  const statsContainer = document.getElementById('dashboardStats');
  if (!statsContainer) return;
  
  statsContainer.innerHTML = `
    <div class="stat-card">
      <i class="fas fa-concierge-bell"></i>
      <h3>${stats.totalServices}</h3>
      <p>Servicios Activos</p>
    </div>
    <div class="stat-card">
      <i class="fas fa-calendar-check"></i>
      <h3>${stats.totalBookings}</h3>
      <p>Total Reservas</p>
    </div>
    <div class="stat-card">
      <i class="fas fa-clock"></i>
      <h3>${stats.pendingBookings}</h3>
      <p>Pendientes</p>
    </div>
    <div class="stat-card">
      <i class="fas fa-dollar-sign"></i>
      <h3>$${stats.monthlyRevenue}</h3>
      <p>Ingresos Mensuales</p>
    </div>
  `;
}