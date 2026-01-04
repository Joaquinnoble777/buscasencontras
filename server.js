// server.js - Versión Simplificada para Node.js v22
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const path = require('path');

// Inicializar Express
const app = express();
const PORT = 5001;
const JWT_SECRET = 'un_secreto_muy_largo_y_seguro_123456';

// Middleware básico
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir archivos estáticos
app.use(express.static(path.join(__dirname, '../frontend')));

// ============================================
// MODELOS BÁSICOS
// ============================================

// 1. Esquema de Usuario
const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true },
    phone: { type: String, required: true },
    neighborhood: { type: String, required: true },
    address: { type: String, required: true },
    unitNumber: { type: String, required: true },
    role: { type: String, enum: ['user', 'provider', 'admin'], default: 'user' },
    isActive: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now }
});

// 2. Esquema de Servicio
const serviceSchema = new mongoose.Schema({
    name: { type: String, required: true },
    description: { type: String, required: true },
    category: { type: String, required: true },
    price: { type: Number, required: true },
    duration: { type: String, default: '2 horas' },
    providerName: { type: String, required: true },
    providerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Provider' },
    isActive: { type: Boolean, default: true },
    icon: { type: String, default: '🔧' },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    createdAt: { type: Date, default: Date.now }
});

// 3. Esquema de Proveedor
const providerSchema = new mongoose.Schema({
    businessName: { type: String, required: true },
    description: { type: String, required: true },
    contactName: { type: String, required: true },
    categories: [{ type: String }],
    neighborhoodsCovered: [{ type: String }],
    rating: { type: Number, default: 0, min: 0, max: 5 },
    phone: { type: String, required: true },
    email: { type: String, required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    isVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now }
});

// 4. Esquema de Reserva
const bookingSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    provider: { type: mongoose.Schema.Types.ObjectId, ref: 'Provider', required: true },
    service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
    date: { type: Date, required: true },
    time: { type: String, required: true },
    duration: { type: Number, required: true, min: 1, max: 8 },
    status: { type: String, enum: ['pending', 'confirmed', 'completed', 'cancelled', 'rejected'], default: 'pending' },
    address: { type: String, required: true },
    notes: { type: String, maxlength: 500 },
    totalPrice: { type: Number, required: true, min: 0 },
    paymentStatus: { type: String, enum: ['pending', 'paid', 'refunded'], default: 'pending' },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

// Crear modelos
const User = mongoose.model('User', userSchema);
const Service = mongoose.model('Service', serviceSchema);
const Provider = mongoose.model('Provider', providerSchema);
const Booking = mongoose.model('Booking', bookingSchema);

// ============================================
// CONEXIÓN A MONGODB
// ============================================

console.log('🔗 Conectando a MongoDB Atlas...');
const MONGODB_URI = 'mongodb+srv://market_user:market123@cluster0.mmn5rqh.mongodb.net/marketplace-barrios?retryWrites=true&w=majority&appName=Cluster0';

mongoose.connect(MONGODB_URI)
    .then(() => {
        console.log('✅ CONECTADO A MONGODB ATLAS');
        console.log('📁 Base de datos: marketplace-barrios');
    })
    .catch(err => {
        console.error('❌ ERROR DE CONEXIÓN:', err.message);
        console.log('📦 Continuando en MODO DEMO...');
    });

// ============================================
// MIDDLEWARE DE AUTENTICACIÓN
// ============================================

const authMiddleware = async (req, res, next) => {
    try {
        const token = req.header('Authorization')?.replace('Bearer ', '');
        
        if (!token) {
            return res.status(401).json({ error: 'Acceso denegado. Token requerido.' });
        }
        
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
        next();
    } catch (error) {
        res.status(401).json({ error: 'Token inválido' });
    }
};

// ============================================
// RUTAS BÁSICAS
// ============================================

// 1. RUTA DE PRUEBA
app.get('/api/test', (req, res) => {
    res.json({
        success: true,
        message: 'API funcionando correctamente',
        timestamp: new Date().toISOString(),
        database: {
            connected: mongoose.connection.readyState === 1
        }
    });
});

// 2. OBTENER SERVICIOS
app.get('/api/services', async (req, res) => {
    try {
        let services = [];
        
        if (mongoose.connection.readyState === 1) {
            services = await Service.find({ isActive: true })
                .populate('providerId', 'businessName contactName phone email')
                .limit(20);
        }
        
        if (services.length === 0) {
            services = [
                {
                    _id: '1',
                    name: 'Jardinería Premium',
                    description: 'Mantenimiento y diseño completo de jardines',
                    category: 'Jardinería',
                    price: 3500,
                    providerName: 'Jardinería Elegante',
                    providerId: {
                        businessName: 'Jardinería Elegante',
                        contactName: 'Juan Pérez',
                        phone: '099123456'
                    }
                },
                {
                    _id: '2',
                    name: 'Limpieza Profunda',
                    description: 'Limpieza a fondo de toda la vivienda',
                    category: 'Limpieza',
                    price: 2800,
                    providerName: 'Limpieza Total',
                    providerId: {
                        businessName: 'Limpieza Total',
                        contactName: 'Carlos Rodríguez',
                        phone: '098765432'
                    }
                }
            ];
        }
        
        res.json({ success: true, data: services });
        
    } catch (error) {
        res.status(500).json({ success: false, error: 'Error al obtener servicios' });
    }
});

// 3. REGISTRO DE USUARIO
app.post('/api/auth/register', async (req, res) => {
    try {
        const { name, email, password, phone, neighborhood, address, unitNumber } = req.body;
        
        if (!name || !email || !password) {
            return res.status(400).json({ error: 'Nombre, email y contraseña son requeridos' });
        }
        
        // Hashear contraseña
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        
        const user = new User({
            name,
            email,
            password: hashedPassword,
            phone: phone || '000000000',
            neighborhood: neighborhood || 'La Tahona',
            address: address || 'Sin dirección',
            unitNumber: unitNumber || 'Sin unidad'
        });
        
        await user.save();
        
        const token = jwt.sign(
            { userId: user._id, email: user.email, role: user.role },
            JWT_SECRET,
            { expiresIn: '7d' }
        );
        
        res.status(201).json({
            success: true,
            message: 'Usuario registrado exitosamente',
            token,
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
        
    } catch (error) {
        res.status(500).json({ success: false, error: 'Error al registrar usuario' });
    }
});

// 4. LOGIN DE USUARIO
app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        
        if (!email || !password) {
            return res.status(400).json({ error: 'Email y contraseña son requeridos' });
        }
        
        // Usuario demo
        if (email === 'demo@lataona.com' && password === 'demo123') {
            const token = jwt.sign(
                { userId: 'demo_user', email: 'demo@lataona.com', role: 'user' },
                JWT_SECRET,
                { expiresIn: '7d' }
            );
            
            return res.json({
                success: true,
                message: 'Login exitoso',
                token,
                user: {
                    _id: 'demo_user',
                    name: 'Usuario Demo',
                    email: 'demo@lataona.com',
                    role: 'user'
                }
            });
        }
        
        // Buscar usuario en BD
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(401).json({ error: 'Credenciales inválidas' });
        }
        
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(401).json({ error: 'Credenciales inválidas' });
        }
        
        const token = jwt.sign(
            { userId: user._id, email: user.email, role: user.role },
            JWT_SECRET,
            { expiresIn: '7d' }
        );
        
        res.json({
            success: true,
            message: 'Login exitoso',
            token,
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
        
    } catch (error) {
        res.status(500).json({ success: false, error: 'Error al iniciar sesión' });
    }
});

// 5. CREAR RESERVA
app.post('/api/bookings', authMiddleware, async (req, res) => {
    try {
        const { providerId, serviceId, date, time, duration, address, notes } = req.body;
        
        // Validar
        if (!providerId || !serviceId || !date || !time || !duration || !address) {
            return res.status(400).json({ error: 'Faltan campos obligatorios' });
        }
        
        // Crear reserva simple
        const booking = new Booking({
            user: req.user.userId,
            provider: providerId,
            service: serviceId,
            date: new Date(date),
            time,
            duration,
            address,
            notes: notes || '',
            totalPrice: 3500 // Precio fijo por ahora
        });
        
        await booking.save();
        
        res.status(201).json({
            success: true,
            message: 'Reserva creada exitosamente',
            booking
        });
        
    } catch (error) {
        res.status(500).json({ success: false, error: 'Error al crear reserva' });
    }
});

// 6. OBTENER MIS RESERVAS
app.get('/api/bookings/my-bookings', authMiddleware, async (req, res) => {
    try {
        const bookings = await Booking.find({ user: req.user.userId })
            .populate('provider', 'businessName contactName phone')
            .populate('service', 'name price')
            .sort({ createdAt: -1 });
        
        res.json({
            success: true,
            bookings: bookings || []
        });
        
    } catch (error) {
        res.status(500).json({ success: false, error: 'Error al obtener reservas' });
    }
});

// ============================================
// RUTA PRINCIPAL
// ============================================

app.get('/', (req, res) => {
    res.json({
        message: '🚀 Marketplace Buscas, Encontrás',
        version: '1.0.0',
        endpoints: {
            test: 'GET /api/test',
            services: 'GET /api/services',
            auth: {
                register: 'POST /api/auth/register',
                login: 'POST /api/auth/login'
            },
            bookings: {
                create: 'POST /api/bookings (auth)',
                myBookings: 'GET /api/bookings/my-bookings (auth)'
            }
        },
        demo: 'demo@lataona.com / demo123'
    });
});

// ============================================
// INICIAR SERVIDOR
// ============================================

app.listen(PORT, () => {
    console.log(`\n🚀 Servidor iniciado en http://localhost:${PORT}`);
    console.log(`📡 Puerto: ${PORT}`);
    console.log(`🌐 CORS: Habilitado`);
    console.log(`\n📋 Endpoints disponibles:`);
    console.log(`   🔧 Servicios: http://localhost:${PORT}/api/services`);
    console.log(`   🔐 Login: POST http://localhost:${PORT}/api/auth/login`);
    console.log(`   📅 Reservas: http://localhost:${PORT}/api/bookings/my-bookings`);
    console.log(`\n⚡ Prueba rápida:`);
    console.log(`   curl http://localhost:${PORT}/api/services`);
});



// ============================================
// 7. CANCELAR RESERVA
// ============================================
app.put('/api/bookings/:id/cancel', authMiddleware, async (req, res) => {
    try {
        const bookingId = req.params.id;
        const userId = req.user.userId;
        
        if (!mongoose.Types.ObjectId.isValid(bookingId)) {
            return res.status(400).json({ error: 'ID de reserva inválido' });
        }
        
        // Buscar la reserva
        const booking = await Booking.findById(bookingId);
        if (!booking) {
            return res.status(404).json({ error: 'Reserva no encontrada' });
        }
        
        // Verificar que el usuario sea el dueño de la reserva
        if (booking.user.toString() !== userId) {
            // Si no es el usuario, verificar si es el proveedor
            const isProvider = booking.provider.toString() === userId;
            if (!isProvider) {
                return res.status(403).json({ error: 'No tienes permiso para cancelar esta reserva' });
            }
        }
        
        // Verificar que la reserva no esté ya completada o cancelada
        if (booking.status === 'completed') {
            return res.status(400).json({ error: 'No se puede cancelar una reserva ya completada' });
        }
        
        if (booking.status === 'cancelled') {
            return res.status(400).json({ error: 'La reserva ya está cancelada' });
        }
        
        // Calcular si está dentro del plazo de cancelación (24 horas)
        const bookingDate = new Date(booking.date);
        const now = new Date();
        const hoursDifference = (bookingDate - now) / (1000 * 60 * 60);
        
        if (hoursDifference < 24) {
            return res.status(400).json({ 
                error: 'No se puede cancelar con menos de 24 horas de anticipación' 
            });
        }
        
        // Actualizar estado de la reserva
        booking.status = 'cancelled';
        booking.updatedAt = new Date();
        
        await booking.save();
        
        res.json({
            success: true,
            message: 'Reserva cancelada exitosamente',
            booking
        });
        
    } catch (error) {
        console.error('Error cancelando reserva:', error);
        res.status(500).json({ success: false, error: 'Error al cancelar la reserva' });
    }
});

// ============================================
// 8. OBTENER RESERVA ESPECÍFICA
// ============================================
app.get('/api/bookings/:id', authMiddleware, async (req, res) => {
    try {
        const bookingId = req.params.id;
        
        const booking = await Booking.findById(bookingId)
            .populate('provider', 'businessName contactName phone email')
            .populate('service', 'name price')
            .populate('user', 'name email phone');
        
        if (!booking) {
            return res.status(404).json({ error: 'Reserva no encontrada' });
        }
        
        res.json({
            success: true,
            booking
        });
        
    } catch (error) {
        res.status(500).json({ success: false, error: 'Error al obtener la reserva' });
    }
});