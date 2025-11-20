# İkon Paylaşım Platformu

Müasir, Node.js və EJS əsaslı ikon paylaşım platformu.

🔗 **Demo:** https://icons-navy-beta.vercel.app/

## Xüsusiyyətlər

- 🎨 Müasir və responsive interfeys
- 🔍 Real vaxtda axtarış
- 📤 PNG formatında ikon yükləmə (sürüşdürüb-buraxma dəstəyi)
- 💾 LocalStorage vasitəsilə məlumat saxlanması
- 🗑️ İkon silmə funksiyası
- ⬇️ İkon endirmə
- 📱 Mobil uyğun dizayn

## Quraşdırma

1. Asılılıqları quraşdırın: ```npm install```
2. Serveri işə salın: ```npm start```
3. Developer mod: ```npm run dev```
4. Brauzerdə açın: ```http://localhost:3000```

**İstifadə Olunan Texnologiyalar**<br>
Node.js — Backend mühiti<br>
Express.js — Web framework<br>
EJS — Template engine<br>
Multer — Fayl yükləmə middleware-fs-extra — Fayl sistemi əməliyyatları<br>

**Proyekt Strukturu**
```bash
icons/
├── server.js          # Express server
├── package.json       # Asılılıqlar
├── views/             # EJS şablonları
│   └── index.ejs
├── public/            # Statik fayllar
│   ├── css/
│   │   └── style.css
│   └── js/
│       └── main.js
├── uploads/           # Yüklənmiş ikonlar
└── data/              # JSON məlumat faylı
    └── icons.json
```

**API Endpoints**<br>
GET / — Ana səhifə<br>
GET /api/icons — Bütün ikonları gətir<br>
GET /api/search?q=query — İkon axtar<br>
POST /api/upload — İkon yüklə<br>
DELETE /api/icon/:id — İkon sil<br>

**Rənglər**<br>
Arxa fon: ```#f5f6fa```<br>
Kartlar: ```#ffffff```<br>
Düymələr: ```#f5f6fa```<br>
Düymə hover: ```#edce3c```<br>
Kart hover: ```#eceef2```<br>
