// ============================================
// CONFIGURACIÓN GLOBAL
// ============================================
const API_BASE_URL = 'http://localhost:5000/api';
let currentUser = null;
let authToken = null;
let currentServices = [];
let currentProviders = [];
let isBackendAvailable = true;

// ============================================
// INICIALIZACIÓN PRINCIPAL
// ============================================
document.addEventListener('DOMContentLoaded', async function() {
    console.log('🚀 Marketplace Barrios Privados - Inicializando...');
    
    try {
        // 1. Verificar conexión al backend
        isBackendAvailable = await checkBackendStatus();
        
        // 2. Verificar autenticación
        checkAuthStatus();
        
        // 3. Configurar eventos
        setupEventListeners();
        
        // 4. Actualizar UI
        updateAuthUI();
        
        // 5. Cargar datos
        await loadInitialData();
        
        // 6. Configurar Bootstrap si está disponible
        setupBootstrap();
        
        console.log('✅ Frontend inicializado correctamente');
        console.log(`🌐 Backend: ${isBackendAvailable ? '✅ Conectado' : '⚠️  Modo demo'}`);
        
    } catch (error) {
        console.error('❌ Error inicializando aplicación:', error);
        showNotification('Error inicializando la aplicación', 'error');
    }
});

// ============================================
// 1. CONFIGURACIÓN BOOTSTRAP
// ============================================
function setupBootstrap() {
    // Verificar si Bootstrap está disponible
    if (typeof bootstrap !== 'undefined') {
        console.log('✅ Bootstrap detectado');
        // Bootstrap se maneja automáticamente
        return true;
    } else {
        console.warn('⚠️  Bootstrap no detectado, usando modales nativos');
        return false;
    }
}

// ============================================
// 2. VERIFICACIÓN DE AUTENTICACIÓN
// ============================================
function checkAuthStatus() {
    const token = localStorage.getItem('marketplace_token');
    const userStr = localStorage.getItem('marketplace_user');
    
    if (token && userStr) {
        try {
            authToken = token;
            currentUser = JSON.parse(userStr);
            console.log('✅ Usuario recuperado:', currentUser.email);
        } catch (error) {
            console.error('❌ Error parseando usuario:', error);
            clearAuthData();
        }
    }
}

function clearAuthData() {
    localStorage.removeItem('marketplace_token');
    localStorage.removeItem('marketplace_user');
    authToken = null;
    currentUser = null;
}

// ============================================
// 3. CONFIGURACIÓN DE EVENTOS
// ============================================
function setupEventListeners() {
    console.log('🔧 Configurando event listeners...');
    
    // FORMULARIO DE LOGIN
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
        console.log('✅ Formulario login configurado');
    }
    
    // FORMULARIO DE REGISTRO
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
        console.log('✅ Formulario registro configurado');
    }
    
    // FORMULARIO RECUPERACIÓN CONTRASEÑA
    const forgotForm = document.getElementById('forgotPasswordForm');
    if (forgotForm) {
        forgotForm.addEventListener('submit', handleForgotPassword);
        console.log('✅ Formulario recuperación configurado');
    }
    
    // BOTONES DE NAVEGACIÓN
    setupNavigationButtons();
    
    // BUSCADOR DE SERVICIOS
    const searchBtn = document.querySelector('.btn-search');
    if (searchBtn) {
        searchBtn.addEventListener('click', searchServices);
    }
    
    // BUSQUEDA CON ENTER
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                searchServices();
            }
        });
    }
    
    // CERRAR MODALES (si no usamos Bootstrap)
    if (typeof bootstrap === 'undefined') {
        setupNativeModalEvents();
    }
    
    console.log('✅ Todos los event listeners configurados');
}

function setupNativeModalEvents() {
    // Cerrar modales al click fuera
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                this.classList.remove('active');
                document.body.style.overflow = 'auto';
            }
        });
    });
    
    // Cerrar modales con Escape
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            closeAllModals();
        }
    });
}

function setupNavigationButtons() {
    console.log('🔧 Configurando botones de navegación...');
    
    const updateButtons = () => {
        const loginBtn = document.querySelector('.nav-actions .btn-outline');
        const providerBtn = document.querySelector('.nav-actions .btn-primary');
        
        if (!loginBtn || !providerBtn) {
            console.warn('⚠️  Botones no encontrados');
            return;
        }
        
        if (currentUser) {
            // USUARIO LOGUEADO
            loginBtn.innerHTML = '<i class="fas fa-user-circle"></i> Mi Cuenta';
            loginBtn.onclick = showAccountModal;
            
            if (currentUser.role === 'provider') {
                providerBtn.innerHTML = '<i class="fas fa-chart-line"></i> Panel Proveedor';
                providerBtn.onclick = () => window.open('provider-dashboard.html', '_blank');
            } else {
                providerBtn.innerHTML = '<i class="fas fa-store"></i> Ser Proveedor';
                providerBtn.onclick = () => {
                    showNotification('Redirigiendo al registro de proveedores...', 'info');
                    setTimeout(() => window.open('provider-registration.html', '_blank'), 500);
                };
            }
        } else {
            // USUARIO NO LOGUEADO
            loginBtn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Iniciar Sesión';
            loginBtn.onclick = showLoginModal;
            
            providerBtn.innerHTML = '<i class="fas fa-store"></i> Ser Proveedor';
            providerBtn.onclick = () => {
                showNotification('Primero debes registrarte como usuario', 'warning');
                showRegisterModal();
            };
        }
        
        console.log('✅ Botones de navegación actualizados');
    };
    
    // Intentar varias veces (por si el DOM no está listo)
    let attempts = 0;
    const tryUpdate = () => {
        attempts++;
        try {
            updateButtons();
        } catch (error) {
            if (attempts < 5) {
                setTimeout(tryUpdate, 300);
            } else {
                console.error('❌ No se pudieron actualizar los botones después de 5 intentos');
            }
        }
    };
    
    tryUpdate();
}

// ============================================
// 4. ACTUALIZACIÓN DE INTERFAZ
// ============================================
function updateAuthUI() {
    console.log('🔄 Actualizando UI de autenticación...');
    setupNavigationButtons();
    
    // Actualizar estado del backend en UI si existe el elemento
    const backendStatus = document.getElementById('backendStatus');
    if (backendStatus) {
        backendStatus.textContent = isBackendAvailable ? '✅ Conectado' : '⚠️  Modo demo';
        backendStatus.className = isBackendAvailable ? 'text-success' : 'text-warning';
    }
}

// ============================================
// 5. MANEJO DE FORMULARIOS (MEJORADO)
// ============================================
async function handleLogin(e) {
    e.preventDefault();
    console.log('🔑 Procesando inicio de sesión...');
    
    const form = e.target;
    const email = document.getElementById('loginEmail')?.value;
    const password = document.getElementById('loginPassword')?.value;
    
    // Validación básica
    if (!email || !password) {
        showNotification('Por favor, completa todos los campos', 'error');
        return;
    }
    
    showLoading(true, 'Iniciando sesión...');
    
    try {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (response.ok && data.success) {
            // Guardar datos de autenticación
            authToken = data.token;
            currentUser = data.user;
            
            localStorage.setItem('marketplace_token', authToken);
            localStorage.setItem('marketplace_user', JSON.stringify(currentUser));
            
            // Cerrar modal (dependiendo de si usamos Bootstrap o no)
            if (typeof bootstrap !== 'undefined') {
                const modal = bootstrap.Modal.getInstance(document.getElementById('loginModal'));
                if (modal) modal.hide();
            } else {
                closeLoginModal();
            }
            
            showNotification(`¡Bienvenido de vuelta, ${currentUser.name}!`, 'success');
            updateAuthUI();
            
            // Recargar datos del usuario
            await loadUserSpecificData();
            
        } else {
            throw new Error(data.error || 'Error en la autenticación');
        }
    } catch (error) {
        console.error('❌ Error en el login:', error);
        
        // Si el backend no está disponible, usar modo demo
        if (!isBackendAvailable || error.message.includes('Failed to fetch')) {
            useDemoLogin(email, password);
        } else {
            showNotification(`Error: ${error.message}`, 'error');
        }
    } finally {
        showLoading(false);
    }
}

async function handleRegister(e) {
    e.preventDefault();
    console.log('📝 Procesando registro de usuario...');
    
    const userData = {
        name: document.getElementById('registerName')?.value,
        email: document.getElementById('registerEmail')?.value,
        password: document.getElementById('registerPassword')?.value,
        phone: document.getElementById('registerPhone')?.value,
        neighborhood: document.getElementById('registerNeighborhood')?.value,
        address: document.getElementById('registerAddress')?.value,
        unitNumber: document.getElementById('registerUnit')?.value
    };
    
    // Validaciones
    const errors = [];
    if (!userData.name) errors.push('Nombre es requerido');
    if (!userData.email) errors.push('Email es requerido');
    if (!userData.password) errors.push('Contraseña es requerida');
    if (userData.password && userData.password.length < 6) errors.push('La contraseña debe tener al menos 6 caracteres');
    if (!userData.phone) errors.push('Teléfono es requerido');
    if (!userData.neighborhood) errors.push('Barrio es requerido');
    if (!userData.address) errors.push('Dirección es requerida');
    if (!userData.unitNumber) errors.push('Unidad es requerida');
    if (!document.getElementById('registerTerms')?.checked) errors.push('Debes aceptar los términos');
    
    if (errors.length > 0) {
        showNotification(errors[0], 'error');
        return;
    }
    
    showLoading(true, 'Creando tu cuenta...');
    
    try {
        const response = await fetch(`${API_BASE_URL}/auth/register`, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify(userData)
        });
        
        const data = await response.json();
        
        if (response.ok && data.success) {
            // Guardar datos de autenticación
            authToken = data.token;
            currentUser = data.user;
            
            localStorage.setItem('marketplace_token', authToken);
            localStorage.setItem('marketplace_user', JSON.stringify(currentUser));
            
            // Cerrar modal
            if (typeof bootstrap !== 'undefined') {
                const modal = bootstrap.Modal.getInstance(document.getElementById('registerModal'));
                if (modal) modal.hide();
            } else {
                closeRegisterModal();
            }
            
            showNotification(`¡Cuenta creada exitosamente, ${currentUser.name}!`, 'success');
            updateAuthUI();
            
            // Redirigir si el usuario quería registrarse como proveedor
            const wantsProvider = localStorage.getItem('wants_provider_registration');
            if (wantsProvider === 'true') {
                localStorage.removeItem('wants_provider_registration');
                setTimeout(() => {
                    window.open('provider-registration.html', '_blank');
                }, 1500);
            }
            
        } else {
            throw new Error(data.error || 'Error en el registro');
        }
    } catch (error) {
        console.error('❌ Error en el registro:', error);
        
        // Si el backend no está disponible, usar modo demo
        if (!isBackendAvailable || error.message.includes('Failed to fetch')) {
            useDemoRegistration(userData);
        } else {
            showNotification(`Error: ${error.message}`, 'error');
        }
    } finally {
        showLoading(false);
    }
}

async function handleForgotPassword(e) {
    e.preventDefault();
    const email = document.getElementById('forgotEmail')?.value;
    
    if (!email) {
        showNotification('Por favor, ingresa tu email', 'error');
        return;
    }
    
    showLoading(true, 'Enviando enlace de recuperación...');
    
    try {
        // Esta sería una llamada real al backend
        const response = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email })
        });
        
        if (response.ok) {
            showNotification(`Se ha enviado un enlace de recuperación a ${email}`, 'success');
            
            // Cerrar modal
            if (typeof bootstrap !== 'undefined') {
                const modal = bootstrap.Modal.getInstance(document.getElementById('forgotPasswordModal'));
                if (modal) modal.hide();
            } else {
                closeForgotPasswordModal();
            }
            
            // Mostrar modal de login
            setTimeout(() => {
                showLoginModal();
            }, 1000);
        } else {
            throw new Error('Error enviando el enlace');
        }
    } catch (error) {
        console.error('❌ Error en recuperación:', error);
        showNotification('El servicio de recuperación no está disponible en este momento', 'warning');
    } finally {
        showLoading(false);
    }
}

// ============================================
// 6. FUNCIONES DE MODALES (COMPATIBLES)
// ============================================
function showLoginModal() {
    if (typeof bootstrap !== 'undefined') {
        const modal = new bootstrap.Modal(document.getElementById('loginModal'));
        modal.show();
    } else {
        closeAllModals();
        document.getElementById('loginModal')?.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
}

function closeLoginModal() {
    if (typeof bootstrap !== 'undefined') {
        const modal = bootstrap.Modal.getInstance(document.getElementById('loginModal'));
        if (modal) modal.hide();
    } else {
        document.getElementById('loginModal')?.classList.remove('active');
        document.body.style.overflow = 'auto';
    }
}

function showRegisterModal() {
    if (typeof bootstrap !== 'undefined') {
        const modal = new bootstrap.Modal(document.getElementById('registerModal'));
        modal.show();
    } else {
        closeAllModals();
        document.getElementById('registerModal')?.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
}

function closeRegisterModal() {
    if (typeof bootstrap !== 'undefined') {
        const modal = bootstrap.Modal.getInstance(document.getElementById('registerModal'));
        if (modal) modal.hide();
    } else {
        document.getElementById('registerModal')?.classList.remove('active');
        document.body.style.overflow = 'auto';
    }
}

function showForgotPassword() {
    if (typeof bootstrap !== 'undefined') {
        const modal = new bootstrap.Modal(document.getElementById('forgotPasswordModal'));
        modal.show();
    } else {
        closeAllModals();
        document.getElementById('forgotPasswordModal')?.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
}

function closeForgotPasswordModal() {
    if (typeof bootstrap !== 'undefined') {
        const modal = bootstrap.Modal.getInstance(document.getElementById('forgotPasswordModal'));
        if (modal) modal.hide();
    } else {
        document.getElementById('forgotPasswordModal')?.classList.remove('active');
        document.body.style.overflow = 'auto';
    }
}

function showAccountModal() {
    if (!currentUser) {
        showLoginModal();
        return;
    }
    
    console.log('👤 Abriendo modal de cuenta');
    
    // Actualizar información del usuario
    const accountModal = document.getElementById('accountModal');
    if (accountModal) {
        document.getElementById('accountNameDisplay').textContent = currentUser.name;
        document.getElementById('accountEmailDisplay').textContent = currentUser.email;
        document.getElementById('accountNeighborhoodDisplay').textContent = currentUser.neighborhood || 'No especificado';
        document.getElementById('accountRoleDisplay').textContent = 
            currentUser.role === 'provider' ? 'Proveedor Verificado' : 'Residente';
        
        // Avatar con inicial
        const avatar = document.getElementById('accountAvatar');
        if (avatar) {
            avatar.innerHTML = currentUser.name.charAt(0).toUpperCase();
        }
        
        // Mostrar/ocultar botón de panel proveedor
        const providerBtn = document.getElementById('providerDashboardBtn');
        if (providerBtn) {
            providerBtn.style.display = currentUser.role === 'provider' ? 'flex' : 'none';
        }
        
        // Mostrar modal
        if (typeof bootstrap !== 'undefined') {
            const modal = new bootstrap.Modal(accountModal);
            modal.show();
        } else {
            closeAllModals();
            accountModal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }
    }
}

function closeAccountModal() {
    if (typeof bootstrap !== 'undefined') {
        const modal = bootstrap.Modal.getInstance(document.getElementById('accountModal'));
        if (modal) modal.hide();
    } else {
        document.getElementById('accountModal')?.classList.remove('active');
        document.body.style.overflow = 'auto';
    }
}

function closeAllModals() {
    if (typeof bootstrap !== 'undefined') {
        // Bootstrap maneja sus propios modales
        return;
    }
    
    document.querySelectorAll('.modal.active').forEach(modal => {
        modal.classList.remove('active');
    });
    document.body.style.overflow = 'auto';
}

// ============================================
// 7. CARGA DE DATOS (OPTIMIZADA)
// ============================================
async function loadInitialData() {
    console.log('📦 Cargando datos iniciales...');
    
    showLoading(true, 'Cargando datos...');
    
    try {
        // Cargar en paralelo
        const [servicesData, providersData, neighborhoodsData, categoriesData] = await Promise.allSettled([
            loadServices(),
            loadProviders(),
            loadNeighborhoods(),
            loadCategories()
        ]);
        
        console.log('✅ Datos cargados:', {
            services: servicesData.status,
            providers: providersData.status,
            neighborhoods: neighborhoodsData.status,
            categories: categoriesData.status
        });
        
        // Cargar datos del usuario si está autenticado
        if (currentUser) {
            await loadUserSpecificData();
        }
        
    } catch (error) {
        console.error('❌ Error cargando datos iniciales:', error);
    } finally {
        showLoading(false);
    }
}

async function loadServices() {
    try {
        console.log('🌐 Cargando servicios...');
        const response = await fetch(`${API_BASE_URL}/services`);
        
        if (response.ok) {
            const data = await response.json();
            if (data.success && data.data) {
                currentServices = data.data;
                renderServices(currentServices);
                console.log(`✅ ${currentServices.length} servicios cargados`);
                return true;
            }
        }
    } catch (error) {
        console.warn('⚠️  No se pudieron cargar servicios desde el backend');
    }
    
    // Fallback a datos demo
    loadDemoServices();
    return false;
}

async function loadProviders() {
    try {
        console.log('🌐 Cargando proveedores...');
        const response = await fetch(`${API_BASE_URL}/providers`);
        
        if (response.ok) {
            const data = await response.json();
            if (data.success && data.data) {
                currentProviders = data.data;
                renderProviders(currentProviders.slice(0, 6));
                console.log(`✅ ${currentProviders.length} proveedores cargados`);
                return true;
            }
        }
    } catch (error) {
        console.warn('⚠️  No se pudieron cargar proveedores desde el backend');
    }
    
    // Fallback a datos demo
    loadDemoProviders();
    return false;
}

async function loadNeighborhoods() {
    try {
        console.log('🌐 Cargando barrios...');
        const response = await fetch(`${API_BASE_URL}/neighborhoods`);
        
        if (response.ok) {
            const data = await response.json();
            if (data.success && data.data) {
                renderNeighborhoods(data.data);
                console.log(`✅ ${data.data.length} barrios cargados`);
                return true;
            }
        }
    } catch (error) {
        console.warn('⚠️  No se pudieron cargar barrios desde el backend');
    }
    
    // Datos demo
    const neighborhoods = [
        { 
            id: 1, 
            name: 'La Taona', 
            description: 'Barrio piloto - Operando actualmente con servicios premium verificados',
            featured: true,
            icon: 'fa-home',
            serviceCount: 15,
            providerCount: 8,
            status: 'active'
        },
        { 
            id: 2, 
            name: 'Pocitos', 
            description: 'Próxima expansión - En proceso de incorporar proveedores locales',
            featured: false,
            icon: 'fa-clock',
            serviceCount: 0,
            providerCount: 0,
            status: 'coming_soon'
        },
        { 
            id: 3, 
            name: 'Malvín', 
            description: 'En planeación - Próximamente disponible para residentes',
            featured: false,
            icon: 'fa-calendar-alt',
            serviceCount: 0,
            providerCount: 0,
            status: 'planned'
        }
    ];
    renderNeighborhoods(neighborhoods);
    console.log('✅ Barrios cargados (demo)');
    return false;
}

async function loadCategories() {
    try {
        console.log('🌐 Cargando categorías...');
        const response = await fetch(`${API_BASE_URL}/categories`);
        
        if (response.ok) {
            const data = await response.json();
            if (data.success && data.data) {
                // Podrías almacenar las categorías si las necesitas
                console.log(`✅ ${data.data.length} categorías cargadas`);
                return true;
            }
        }
    } catch (error) {
        console.warn('⚠️  No se pudieron cargar categorías desde el backend');
    }
    
    return false;
}

async function loadUserSpecificData() {
    console.log('👤 Cargando datos específicos del usuario...');
    
    if (!currentUser) return;
    
    try {
        // Cargar reservas del usuario
        const response = await fetch(`${API_BASE_URL}/bookings/my-bookings`, {
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            if (data.success && data.data) {
                console.log(`✅ ${data.data.length} reservas cargadas`);
                // Aquí podrías mostrar las reservas en algún lugar
            }
        }
    } catch (error) {
        console.warn('⚠️  No se pudieron cargar las reservas del usuario');
    }
}

// ============================================
// 8. RENDERIZADO DE DATOS (MEJORADO)
// ============================================
function renderServices(services) {
    const servicesGrid = document.getElementById('servicesGrid');
    if (!servicesGrid) {
        console.warn('⚠️  Grid de servicios no encontrado');
        return;
    }
    
    if (!services || services.length === 0) {
        servicesGrid.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1;">
                <i class="fas fa-tools fa-3x text-muted mb-3"></i>
                <h4 class="text-muted">No hay servicios disponibles</h4>
                <p class="text-muted">Intenta recargar la página o contacta con soporte</p>
            </div>
        `;
        return;
    }
    
    const servicesHtml = services.map(service => `
        <div class="service-card animate__animated animate__fadeIn">
            <div class="service-icon">${getServiceIcon(service.category)}</div>
            <h3 class="service-title">${service.name}</h3>
            <p class="service-description">${service.description || 'Servicio de calidad premium'}</p>
            <div class="service-footer">
                <span class="price">Desde $${service.price || 0}</span>
                ${service.providerName ? 
                    `<span class="provider"><i class="fas fa-store"></i> ${service.providerName}</span>` : 
                    ''
                }
            </div>
            <div class="service-actions mt-3">
                <button class="btn btn-outline btn-sm w-100" onclick="viewService('${service.id}')">
                    <i class="fas fa-info-circle"></i> Ver detalles
                </button>
            </div>
        </div>
    `).join('');
    
    servicesGrid.innerHTML = servicesHtml;
}

function renderProviders(providers) {
    const providersGrid = document.getElementById('providersGrid');
    if (!providersGrid) {
        console.warn('⚠️  Grid de proveedores no encontrado');
        return;
    }
    
    if (!providers || providers.length === 0) {
        providersGrid.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1;">
                <i class="fas fa-store fa-3x text-muted mb-3"></i>
                <h4 class="text-muted">No hay proveedores disponibles</h4>
                <p class="text-muted">Intenta recargar la página</p>
            </div>
        `;
        return;
    }
    
    const providersHtml = providers.map((provider, index) => `
        <div class="provider-card animate__animated animate__fadeIn" style="animation-delay: ${index * 0.1}s">
            <div class="provider-header">
                <h3>${provider.businessName || 'Proveedor'}</h3>
                <div class="rating">
                    ${generateStarRating(provider.rating || 4.5)}
                    <span class="rating-value">${(provider.rating || 4.5).toFixed(1)}</span>
                    <span class="reviews">(${provider.totalReviews || 0} reseñas)</span>
                </div>
                <p class="provider-description">${provider.description?.substring(0, 120) || 'Servicios profesionales de calidad'}${provider.description?.length > 120 ? '...' : ''}</p>
            </div>
            
            <div class="provider-body">
                <div class="provider-services">
                    ${(provider.categories || ['Servicios generales']).map(cat => 
                        `<span class="service-tag"><i class="fas fa-tag"></i> ${cat}</span>`
                    ).join('')}
                </div>
                <p class="provider-location"><i class="fas fa-map-marker-alt"></i> ${(provider.neighborhoodsCovered || ['La Taona']).join(', ')}</p>
                ${provider.isVerified ? 
                    '<p class="verified"><i class="fas fa-check-circle"></i> Proveedor verificado</p>' : 
                    ''
                }
            </div>
            
            <div class="provider-footer">
                <span class="price-range">
                    <i class="fas fa-dollar-sign"></i> 
                    Desde $${Math.min(...((provider.services || []).map(s => s.price) || [0]))}
                </span>
                <button class="btn btn-outline btn-sm" onclick="viewProvider('${provider.id || provider._id}')">
                    <i class="fas fa-eye"></i> Ver detalles
                </button>
            </div>
        </div>
    `).join('');
    
    providersGrid.innerHTML = providersHtml;
}

function renderNeighborhoods(neighborhoods) {
    const neighborhoodsGrid = document.getElementById('neighborhoodsGrid');
    if (!neighborhoodsGrid) return;
    
    const neighborhoodsHtml = neighborhoods.map((neighborhood, index) => `
        <div class="neighborhood-card ${neighborhood.featured ? 'featured' : ''} animate__animated animate__fadeInUp" style="animation-delay: ${index * 0.1}s">
            ${neighborhood.featured ? 
                '<span class="featured-badge"><i class="fas fa-star"></i> Disponible</span>' : 
                ''
            }
            <div class="neighborhood-icon">
                <i class="fas ${neighborhood.icon || 'fa-map-marker-alt'}"></i>
            </div>
            <h3>${neighborhood.name}</h3>
            <p class="neighborhood-description">${neighborhood.description}</p>
            <div class="neighborhood-stats">
                <span class="neighborhood-stat">
                    <i class="fas fa-${neighborhood.featured ? 'check-circle' : 'hourglass-half'}"></i>
                    ${neighborhood.featured ? 'Operativo' : 'En desarrollo'}
                </span>
                <span class="neighborhood-stat">
                    <i class="fas fa-${neighborhood.featured ? 'users' : 'user-clock'}"></i>
                    ${neighborhood.featured ? `${neighborhood.serviceCount || 0} servicios` : 'Próximamente'}
                </span>
            </div>
            ${neighborhood.featured ? 
                `<button class="btn btn-outline btn-sm mt-3" onclick="searchByNeighborhood('${neighborhood.name}')">
                    <i class="fas fa-search"></i> Ver servicios
                </button>` : 
                `<button class="btn btn-outline btn-sm mt-3" disabled>
                    <i class="fas fa-clock"></i> Próximamente
                </button>`
            }
        </div>
    `).join('');
    
    neighborhoodsGrid.innerHTML = neighborhoodsHtml;
}

// ============================================
// 9. FUNCIONES AUXILIARES (OPTIMIZADAS)
// ============================================
function getServiceIcon(category) {
    const icons = {
        'Jardinería': '🌿',
        'Limpieza del hogar': '🧹',
        'Limpieza': '🧹',
        'Lavado de autos': '🚗',
        'Chef a domicilio': '👨‍🍳',
        'Carpintería': '🪑',
        'Plomería': '🔧',
        'Electricidad': '💡',
        'Niñera': '👶',
        'Cocina': '🍳'
    };
    return icons[category] || '🛠️';
}

function generateStarRating(rating) {
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;
    const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);
    
    let stars = '';
    for (let i = 0; i < fullStars; i++) stars += '<i class="fas fa-star text-warning"></i>';
    if (hasHalfStar) stars += '<i class="fas fa-star-half-alt text-warning"></i>';
    for (let i = 0; i < emptyStars; i++) stars += '<i class="far fa-star text-warning"></i>';
    
    return stars;
}

function showNotification(message, type = 'info') {
    console.log(`📢 Notificación [${type}]: ${message}`);
    
    const notification = document.getElementById('notification');
    if (!notification) {
        // Fallback simple
        const alertClass = {
            'success': 'alert-success',
            'error': 'alert-danger',
            'warning': 'alert-warning',
            'info': 'alert-info'
        }[type] || 'alert-info';
        
        // Crear notificación temporal
        const alertDiv = document.createElement('div');
        alertDiv.className = `alert ${alertClass} alert-dismissible fade show position-fixed`;
        alertDiv.style.cssText = 'top: 20px; right: 20px; z-index: 9999; max-width: 400px;';
        alertDiv.innerHTML = `
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;
        
        document.body.appendChild(alertDiv);
        
        // Remover después de 5 segundos
        setTimeout(() => {
            alertDiv.remove();
        }, 5000);
        
        return;
    }
    
    const iconMap = {
        'success': 'fa-check-circle',
        'error': 'fa-exclamation-circle',
        'warning': 'fa-exclamation-triangle',
        'info': 'fa-info-circle'
    };
    
    const icon = notification.querySelector('.notification-icon');
    const messageEl = notification.querySelector('.notification-message');
    
    // Configurar tipo
    notification.className = `notification-${type}`;
    
    // Configurar icono y mensaje
    if (icon) icon.className = `fas ${iconMap[type] || 'fa-info-circle'}`;
    if (messageEl) messageEl.textContent = message;
    
    // Mostrar notificación
    notification.classList.add('show');
    
    // Ocultar después de 5 segundos
    setTimeout(() => {
        notification.classList.remove('show');
    }, 5000);
}

function showLoading(show, message = 'Cargando...') {
    const loadingModal = document.getElementById('loadingModal');
    if (!loadingModal) return;
    
    if (show) {
        loadingModal.classList.add('active');
        const messageEl = loadingModal.querySelector('p');
        if (messageEl) messageEl.textContent = message;
    } else {
        loadingModal.classList.remove('active');
    }
}

function togglePassword(inputId) {
    const input = document.getElementById(inputId);
    if (!input) return;
    
    const isPassword = input.type === 'password';
    input.type = isPassword ? 'text' : 'password';
    
    // Actualizar icono
    const toggleBtn = input.parentElement.querySelector('.toggle-password');
    if (toggleBtn) {
        const icon = toggleBtn.querySelector('i');
        if (icon) {
            icon.className = isPassword ? 'fas fa-eye-slash' : 'fas fa-eye';
        }
    }
}

// ============================================
// 10. FUNCIONES DE DEMO (FALLBACK MEJORADO)
// ============================================
function useDemoLogin(email, password) {
    console.log('🎭 Usando modo demo para login');
    
    showLoading(true, 'Usando modo demo...');
    
    setTimeout(() => {
        // Crear usuario demo (con credenciales específicas o cualquier email)
        const demoEmail = email || 'demo@lataona.com';
        
        currentUser = {
            id: 'demo_' + Date.now(),
            name: demoEmail === 'demo@lataona.com' ? 'Usuario Demo' : 'Usuario ' + demoEmail.split('@')[0],
            email: demoEmail,
            neighborhood: 'La Taona',
            role: 'user',
            phone: '099123456',
            createdAt: new Date().toISOString()
        };
        
        authToken = 'demo_token_' + Date.now();
        
        localStorage.setItem('marketplace_token', authToken);
        localStorage.setItem('marketplace_user', JSON.stringify(currentUser));
        
        showNotification('✅ Login exitoso (modo demo)', 'success');
        closeLoginModal();
        updateAuthUI();
        showLoading(false);
    }, 1000);
}

function useDemoRegistration(userData) {
    console.log('🎭 Usando modo demo para registro');
    
    showLoading(true, 'Creando cuenta demo...');
    
    setTimeout(() => {
        currentUser = {
            id: 'demo_' + Date.now(),
            name: userData.name,
            email: userData.email,
            neighborhood: userData.neighborhood,
            role: 'user',
            phone: userData.phone,
            address: userData.address,
            unitNumber: userData.unitNumber,
            createdAt: new Date().toISOString()
        };
        
        authToken = 'demo_token_' + Date.now();
        
        localStorage.setItem('marketplace_token', authToken);
        localStorage.setItem('marketplace_user', JSON.stringify(currentUser));
        
        showNotification(`✅ Cuenta creada exitosamente, ${currentUser.name}! (modo demo)`, 'success');
        closeRegisterModal();
        updateAuthUI();
        showLoading(false);
    }, 1500);
}

function loadDemoServices() {
    console.log('📋 Cargando servicios demo');
    const services = [
        {
            id: 'service1',
            name: 'Jardinería Premium',
            category: 'Jardinería',
            price: 3500,
            description: 'Mantenimiento y diseño completo de jardines con plantas nativas y sistema de riego automático.',
            providerName: 'Jardinería Elegante',
            providerId: 'provider1',
            rating: 4.7,
            duration: '4 horas',
            neighborhoodsCovered: ['La Taona', 'Pocitos']
        },
        {
            id: 'service2',
            name: 'Limpieza Profunda Residencial',
            category: 'Limpieza del hogar',
            price: 2800,
            description: 'Limpieza a fondo de toda la vivienda con productos ecológicos y atención al detalle.',
            providerName: 'Limpieza Total',
            providerId: 'provider3',
            rating: 4.6,
            duration: '3 horas',
            neighborhoodsCovered: ['La Taona']
        },
        {
            id: 'service3',
            name: 'Chef a Domicilio - Cena Gourmet',
            category: 'Chef a domicilio',
            price: 4500,
            description: 'Cena para 4 personas con menú de 3 tiempos diseñado por chef profesional. Incluye ingredientes premium.',
            providerName: 'Chef a Domicilio Premium',
            providerId: 'provider2',
            rating: 4.8,
            duration: '3 horas',
            neighborhoodsCovered: ['La Taona']
        },
        {
            id: 'service4',
            name: 'Lavado de Autos Premium',
            category: 'Lavado de autos',
            price: 1200,
            description: 'Lavado completo interior y exterior con productos premium, cera líquida y aspiración profunda.',
            providerName: 'AutoClean Premium',
            providerId: 'provider4',
            rating: 4.5,
            duration: '1 hora',
            neighborhoodsCovered: ['La Taona']
        },
        {
            id: 'service5',
            name: 'Carpintería Residencial',
            category: 'Carpintería',
            price: 3000,
            description: 'Reparaciones y trabajos de carpintería en el hogar. Muebles a medida y restauración.',
            providerName: 'Carpintería Artesanal',
            providerId: 'provider5',
            rating: 4.4,
            duration: '4 horas',
            neighborhoodsCovered: ['La Taona']
        },
        {
            id: 'service6',
            name: 'Servicio de Niñera Profesional',
            category: 'Niñera',
            price: 2500,
            description: 'Cuidado de niños por profesionales certificados con actividades educativas y recreativas.',
            providerName: 'Niñeras Confiables',
            providerId: 'provider6',
            rating: 4.9,
            duration: '4 horas',
            neighborhoodsCovered: ['La Taona']
        }
    ];
    
    currentServices = services;
    renderServices(services);
}

function loadDemoProviders() {
    console.log('📋 Cargando proveedores demo');
    const providers = [
        {
            id: 'provider1',
            businessName: "Jardinería Elegante",
            description: "Servicio premium de jardinería y paisajismo para barrios privados. Especialistas en diseño y mantenimiento de espacios verdes sostenibles.",
            slogan: "Tu jardín, nuestro arte",
            rating: 4.8,
            totalReviews: 42,
            categories: ["Jardinería", "Paisajismo"],
            neighborhoodsCovered: ["La Taona", "Pocitos"],
            services: [
                { 
                    id: 's1',
                    name: "Mantenimiento mensual", 
                    price: 3500, 
                    duration: "4 horas",
                    description: "Podas, riego, fertilización y control de plagas"
                },
                { 
                    id: 's2',
                    name: "Diseño de jardín", 
                    price: 8000, 
                    duration: "8 horas",
                    description: "Diseño personalizado y paisajismo completo"
                }
            ],
            isVerified: true,
            isPremium: true,
            contact: {
                phone: "099987654",
                email: "jardineria@elegante.com",
                responseTime: "24 horas"
            },
            availability: {
                days: ["Lunes", "Miércoles", "Viernes"],
                startTime: "08:00",
                endTime: "18:00"
            },
            stats: {
                totalBookings: 42,
                completedBookings: 38,
                totalEarnings: 125000,
                repeatClients: 12
            }
        },
        {
            id: 'provider2',
            businessName: "Chef a Domicilio Premium",
            description: "Cenas gourmet en tu hogar con ingredientes de primera calidad y atención personalizada. Menús personalizados para cada ocasión especial.",
            slogan: "Sabores que enamoran",
            rating: 4.9,
            totalReviews: 28,
            categories: ["Chef a domicilio"],
            neighborhoodsCovered: ["La Taona"],
            services: [
                { 
                    id: 's3',
                    name: "Cena para 4 personas", 
                    price: 4500, 
                    duration: "3 horas",
                    description: "Menú de 3 tiempos con vino incluido"
                },
                { 
                    id: 's4',
                    name: "Clase de cocina personalizada", 
                    price: 6000, 
                    duration: "2 horas",
                    description: "Aprende a preparar platos gourmet en casa"
                }
            ],
            isVerified: true,
            isPremium: true,
            contact: {
                phone: "099876543",
                email: "chef@domicilio.com",
                responseTime: "12 horas"
            },
            stats: {
                totalBookings: 28,
                completedBookings: 25,
                totalEarnings: 95000,
                repeatClients: 8
            }
        }
    ];
    
    currentProviders = providers;
    renderProviders(providers);
}

// ============================================
// 11. FUNCIONES DE NEGOCIO (MEJORADAS)
// ============================================
function searchServices() {
    const searchTerm = document.getElementById('searchInput')?.value?.trim();
    const neighborhood = document.getElementById('neighborhoodSelect')?.value;
    
    console.log('🔍 Buscando servicios:', { searchTerm, neighborhood });
    
    if (!searchTerm && !neighborhood) {
        showNotification('Ingresa un término de búsqueda o selecciona un barrio', 'info');
        return;
    }
    
    showLoading(true, 'Buscando servicios...');
    
    // Filtrar servicios
    const filtered = currentServices.filter(service => {
        const matchesSearch = !searchTerm || 
            service.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            service.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
            service.category.toLowerCase().includes(searchTerm.toLowerCase());
        
        const matchesNeighborhood = !neighborhood || 
            neighborhood === 'Todos los barrios' ||
            (service.neighborhoodsCovered && service.neighborhoodsCovered.includes(neighborhood));
        
        return matchesSearch && matchesNeighborhood;
    });
    
    setTimeout(() => {
        if (filtered.length > 0) {
            renderServices(filtered);
            showNotification(`Encontramos ${filtered.length} servicios`, 'success');
            
            // Scroll a la sección de servicios
            document.getElementById('services')?.scrollIntoView({ behavior: 'smooth' });
        } else {
            showNotification('No encontramos servicios con esos criterios', 'warning');
        }
        showLoading(false);
    }, 800);
}

function searchByNeighborhood(neighborhoodName) {
    const select = document.getElementById('neighborhoodSelect');
    if (select) {
        select.value = neighborhoodName;
        searchServices();
    }
}

function viewProvider(providerId) {
    console.log('👁️ Viendo proveedor:', providerId);
    
    // Buscar proveedor
    const provider = currentProviders.find(p => p.id === providerId || p._id === providerId);
    if (!provider) {
        showNotification('Proveedor no encontrado', 'error');
        return;
    }
    
    // Crear contenido del modal
    const modalContent = `
        <div class="provider-detail">
            <div class="provider-header">
                <h2>${provider.businessName}</h2>
                <div class="provider-rating">
                    ${generateStarRating(provider.rating || 4.5)}
                    <span class="rating-text">${(provider.rating || 4.5).toFixed(1)} (${provider.totalReviews || 0} reseñas)</span>
                </div>
                ${provider.isVerified ? 
                    '<span class="verified-badge"><i class="fas fa-check-circle"></i> Proveedor verificado</span>' : 
                    ''
                }
                ${provider.isPremium ? 
                    '<span class="premium-badge"><i class="fas fa-crown"></i> Premium</span>' : 
                    ''
                }
            </div>
            
            <div class="provider-description">
                <h3><i class="fas fa-info-circle"></i> Descripción</h3>
                <p>${provider.description}</p>
                ${provider.slogan ? `<p class="slogan"><em>"${provider.slogan}"</em></p>` : ''}
            </div>
            
            <div class="provider-details">
                <div class="detail-item">
                    <h4><i class="fas fa-tags"></i> Categorías</h4>
                    <p>${(provider.categories || []).join(', ')}</p>
                </div>
                <div class="detail-item">
                    <h4><i class="fas fa-map-marker-alt"></i> Barrios atendidos</h4>
                    <p>${(provider.neighborhoodsCovered || []).join(', ')}</p>
                </div>
                ${provider.contact ? `
                <div class="detail-item">
                    <h4><i class="fas fa-phone"></i> Contacto</h4>
                    <p><i class="fas fa-phone-alt"></i> ${provider.contact.phone || 'No disponible'}</p>
                    ${provider.contact.email ? `<p><i class="fas fa-envelope"></i> ${provider.contact.email}</p>` : ''}
                    ${provider.contact.responseTime ? `<p><i class="fas fa-clock"></i> Respuesta: ${provider.contact.responseTime}</p>` : ''}
                </div>
                ` : ''}
                ${provider.availability ? `
                <div class="detail-item">
                    <h4><i class="fas fa-calendar-alt"></i> Disponibilidad</h4>
                    <p>${(provider.availability.days || []).join(', ')}</p>
                    <p>${provider.availability.startTime || '08:00'} - ${provider.availability.endTime || '18:00'}</p>
                </div>
                ` : ''}
            </div>
            
            <div class="provider-services">
                <h3><i class="fas fa-tools"></i> Servicios ofrecidos</h3>
                <div class="services-list">
                    ${(provider.services || []).map(service => `
                        <div class="service-item">
                            <h4>${service.name}</h4>
                            <p>${service.description || ''}</p>
                            <div class="service-meta">
                                <span class="price">$${service.price}</span>
                                ${service.duration ? `<span class="duration"><i class="fas fa-clock"></i> ${service.duration}</span>` : ''}
                            </div>
                            ${currentUser ? 
                                `<button class="btn btn-sm btn-outline mt-2" onclick="bookService('${provider.id || provider._id}', '${service.id}')">
                                    <i class="fas fa-calendar-check"></i> Reservar
                                </button>` : 
                                ''
                            }
                        </div>
                    `).join('')}
                </div>
            </div>
            
            ${provider.stats ? `
            <div class="provider-stats">
                <h3><i class="fas fa-chart-bar"></i> Estadísticas</h3>
                <div class="stats-grid">
                    <div class="stat-item">
                        <h4>${provider.stats.totalBookings || 0}</h4>
                        <p>Reservas totales</p>
                    </div>
                    <div class="stat-item">
                        <h4>${provider.stats.completedBookings || 0}</h4>
                        <p>Completadas</p>
                    </div>
                    <div class="stat-item">
                        <h4>$${provider.stats.totalEarnings || 0}</h4>
                        <p>Ganancias</p>
                    </div>
                    <div class="stat-item">
                        <h4>${provider.stats.repeatClients || 0}</h4>
                        <p>Clientes recurrentes</p>
                    </div>
                </div>
            </div>
            ` : ''}
            
            <div class="modal-actions">
                <button class="btn btn-outline" onclick="closeProviderModal()">
                    <i class="fas fa-times"></i> Cerrar
                </button>
                ${currentUser ? 
                    `<button class="btn btn-primary" onclick="bookService('${provider.id || provider._id}')">
                        <i class="fas fa-calendar-check"></i> Reservar servicio
                    </button>` : 
                    `<button class="btn btn-primary" onclick="showLoginModal()">
                        <i class="fas fa-sign-in-alt"></i> Inicia sesión para reservar
                    </button>`
                }
            </div>
        </div>
    `;
    
    // Mostrar modal
    const modalContentEl = document.getElementById('providerModalContent');
    if (modalContentEl) {
        modalContentEl.innerHTML = modalContent;
        
        if (typeof bootstrap !== 'undefined') {
            const modal = new bootstrap.Modal(document.getElementById('providerModal'));
            modal.show();
        } else {
            document.getElementById('providerModal').classList.add('active');
            document.body.style.overflow = 'hidden';
        }
    } else {
        // Si no hay modal, mostrar alerta mejorada
        alert(`📋 ${provider.businessName}\n\n${provider.description}\n\n⭐ Rating: ${provider.rating || 'N/A'}\n📍 Barrios: ${provider.neighborhoodsCovered?.join(', ') || 'N/A'}\n💰 Precio desde: $${Math.min(...((provider.services || []).map(s => s.price) || [0]))}`);
    }
}

function viewService(serviceId) {
    console.log('👁️ Viendo servicio:', serviceId);
    
    const service = currentServices.find(s => s.id === serviceId);
    if (!service) {
        showNotification('Servicio no encontrado', 'error');
        return;
    }
    
    // Mostrar detalles del servicio en un modal simple
    const modalContent = `
        <div class="service-detail">
            <h2>${service.name}</h2>
            <div class="service-category">${getServiceIcon(service.category)} ${service.category}</div>
            
            <div class="service-info">
                <p><strong>Descripción:</strong> ${service.description || 'Sin descripción'}</p>
                <p><strong>Precio:</strong> $${service.price}</p>
                ${service.duration ? `<p><strong>Duración:</strong> ${service.duration}</p>` : ''}
                ${service.providerName ? `<p><strong>Proveedor:</strong> ${service.providerName}</p>` : ''}
                ${service.rating ? `<p><strong>Calificación:</strong> ${service.rating}/5</p>` : ''}
            </div>
            
            <div class="modal-actions">
                <button class="btn btn-outline" onclick="closeServiceModal()">Cerrar</button>
                ${currentUser ? 
                    `<button class="btn btn-primary" onclick="bookServiceFromDetail('${service.id}')">
                        <i class="fas fa-calendar-check"></i> Reservar ahora
                    </button>` : 
                    `<button class="btn btn-primary" onclick="showLoginModal()">
                        <i class="fas fa-sign-in-alt"></i> Iniciar sesión para reservar
                    </button>`
                }
            </div>
        </div>
    `;
    
    // Crear modal temporal si no existe
    let serviceModal = document.getElementById('serviceModal');
    if (!serviceModal) {
        serviceModal = document.createElement('div');
        serviceModal.id = 'serviceModal';
        serviceModal.className = 'modal fade';
        serviceModal.innerHTML = `
            <div class="modal-dialog modal-dialog-centered">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">Detalles del Servicio</h5>
                        <button type="button" class="btn-close" onclick="closeServiceModal()"></button>
                    </div>
                    <div class="modal-body" id="serviceModalContent">
                        ${modalContent}
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(serviceModal);
    } else {
        document.getElementById('serviceModalContent').innerHTML = modalContent;
    }
    
    // Mostrar modal
    if (typeof bootstrap !== 'undefined') {
        const modal = new bootstrap.Modal(serviceModal);
        modal.show();
    } else {
        serviceModal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
}

function closeProviderModal() {
    if (typeof bootstrap !== 'undefined') {
        const modal = bootstrap.Modal.getInstance(document.getElementById('providerModal'));
        if (modal) modal.hide();
    } else {
        document.getElementById('providerModal')?.classList.remove('active');
        document.body.style.overflow = 'auto';
    }
}

function closeServiceModal() {
    const serviceModal = document.getElementById('serviceModal');
    if (!serviceModal) return;
    
    if (typeof bootstrap !== 'undefined') {
        const modal = bootstrap.Modal.getInstance(serviceModal);
        if (modal) modal.hide();
    } else {
        serviceModal.classList.remove('active');
        document.body.style.overflow = 'auto';
    }
}

async function bookService(providerId, serviceId = null) {
    if (!currentUser) {
        showLoginModal();
        return;
    }
    
    console.log('📅 Reservando servicio:', { providerId, serviceId });
    
    // Aquí iría la lógica completa de reserva
    showNotification('Funcionalidad de reserva en desarrollo', 'info');
    
    // Ejemplo básico:
    try {
        const service = serviceId ? 
            currentServices.find(s => s.id === serviceId) : 
            null;
        
        const bookingData = {
            providerId,
            serviceId: serviceId || 'general',
            serviceName: service ? service.name : 'Servicio general',
            date: new Date().toISOString().split('T')[0],
            time: '10:00',
            address: currentUser.address || 'Dirección no especificada',
            unitNumber: currentUser.unitNumber || 'N/A',
            price: service ? service.price : 1000,
            notes: ''
        };
        
        const response = await fetch(`${API_BASE_URL}/bookings`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify(bookingData)
        });
        
        if (response.ok) {
            const data = await response.json();
            if (data.success) {
                showNotification('✅ Reserva creada exitosamente', 'success');
                closeProviderModal();
            } else {
                throw new Error(data.error || 'Error creando reserva');
            }
        } else {
            throw new Error('Error del servidor');
        }
    } catch (error) {
        console.error('❌ Error creando reserva:', error);
        showNotification('Error creando la reserva. Usando modo demo.', 'warning');
        
        // Modo demo
        setTimeout(() => {
            showNotification('✅ Reserva simulada creada exitosamente (modo demo)', 'success');
            closeProviderModal();
        }, 1000);
    }
}

function bookServiceFromDetail(serviceId) {
    const service = currentServices.find(s => s.id === serviceId);
    if (service && service.providerId) {
        bookService(service.providerId, serviceId);
    } else {
        showNotification('No se puede reservar este servicio', 'error');
    }
}

// ============================================
// 12. VERIFICACIÓN DEL BACKEND
// ============================================
async function checkBackendStatus() {
    try {
        console.log('🌐 Verificando conexión con el backend...');
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);
        
        const response = await fetch(`${API_BASE_URL}/status`, {
            signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        if (response.ok) {
            const data = await response.json();
            console.log('✅ Backend conectado:', data.app);
            return true;
        }
        return false;
    } catch (error) {
        console.warn('⚠️  Backend no disponible:', error.message);
        return false;
    }
}

// ============================================
// 13. FUNCIONES DE LOGOUT
// ============================================
function logout() {
    console.log('👋 Cerrando sesión...');
    
    // Mostrar loading
    const logoutLoading = document.getElementById('logoutLoading');
    if (logoutLoading) logoutLoading.style.display = 'flex';
    
    setTimeout(() => {
        // Limpiar datos
        clearAuthData();
        
        // Ocultar loading
        if (logoutLoading) logoutLoading.style.display = 'none';
        
        // Cerrar modales
        closeAllModals();
        if (typeof bootstrap !== 'undefined') {
            // Cerrar todos los modales de Bootstrap
            document.querySelectorAll('.modal').forEach(modal => {
                const bsModal = bootstrap.Modal.getInstance(modal);
                if (bsModal) bsModal.hide();
            });
        }
        
        // Notificar y recargar
        showNotification('✅ Sesión cerrada correctamente', 'success');
        
        setTimeout(() => {
            location.reload();
        }, 1000);
    }, 800);
}

// ============================================
// 14. FUNCIONES PARA OTRAS PÁGINAS
// ============================================
function showMyBookings() {
    closeAccountModal();
    
    if (!currentUser) {
        showLoginModal();
        return;
    }
    
    // Aquí redirigirías a la página de reservas o cargarías las reservas
    showNotification('Redirigiendo a mis reservas...', 'info');
    
    // Simular redirección
    setTimeout(() => {
        // window.location.href = 'my-bookings.html';
        showNotification('Página de reservas en desarrollo', 'warning');
    }, 500);
}

function showMyProfile() {
    closeAccountModal();
    
    if (!currentUser) {
        showLoginModal();
        return;
    }
    
    // Aquí mostrarías un formulario para editar el perfil
    const profileModalContent = `
        <div class="profile-edit">
            <h3><i class="fas fa-user-edit"></i> Editar Perfil</h3>
            <form id="editProfileForm">
                <div class="mb-3">
                    <label class="form-label">Nombre</label>
                    <input type="text" class="form-control" value="${currentUser.name || ''}" id="editName">
                </div>
                <div class="mb-3">
                    <label class="form-label">Teléfono</label>
                    <input type="tel" class="form-control" value="${currentUser.phone || ''}" id="editPhone">
                </div>
                <div class="mb-3">
                    <label class="form-label">Dirección</label>
                    <input type="text" class="form-control" value="${currentUser.address || ''}" id="editAddress">
                </div>
                <div class="mb-3">
                    <label class="form-label">Unidad</label>
                    <input type="text" class="form-control" value="${currentUser.unitNumber || ''}" id="editUnit">
                </div>
                <div class="modal-actions">
                    <button type="button" class="btn btn-outline" onclick="closeProfileModal()">Cancelar</button>
                    <button type="submit" class="btn btn-primary">Guardar Cambios</button>
                </div>
            </form>
        </div>
    `;
    
    // Crear o actualizar modal de perfil
    let profileModal = document.getElementById('profileModal');
    if (!profileModal) {
        profileModal = document.createElement('div');
        profileModal.id = 'profileModal';
        profileModal.className = 'modal fade';
        profileModal.innerHTML = `
            <div class="modal-dialog modal-dialog-centered">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">Editar Perfil</h5>
                        <button type="button" class="btn-close" onclick="closeProfileModal()"></button>
                    </div>
                    <div class="modal-body" id="profileModalContent">
                        ${profileModalContent}
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(profileModal);
        
        // Configurar submit del formulario
        document.getElementById('editProfileForm')?.addEventListener('submit', function(e) {
            e.preventDefault();
            showNotification('Funcionalidad en desarrollo', 'info');
            closeProfileModal();
        });
    } else {
        document.getElementById('profileModalContent').innerHTML = profileModalContent;
    }
    
    // Mostrar modal
    if (typeof bootstrap !== 'undefined') {
        const modal = new bootstrap.Modal(profileModal);
        modal.show();
    } else {
        profileModal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
}

function closeProfileModal() {
    const profileModal = document.getElementById('profileModal');
    if (!profileModal) return;
    
    if (typeof bootstrap !== 'undefined') {
        const modal = bootstrap.Modal.getInstance(profileModal);
        if (modal) modal.hide();
    } else {
        profileModal.classList.remove('active');
        document.body.style.overflow = 'auto';
    }
}

function showProviderDashboard() {
    if (currentUser?.role === 'provider') {
        window.open('provider-dashboard.html', '_blank');
    } else {
        showNotification('Esta función es solo para proveedores verificados', 'warning');
        
        // Preguntar si quiere registrarse como proveedor
        if (currentUser && confirm('¿Deseas registrarte como proveedor?')) {
            window.open('provider-registration.html', '_blank');
        }
    }
}

// ============================================
// 15. EXPORTAR FUNCIONES PARA HTML
// ============================================
window.showLoginModal = showLoginModal;
window.closeLoginModal = closeLoginModal;
window.showRegisterModal = showRegisterModal;
window.closeRegisterModal = closeRegisterModal;
window.showForgotPassword = showForgotPassword;
window.closeForgotPasswordModal = closeForgotPasswordModal;
window.showAccountModal = showAccountModal;
window.closeAccountModal = closeAccountModal;
window.togglePassword = togglePassword;
window.searchServices = searchServices;
window.searchByNeighborhood = searchByNeighborhood;
window.viewProvider = viewProvider;
window.viewService = viewService;
window.closeProviderModal = closeProviderModal;
window.closeServiceModal = closeServiceModal;
window.bookService = bookService;
window.bookServiceFromDetail = bookServiceFromDetail;
window.logout = logout;
window.showMyBookings = showMyBookings;
window.showMyProfile = showMyProfile;
window.showProviderDashboard = showProviderDashboard;
window.closeProfileModal = closeProfileModal;

// Función para cargar todos los proveedores
window.loadAllProviders = function() {
    if (currentProviders && currentProviders.length > 0) {
        renderProviders(currentProviders);
        showNotification(`Mostrando todos los ${currentProviders.length} proveedores`, 'success');
        
        // Scroll a la sección de proveedores
        document.getElementById('providers')?.scrollIntoView({ behavior: 'smooth' });
    } else {
        showNotification('No hay proveedores para mostrar', 'warning');
    }
};

// Función para toggle password (compatible con Bootstrap)
window.togglePassword = function(inputId) {
    const input = document.getElementById(inputId);
    if (!input) return;
    
    const isPassword = input.type === 'password';
    input.type = isPassword ? 'text' : 'password';
    
    // Buscar icono en cualquier estructura
    const icon = document.getElementById(inputId + 'ToggleIcon') || 
                 input.parentElement.querySelector('.toggle-password i') ||
                 input.closest('.input-group')?.querySelector('.toggle-password i');
    
    if (icon) {
        // Detectar si estamos usando Bootstrap Icons o Font Awesome
        if (icon.classList.contains('bi')) {
            icon.className = isPassword ? 'bi bi-eye-slash' : 'bi bi-eye';
        } else {
            icon.className = isPassword ? 'fas fa-eye-slash' : 'fas fa-eye';
        }
    }
};

// ============================================
// 16. CONFIGURACIÓN DE FORMULARIOS BOOTSTRAP
// ============================================
(function() {
    'use strict';
    
    // Configurar validación de formularios si Bootstrap está disponible
    if (typeof bootstrap !== 'undefined') {
        const forms = document.querySelectorAll('.needs-validation');
        
        Array.from(forms).forEach(form => {
            form.addEventListener('submit', event => {
                if (!form.checkValidity()) {
                    event.preventDefault();
                    event.stopPropagation();
                }
                
                form.classList.add('was-validated');
            }, false);
        });
    }
})();

// ============================================
// 17. INICIALIZACIÓN FINAL Y DETECCIÓN DE PÁGINA
// ============================================
const currentPage = window.location.pathname;
console.log('📄 Página actual:', currentPage);

// Configuraciones específicas por página
if (currentPage.includes('provider-registration.html')) {
    console.log('🏪 Página de registro de proveedores detectada');
    // La lógica específica está en ese archivo
} else if (currentPage.includes('provider-dashboard.html')) {
    console.log('📊 Dashboard de proveedor detectado');
    // La lógica específica está en ese archivo
} else if (currentPage.includes('index.html') || currentPage.endsWith('/')) {
    console.log('🏠 Página principal - Configuración completa');
    // Ya estamos en la página principal, todo configurado
} else {
    console.log('🌐 Otra página - Configuración básica');
}

// ============================================
// 18. MANEJO OFFLINE / CONEXIÓN
// ============================================
window.addEventListener('online', () => {
    console.log('🌐 Conexión restablecida');
    showNotification('Conexión restablecida', 'success');
    
    // Intentar reconectar con el backend
    checkBackendStatus().then(available => {
        isBackendAvailable = available;
        updateAuthUI();
        
        if (available) {
            // Recargar datos si es necesario
            loadInitialData();
        }
    });
});

window.addEventListener('offline', () => {
    console.log('⚠️  Sin conexión a internet');
    showNotification('Sin conexión a internet - Modo demo activado', 'warning');
    isBackendAvailable = false;
    updateAuthUI();
});

// ============================================
// 19. ANIMACIONES Y EFECTOS VISUALES
// ============================================
// Agregar animaciones a elementos cuando son visibles
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('animate__animated', 'animate__fadeInUp');
            observer.unobserve(entry.target);
        }
    });
}, observerOptions);

// Observar elementos importantes cuando el DOM esté cargado
setTimeout(() => {
    document.querySelectorAll('.service-card, .provider-card, .neighborhood-card').forEach(el => {
        observer.observe(el);
    });
}, 1000);