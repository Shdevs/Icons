# İkon Paylaşım Platformu

Modern, Node.js ve EJS tabanlı ikon paylaşım platformu.

## Özellikler

- 🎨 Modern ve responsive arayüz
- 🔍 Gerçek zamanlı arama
- 📤 PNG dosya yükleme (sürükle-bırak destekli)
- 💾 LocalStorage ile veri saklama
- 🗑️ İkon silme
- ⬇️ İkon indirme
- 📱 Mobil uyumlu tasarım

## Kurulum

1. Bağımlılıkları yükleyin:
```bash
npm install
```

2. Sunucuyu başlatın:
```bash
npm start
```

Geliştirme modu için (otomatik yeniden başlatma):
```bash
npm run dev
```

3. Tarayıcınızda açın:
```
http://localhost:3000
```

## Kullanılan Teknolojiler

- **Node.js** - Backend runtime
- **Express.js** - Web framework
- **EJS** - Template engine
- **Multer** - Dosya yükleme middleware
- **fs-extra** - Dosya sistemi işlemleri

## Proje Yapısı

```
icons/
├── server.js          # Express server
├── package.json        # Bağımlılıklar
├── views/             # EJS templates
│   └── index.ejs
├── public/            # Static dosyalar
│   ├── css/
│   │   └── style.css
│   └── js/
│       └── main.js
├── uploads/           # Yüklenen ikonlar
└── data/              # JSON veri dosyası
    └── icons.json
```

## API Endpoints

- `GET /` - Ana sayfa
- `GET /api/icons` - Tüm ikonları getir
- `GET /api/search?q=query` - İkon ara
- `POST /api/upload` - İkon yükle
- `DELETE /api/icon/:id` - İkon sil

## Renkler

- Arka plan: `#f5f6fa`
- Kartlar: `#ffffff`
- Düğmeler: `#f5f6fa`
- Düğme hover: `#edce3c`
- Kart hover: `#eceef2`


