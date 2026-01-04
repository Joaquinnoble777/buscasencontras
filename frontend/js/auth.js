// Sistema de autenticación
const API_URL = 'http://localhost:5001/api';

async function loginUser(email, password) {
    try {
        showLoading();
        
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });
        
        hideLoading();
        
        const data = await response.json();
        
        if (response.ok) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            
            updateAuthUI();
            closeModal('loginModal');
            showNotification('Login exitoso', 'success');
            
            return true;
        } else {
            showNotification(data.error || 'Error en login', 'error');
            return false;
        }
    } catch (error) {
        hideLoading();
        console.error('Error en login:', error);
        showNotification('Error de conexión con el servidor', 'error');
        return false;
    }
}

async function registerUser(userData) {
    try {
        showLoading();
        
        const response = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(userData)
        });
        
        hideLoading();
        
        const data = await response.json();
        
        if (response.ok) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            
            updateAuthUI();
            closeModal('registerModal');
            showNotification('Registro exitoso. ¡Bienvenido!', 'success');
            
            return true;
        } else {
            showNotification(data.error || 'Error en registro', 'error');
            return false;
        }
    } catch (error) {
        hideLoading();
        console.error('Error en registro:', error);
        showNotification('Error de conexión con el servidor', 'error');
        return false;
    }
}

function checkAuth() {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    
    if (token && user.email) {
        updateAuthUI();
        return true;
    }
    
    updateAuthUI();
    return false;
}

function logoutUser() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    updateAuthUI();
    showNotification('Sesión cerrada exitosamente', 'info');
    
    if (window.location.pathname.includes('mis-reservas.html')) {
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1000);
    }
}

function updateAuthUI() {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const authButtons = document.getElementById('authButtons');
    
    if (!authButtons) return;
    
    if (token && user.email) {
        authButtons.innerHTML = `
            <div class="user-info">
                <span class="user-greeting">Hola, ${user.name || 'Usuario'}</span>
                <div class="user-dropdown">
                    <button class="btn btn-secondary dropdown-toggle" type="button">
                        <i class="fas fa-user"></i>
                    </button>
                    <div class="dropdown-content">
                        <a href="mis-reservas.html">
                            <i class="fas fa-calendar-check"></i> Mis Reservas
                        </a>
                        <div class="dropdown-divider"></div>
                        <a href="#" onclick="logoutUser()">
                            <i class="fas fa-sign-out-alt"></i> Cerrar Sesión
                        </a>
                    </div>
                </div>
            </div>
        `;
    } else {
        authButtons.innerHTML = `
            <button class="btn btn-outline" onclick="showLoginModal()">
                <i class="fas fa-sign-in-alt"></i> Iniciar Sesión
            </button>
            <button class="btn btn-primary" onclick="showRegisterModal()">
                <i class="fas fa-user-plus"></i> Registrarse
            </button>
        `;
    }
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', function() {
    checkAuth();
});