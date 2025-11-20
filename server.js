const express = require('express');
const path = require('path');
const fs = require('fs-extra');
const multer = require('multer');
const session = require('express-session');
const bcrypt = require('bcrypt');

const app = express();
const PORT = process.env.PORT || 3001;

// EJS template engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Session configuration
app.use(session({
    secret: 'icon-sharing-secret-key-change-in-production',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 } // 24 hours
}));

// Static files
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/user-photos', express.static(path.join(__dirname, 'user-photos')));

// Body parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Uploads klasörünü oluştur
const uploadsDir = path.join(__dirname, 'uploads');
const userPhotosDir = path.join(__dirname, 'user-photos');
fs.ensureDirSync(uploadsDir);
fs.ensureDirSync(userPhotosDir);

// Multer configuration
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + '-' + file.originalname);
    }
});

const upload = multer({
    storage: storage,
    fileFilter: (req, file, cb) => {
        // PNG, SVG, GIF ve MP4 dosyalarına izin ver
        const allowedTypes = ['image/png', 'image/svg+xml', 'image/gif', 'video/mp4'];
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Only PNG, SVG, GIF and MP4 files are allowed!'), false);
        }
    },
    limits: {
        fileSize: 10 * 1024 * 1024 // 10MB limit
    }
});

// User photo upload
const userPhotoStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, userPhotosDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + '-' + file.originalname);
    }
});

const uploadUserPhoto = multer({
    storage: userPhotoStorage,
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Sadece resim dosyaları yüklenebilir!'), false);
        }
    },
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB limit
    }
});

// Kullanıcıları getir
function getUsers() {
    try {
        const usersFile = path.join(__dirname, 'data', 'users.json');
        if (fs.existsSync(usersFile)) {
            return JSON.parse(fs.readFileSync(usersFile, 'utf8'));
        }
        return [];
    } catch (error) {
        console.error('Kullanıcılar yüklenirken hata:', error);
        return [];
    }
}

// Kullanıcıları kaydet
function saveUsers(users) {
    try {
        const dataDir = path.join(__dirname, 'data');
        fs.ensureDirSync(dataDir);
        const usersFile = path.join(dataDir, 'users.json');
        fs.writeFileSync(usersFile, JSON.stringify(users, null, 2));
    } catch (error) {
        console.error('Kullanıcılar kaydedilirken hata:', error);
    }
}

// Get client IP address
function getClientIP(req) {
    return req.headers['x-forwarded-for']?.split(',')[0] || 
           req.headers['x-real-ip'] || 
           req.connection.remoteAddress || 
           req.socket.remoteAddress ||
           (req.connection.socket ? req.connection.socket.remoteAddress : null) ||
           'unknown';
}

// Get banned users
function getBannedUsers() {
    try {
        const bannedFile = path.join(__dirname, 'data', 'banned.json');
        if (fs.existsSync(bannedFile)) {
            return JSON.parse(fs.readFileSync(bannedFile, 'utf8'));
        }
        return {};
    } catch (error) {
        console.error('Banned users yüklenirken hata:', error);
        return {};
    }
}

// Save banned users
function saveBannedUsers(banned) {
    try {
        const dataDir = path.join(__dirname, 'data');
        fs.ensureDirSync(dataDir);
        const bannedFile = path.join(dataDir, 'banned.json');
        fs.writeFileSync(bannedFile, JSON.stringify(banned, null, 2));
    } catch (error) {
        console.error('Banned users kaydedilirken hata:', error);
    }
}

// Check if user has paid (for now, we'll check if user has premium or payment status)
function hasUserPaid(user) {
    // For now, we'll assume users with isAdmin or a payment field have paid
    // You can modify this logic based on your payment system
    return user.isAdmin || user.hasPaid || user.premium || false;
}

// Favorileri getir
function getFavorites() {
    try {
        const favoritesFile = path.join(__dirname, 'data', 'favorites.json');
        if (fs.existsSync(favoritesFile)) {
            return JSON.parse(fs.readFileSync(favoritesFile, 'utf8'));
        }
        return {};
    } catch (error) {
        console.error('Favoriler yüklenirken hata:', error);
        return {};
    }
}

// Favorileri kaydet
function saveFavorites(favorites) {
    try {
        const dataDir = path.join(__dirname, 'data');
        fs.ensureDirSync(dataDir);
        const favoritesFile = path.join(dataDir, 'favorites.json');
        fs.writeFileSync(favoritesFile, JSON.stringify(favorites, null, 2));
    } catch (error) {
        console.error('Favoriler kaydedilirken hata:', error);
    }
}

// Downloads getir
function getDownloads() {
    try {
        const downloadsFile = path.join(__dirname, 'data', 'downloads.json');
        if (fs.existsSync(downloadsFile)) {
            return JSON.parse(fs.readFileSync(downloadsFile, 'utf8'));
        }
        return {};
    } catch (error) {
        console.error('Downloads yüklenirken hata:', error);
        return {};
    }
}

// Downloads kaydet
function saveDownloads(downloads) {
    try {
        const dataDir = path.join(__dirname, 'data');
        fs.ensureDirSync(dataDir);
        const downloadsFile = path.join(dataDir, 'downloads.json');
        fs.writeFileSync(downloadsFile, JSON.stringify(downloads, null, 2));
    } catch (error) {
        console.error('Downloads kaydedilirken hata:', error);
    }
}

// İkonları getir
function getIcons() {
    try {
        const iconsFile = path.join(__dirname, 'data', 'icons.json');
        if (fs.existsSync(iconsFile)) {
            return JSON.parse(fs.readFileSync(iconsFile, 'utf8'));
        }
        return [];
    } catch (error) {
        console.error('İkonlar yüklenirken hata:', error);
        return [];
    }
}

// İkonları kaydet
function saveIcons(icons) {
    try {
        const dataDir = path.join(__dirname, 'data');
        fs.ensureDirSync(dataDir);
        const iconsFile = path.join(dataDir, 'icons.json');
        fs.writeFileSync(iconsFile, JSON.stringify(icons, null, 2));
    } catch (error) {
        console.error('İkonlar kaydedilirken hata:', error);
    }
}

// Check banned middleware for all routes
app.use((req, res, next) => {
    if (req.session.user) {
        const banned = getBannedUsers();
        const userId = String(req.session.user.id);
        
        if (banned[userId] && banned[userId].isBanned) {
            req.session.destroy();
            return res.redirect('/?banned=1');
        }
    }
    next();
});

// Ana sayfa
// IP ban check middleware for all routes
app.use((req, res, next) => {
    const clientIP = getClientIP(req);
    if (isIPBanned(clientIP)) {
        // Check if it's an API request (starts with /api)
        if (req.path.startsWith('/api')) {
            return res.status(403).json({ error: 'This IP address has been banned. Please contact support.' });
        }
        // For HTML pages, render with error message
        if (req.accepts('html')) {
            const icons = getIcons(); // Get icons for the template
            return res.status(403).render('index', { 
                icons: icons,
                user: null, 
                error: 'This IP address has been banned. Please contact support.',
                banned: true
            });
        }
        // For other requests, return JSON error
        return res.status(403).json({ error: 'This IP address has been banned. Please contact support.' });
    }
    next();
});

app.get('/', (req, res) => {
    const icons = getIcons();
    let user = req.session.user || null;
    
    // If user is logged in, get fresh user data including isAdmin
    if (user) {
        const users = getUsers();
        const freshUser = users.find(u => String(u.id) === String(user.id));
        if (freshUser) {
            user = {
                id: freshUser.id,
                username: freshUser.username,
                email: freshUser.email,
                photo: freshUser.photo,
                isAdmin: freshUser.isAdmin || false
            };
            // Update session
            req.session.user = user;
        }
    }
    
    res.render('index', { icons, user });
});

// Arama endpoint
app.get('/api/search', (req, res) => {
    const query = req.query.q || '';
    const icons = getIcons();
    
    if (!query.trim()) {
        return res.json(icons);
    }
    
    const filtered = icons.filter(icon => 
        icon.name.toLowerCase().includes(query.toLowerCase())
    );
    
    res.json(filtered);
});

// Kullanıcı kayıt
app.post('/api/register', uploadUserPhoto.single('photo'), async (req, res) => {
    try {
        const { username, email, password } = req.body;
        
        if (!username || !email || !password) {
            return res.status(400).json({ error: 'All fields are required' });
        }
        
        // Get client IP and check if banned
        const clientIP = getClientIP(req);
        if (isIPBanned(clientIP)) {
            return res.status(403).json({ error: 'This IP address has been banned. Please contact support.' });
        }
        
        const users = getUsers();
        
        // Kullanıcı adı veya email kontrolü
        if (users.find(u => u.username === username)) {
            return res.status(400).json({ error: 'This username is already taken' });
        }
        
        if (users.find(u => u.email === email)) {
            return res.status(400).json({ error: 'This email is already in use' });
        }
        
        // Şifreyi hashle
        const hashedPassword = await bcrypt.hash(password, 10);
        
        // Fotoğraf URL'i
        let photoUrl = null;
        if (req.file) {
            photoUrl = `/user-photos/${req.file.filename}`;
        }
        
        const newUser = {
            id: Date.now() + Math.random(),
            username,
            email,
            password: hashedPassword,
            photo: photoUrl,
            createdAt: new Date().toISOString(),
            lastIP: clientIP,
            lastLogin: new Date().toISOString()
        };
        
        users.push(newUser);
        saveUsers(users);
        
        // Session'a kullanıcıyı kaydet
        req.session.user = {
            id: newUser.id,
            username: newUser.username,
            email: newUser.email,
            photo: newUser.photo,
            isAdmin: newUser.isAdmin || false
        };
        
        res.json({ success: true, user: req.session.user });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Registration failed' });
    }
});

// Check if IP is banned
function isIPBanned(ip) {
    const banned = getBannedUsers();
    for (const userId in banned) {
        const banRecord = banned[userId];
        if (banRecord.isBanned && (banRecord.bannedIP === ip || banRecord.originalIP === ip)) {
            return true;
        }
    }
    return false;
}

// Check if user is banned middleware
function checkBanned(req, res, next) {
    // Check IP first
    const clientIP = getClientIP(req);
    if (isIPBanned(clientIP)) {
        if (req.session.user) {
            req.session.destroy();
        }
        return res.status(403).json({ error: 'This IP address has been banned. Please contact support.' });
    }
    
    if (req.session.user) {
        const banned = getBannedUsers();
        const userId = String(req.session.user.id);
        
        if (banned[userId] && banned[userId].isBanned) {
            req.session.destroy();
            return res.status(403).json({ error: 'Your account has been banned. Please contact support.' });
        }
    }
    next();
}

// Kullanıcı giriş
app.post('/api/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        
        if (!username || !password) {
            return res.status(400).json({ error: 'Username and password are required' });
        }
        
        const users = getUsers();
        const user = users.find(u => u.username === username);
        
        if (!user) {
            return res.status(401).json({ error: 'Username or password is incorrect' });
        }
        
        // Check if user is banned
        const banned = getBannedUsers();
        const userId = String(user.id);
        if (banned[userId] && banned[userId].isBanned) {
            return res.status(403).json({ error: 'Your account has been banned. Please contact support.' });
        }
        
        const passwordMatch = await bcrypt.compare(password, user.password);
        
        if (!passwordMatch) {
            return res.status(401).json({ error: 'Username or password is incorrect' });
        }
        
        // Get client IP
        const clientIP = getClientIP(req);
        
        // Check if IP is banned
        if (isIPBanned(clientIP)) {
            return res.status(403).json({ error: 'This IP address has been banned. Please contact support.' });
        }
        
        // Check if user has paid
        const hasPaid = hasUserPaid(user);
        
        // If user hasn't paid, check IP address
        if (!hasPaid && user.lastIP && user.lastIP !== clientIP && user.lastIP !== 'unknown') {
            // User is trying to login from different IP without payment - ban them
            banned[userId] = {
                isBanned: true,
                reason: 'Multiple IP login without payment',
                bannedAt: new Date().toISOString(),
                bannedIP: clientIP,
                originalIP: user.lastIP
            };
            saveBannedUsers(banned);
            
            console.log(`User ${user.username} (${userId}) banned for multiple IP login without payment. Original IP: ${user.lastIP}, New IP: ${clientIP}`);
            
            return res.status(403).json({ 
                error: 'Account banned: Multiple IP login detected without payment. Please contact support.' 
            });
        }
        
        // Update user's last IP
        user.lastIP = clientIP;
        user.lastLogin = new Date().toISOString();
        saveUsers(users);
        
        // Session'a kullanıcıyı kaydet
        req.session.user = {
            id: user.id,
            username: user.username,
            email: user.email,
            photo: user.photo,
            isAdmin: user.isAdmin || false
        };
        
        res.json({ success: true, user: req.session.user });
    } catch (error) {
        console.error('Giriş hatası:', error);
        res.status(500).json({ error: 'Giriş başarısız' });
    }
});

// Kullanıcı çıkış
app.post('/api/logout', (req, res) => {
    req.session.destroy();
    res.json({ success: true });
});

// Mevcut kullanıcı bilgisi
app.get('/api/user', (req, res) => {
    if (req.session.user) {
        // Get fresh user data from users.json to include isAdmin
        const users = getUsers();
        const user = users.find(u => String(u.id) === String(req.session.user.id));
        
        if (user) {
            // Update session with fresh user data including isAdmin
            req.session.user = {
                id: user.id,
                username: user.username,
                email: user.email,
                photo: user.photo,
                isAdmin: user.isAdmin || false
            };
        }
        
        res.json({ user: req.session.user });
    } else {
        res.json({ user: null });
    }
});

// Dosya yükleme (sadece giriş yapmış kullanıcılar)
app.post('/api/upload', upload.array('icons', 200), (req, res) => {
    try {
        if (!req.session.user) {
            return res.status(401).json({ error: 'Giriş yapmanız gerekiyor' });
        }
        
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({ error: 'Dosya seçilmedi' });
        }
        
        const category = req.body.category || 'icon';
        
        // Animated icon için sadece GIF ve MP4 dosyalarına izin ver
        if (category === 'animated') {
            const invalidFiles = req.files.filter(file => file.mimetype !== 'image/gif' && file.mimetype !== 'video/mp4');
            if (invalidFiles.length > 0) {
                return res.status(400).json({ error: 'Animated icon category only accepts GIF or MP4 files' });
            }
        } else {
            // Icon ve Sticker için sadece PNG ve SVG dosyalarına izin ver
            const invalidFiles = req.files.filter(file => file.mimetype !== 'image/png' && file.mimetype !== 'image/svg+xml');
            if (invalidFiles.length > 0) {
                return res.status(400).json({ error: 'Icon and Sticker categories only accept PNG or SVG files' });
            }
        }
        
        const icons = getIcons();
        
        // Create a Set for faster lookup of existing icons (name + category)
        const existingIconsSet = new Set();
        icons.forEach(icon => {
            if (icon.category === category) {
                existingIconsSet.add(icon.name.toLowerCase());
            }
        });
        
        const uploadedIcons = [];
        const skippedFiles = [];
        
        // Process all files and filter out duplicates
        req.files.forEach(file => {
            const iconName = file.originalname.replace(/\.(png|svg|gif|mp4)$/i, '').toLowerCase();
            const key = iconName;
            
            // Check if icon with same name already exists in this category
            if (existingIconsSet.has(key)) {
                // Skip this file and delete it
                const filePath = path.join(uploadsDir, file.filename);
                if (fs.existsSync(filePath)) {
                    fs.unlinkSync(filePath);
                }
                skippedFiles.push(file.originalname);
            } else {
                // Add to existing set to prevent duplicates within the same batch
                existingIconsSet.add(key);
                
                const icon = {
                    id: Date.now() + Math.random(),
                    name: file.originalname.replace(/\.(png|svg|gif|mp4)$/i, ''),
                    filename: file.filename,
                    url: `/uploads/${file.filename}`,
                    category: category,
                    fileType: file.mimetype,
                    userId: req.session.user.id,
                    uploadDate: new Date().toISOString()
                };
                icons.push(icon);
                uploadedIcons.push(icon);
            }
        });
        
        saveIcons(icons);
        
        let message = '';
        if (uploadedIcons.length > 0) {
            message = `${uploadedIcons.length} icon${uploadedIcons.length !== 1 ? 's' : ''} uploaded`;
        }
        if (skippedFiles.length > 0) {
            if (message) message += '. ';
            message += `${skippedFiles.length} file${skippedFiles.length !== 1 ? 's' : ''} skipped (duplicate name)`;
        }
        
        if (uploadedIcons.length === 0) {
            return res.status(400).json({ error: 'All files were skipped (duplicate names)' });
        }
        
        res.json({ success: true, message, uploaded: uploadedIcons.length, skipped: skippedFiles.length });
    } catch (error) {
        console.error('Yükleme hatası:', error);
        res.status(500).json({ error: 'Yükleme başarısız' });
    }
});

// İkon silme (sadece sahibi silebilir)
app.delete('/api/icon/:id', (req, res) => {
    try {
        if (!req.session.user) {
            return res.status(401).json({ error: 'Giriş yapmanız gerekiyor' });
        }
        
        const iconId = req.params.id;
        const icons = getIcons();
        const icon = icons.find(i => String(i.id) === String(iconId));
        
        if (!icon) {
            return res.status(404).json({ error: 'İkon bulunamadı' });
        }
        
        // Sadece ikon sahibi silebilir
        if (String(icon.userId) !== String(req.session.user.id)) {
            return res.status(403).json({ error: 'Bu ikonu silme yetkiniz yok' });
        }
        
        // Dosyayı sil
        const filePath = path.join(uploadsDir, icon.filename);
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }
        
        // İkonu listeden çıkar
        const updatedIcons = icons.filter(i => String(i.id) !== String(iconId));
        saveIcons(updatedIcons);
        
        res.json({ success: true, message: 'İkon silindi' });
    } catch (error) {
        console.error('Silme hatası:', error);
        res.status(500).json({ error: 'Silme başarısız' });
    }
});

// Tüm ikonları getir (API)
app.get('/api/icons', (req, res) => {
    const icons = getIcons();
    res.json(icons);
});

// Kullanıcının favorilerini getir
app.get('/api/favorites', (req, res) => {
    if (!req.session.user) {
        return res.json({ favorites: [] });
    }
    
    const favorites = getFavorites();
    const userFavorites = favorites[req.session.user.id] || [];
    res.json({ favorites: userFavorites });
});

// Favori ekle/çıkar
app.post('/api/favorites/toggle', (req, res) => {
    try {
        if (!req.session.user) {
            return res.status(401).json({ error: 'You must be logged in' });
        }
        
        const { iconId } = req.body;
        
        if (!iconId) {
            return res.status(400).json({ error: 'Icon ID is required' });
        }
        
        const favorites = getFavorites();
        const userId = req.session.user.id;
        
        if (!favorites[userId]) {
            favorites[userId] = [];
        }
        
        const userFavorites = favorites[userId];
        const index = userFavorites.indexOf(String(iconId));
        
        if (index > -1) {
            // Remove from favorites
            userFavorites.splice(index, 1);
            saveFavorites(favorites);
            res.json({ success: true, isFavorite: false, message: 'Removed from favorites' });
        } else {
            // Add to favorites
            userFavorites.push(String(iconId));
            saveFavorites(favorites);
            res.json({ success: true, isFavorite: true, message: 'Added to favorites' });
        }
    } catch (error) {
        console.error('Favorite toggle error:', error);
        res.status(500).json({ error: 'Failed to toggle favorite' });
    }
});

// Downloads endpoint - kullanıcının indirdiği ikonları getir
app.get('/api/downloads', (req, res) => {
    try {
        if (!req.session.user) {
            return res.json({ downloads: [], count: 0, limit: 100 });
        }
        
        const downloads = getDownloads();
        const userId = String(req.session.user.id);
        const userDownloads = downloads[userId] || [];
        
        res.json({ 
            downloads: userDownloads, 
            count: userDownloads.length, 
            limit: 100 
        });
    } catch (error) {
        console.error('Downloads fetch error:', error);
        res.status(500).json({ error: 'Failed to fetch downloads' });
    }
});

// Download ikonu - limit kontrolü ile
app.post('/api/downloads/add', (req, res) => {
    try {
        if (!req.session.user) {
            return res.status(401).json({ error: 'Unauthorized' });
        }
        
        // Check if IP is banned
        const clientIP = getClientIP(req);
        if (isIPBanned(clientIP)) {
            return res.status(403).json({ error: 'This IP address has been banned. Please contact support.' });
        }
        
        const { iconId } = req.body;
        if (!iconId) {
            return res.status(400).json({ error: 'Icon ID required' });
        }
        
        const downloads = getDownloads();
        const userId = String(req.session.user.id);
        const userDownloads = downloads[userId] || [];
        
        // Limit kontrolü (100 ikon)
        if (userDownloads.length >= 100) {
            return res.status(403).json({ 
                error: 'Download limit reached', 
                count: userDownloads.length, 
                limit: 100 
            });
        }
        
        // Zaten indirilmiş mi kontrol et
        if (userDownloads.includes(String(iconId))) {
            return res.json({ 
                success: true, 
                alreadyDownloaded: true, 
                count: userDownloads.length, 
                limit: 100 
            });
        }
        
        // İndirilenlere ekle
        userDownloads.push(String(iconId));
        downloads[userId] = userDownloads;
        saveDownloads(downloads);
        
        res.json({ 
            success: true, 
            count: userDownloads.length, 
            limit: 100 
        });
    } catch (error) {
        console.error('Download add error:', error);
        res.status(500).json({ error: 'Failed to add download' });
    }
});

// İkonun favori durumunu kontrol et
app.get('/api/favorites/check/:iconId', (req, res) => {
    try {
        if (!req.session.user) {
            return res.json({ isFavorite: false });
        }
        
        const { iconId } = req.params;
        const favorites = getFavorites();
        const userFavorites = favorites[req.session.user.id] || [];
        const isFavorite = userFavorites.includes(String(iconId));
        
        res.json({ isFavorite });
    } catch (error) {
        console.error('Favorite check error:', error);
        res.status(500).json({ error: 'Failed to check favorite status' });
    }
});

// Admin middleware - check if user is admin
function isAdmin(req, res, next) {
    if (!req.session.user) {
        return res.status(401).json({ error: 'Unauthorized' });
    }
    
    const users = getUsers();
    const user = users.find(u => String(u.id) === String(req.session.user.id));
    
    if (!user || !user.isAdmin) {
        return res.status(403).json({ error: 'Forbidden. Admin access required.' });
    }
    
    next();
}

// Admin endpoints
app.get('/api/admin/users', isAdmin, (req, res) => {
    try {
        const users = getUsers();
        // Remove passwords from response
        const usersWithoutPasswords = users.map(({ password, ...user }) => user);
        res.json({ users: usersWithoutPasswords });
    } catch (error) {
        console.error('Admin users fetch error:', error);
        res.status(500).json({ error: 'Failed to fetch users' });
    }
});

// Get user by ID (for admin)
app.get('/api/admin/users/:userId', isAdmin, (req, res) => {
    try {
        const { userId } = req.params;
        const users = getUsers();
        const user = users.find(u => String(u.id) === String(userId));
        
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        
        // Remove password from response
        const { password, ...userWithoutPassword } = user;
        res.json({ user: userWithoutPassword });
    } catch (error) {
        console.error('Admin user fetch error:', error);
        res.status(500).json({ error: 'Failed to fetch user' });
    }
});

app.get('/api/admin/downloads', isAdmin, (req, res) => {
    try {
        const downloads = getDownloads();
        res.json({ downloads });
    } catch (error) {
        console.error('Admin downloads fetch error:', error);
        res.status(500).json({ error: 'Failed to fetch downloads' });
    }
});

// Get banned users (for admin)
app.get('/api/admin/banned', isAdmin, (req, res) => {
    try {
        const banned = getBannedUsers();
        res.json({ banned });
    } catch (error) {
        console.error('Admin banned users fetch error:', error);
        res.status(500).json({ error: 'Failed to fetch banned users' });
    }
});

// Ban user
app.post('/api/admin/users/:userId/ban', isAdmin, (req, res) => {
    try {
        const { userId } = req.params;
        const users = getUsers();
        const user = users.find(u => String(u.id) === String(userId));
        
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        
        // Prevent banning yourself
        if (String(userId) === String(req.session.user.id)) {
            return res.status(400).json({ error: 'Cannot ban your own account' });
        }
        
        // Prevent banning admins
        if (user.isAdmin) {
            return res.status(400).json({ error: 'Cannot ban admin users' });
        }
        
        const banned = getBannedUsers();
        const userIP = user.lastIP || getClientIP(req); // Use user's IP, not admin's IP
        
        banned[userId] = {
            isBanned: true,
            reason: 'Banned by admin',
            bannedAt: new Date().toISOString(),
            bannedBy: req.session.user.id,
            bannedIP: userIP, // User's IP that should be blocked
            originalIP: user.lastIP || 'unknown'
        };
        saveBannedUsers(banned);
        
        // Destroy user's session if they are currently logged in
        // (This would require session store management, but we'll log it)
        console.log(`User ${user.username} (${userId}) banned by admin ${req.session.user.username}`);
        
        res.json({ success: true, message: 'User banned successfully' });
    } catch (error) {
        console.error('Admin ban user error:', error);
        res.status(500).json({ error: 'Failed to ban user' });
    }
});

// Unban user
app.post('/api/admin/users/:userId/unban', isAdmin, (req, res) => {
    try {
        const { userId } = req.params;
        const banned = getBannedUsers();
        
        if (!banned[userId]) {
            return res.status(404).json({ error: 'User is not banned' });
        }
        
        delete banned[userId];
        saveBannedUsers(banned);
        
        console.log(`User ${userId} unbanned by admin ${req.session.user.username}`);
        
        res.json({ success: true, message: 'User unbanned successfully' });
    } catch (error) {
        console.error('Admin unban user error:', error);
        res.status(500).json({ error: 'Failed to unban user' });
    }
});

app.delete('/api/admin/users/:userId', isAdmin, (req, res) => {
    try {
        const { userId } = req.params;
        const users = getUsers();
        
        // Prevent deleting yourself
        if (String(userId) === String(req.session.user.id)) {
            return res.status(400).json({ error: 'Cannot delete your own account' });
        }
        
        const userIndex = users.findIndex(u => String(u.id) === String(userId));
        
        if (userIndex === -1) {
            return res.status(404).json({ error: 'User not found' });
        }
        
        // Remove user
        users.splice(userIndex, 1);
        saveUsers(users);
        
        // Remove user's favorites
        const favorites = getFavorites();
        delete favorites[userId];
        saveFavorites(favorites);
        
        // Remove user's downloads
        const downloads = getDownloads();
        delete downloads[userId];
        saveDownloads(downloads);
        
        res.json({ success: true, message: 'User deleted successfully' });
    } catch (error) {
        console.error('Admin delete user error:', error);
        res.status(500).json({ error: 'Failed to delete user' });
    }
});

app.listen(PORT, () => {
    console.log(`🚀 Server çalışıyor: http://localhost:${PORT}`);
});

