# Seyahat Listesi API

Gidilen ve gidilecek yerleri tutan, Node.js + Express 5 ile geliştirilmiş, JSON dosya tabanlı REST API.

Projenin amacı, senaryosu, veri modeli ve API tasarımı: [docs/PROJE_TANITIM.md](docs/PROJE_TANITIM.md)

## Kurulum Notu

### Gereksinimler
- [Node.js](https://nodejs.org) (LTS sürümü)
- [Postman](https://www.postman.com/downloads/) (test için)

### 1. Projeyi indir
```bash
git clone https://github.com/niluferg1212/seyahat-listesi.git
cd seyahat-listesi
```
Ya da GitHub'da **Code → Download ZIP** ile indirip klasörü aç.

### 2. Bağımlılıkları kur
```bash
npm install
```
Bu komut `package.json`'daki Express'i `node_modules/` klasörüne kurar.

### 3. (İsteğe bağlı) Ortam değişkenleri
```bash
cp .env.example .env
```
`.env` dosyasında `PORT` ve `API_ANAHTARI` değiştirilebilir. Dosya yoksa port `3000`, anahtar `gelistirme-anahtari` olur.

### 4. Sunucuyu başlat
```bash
npm start        # normal çalıştırma
npm run dev      # geliştirme: dosya kaydedildikçe sunucu yeniden başlar (node --watch)
```
Terminalde `Sunucu http://localhost:3000 adresinde çalışıyor` yazısı görünür. Tarayıcıda `http://localhost:3000` adresi seyahat listesini gösteren basit sayfayı açar.

### 5. Postman ile test et
Postman'de **Import** ile `seyahat-listesi.postman_collection.json` dosyasını içe aktar. **"1 - CRUD"** klasöründeki 5 isteği yukarıdan aşağıya sırayla gönder: eklenen kaydın id'si sonraki isteklere otomatik geçer ve her istek dönen status kodunu otomatik kontrol eder.

> **Önemli:** Veriyi değiştiren istekler (POST, PUT, DELETE) `x-api-anahtari: gelistirme-anahtari` başlığı ister. Koleksiyonda bu başlık hazır eklidir; elle istek yazarken **Headers** sekmesine eklemeyi unutmayın, yoksa 401 döner.

## Klasör yapısı

```
server.js              → .env'yi yükler, sunucuyu başlatır (listen)
app.js                 → Express uygulaması, middleware sırası, genel route'lar
routes/                → seyahatler.js, kullanicilar.js (express.Router)
middleware/            → istekLogger, authKontrol, dogrulama, idDogrula, hataYonetimi
utils/                 → jsonDeposu (güvenli yazma), logYaz, olaylar (events), sayfalama, yardımcılar
data/                  → kalıcı JSON dosyaları
public/                → express.static ile sunulan index.html
docs/                  → proje tanıtım dokümanı ve Postman ekran görüntüleri
logs/                  → uygulama.log (otomatik oluşur, git'e girmez)
```

## Yetki

Veriyi **değiştiren** istekler (POST, PUT, DELETE) ve dışa aktarma için başlık gerekir:

```
x-api-anahtari: gelistirme-anahtari     (.env'deki API_ANAHTARI)
```

Başlık yoksa **401**, yanlışsa **403**. Okuma (GET) istekleri herkese açık.

## Endpoint'ler

### Genel

| Metot | Yol           | Açıklama                                  |
|-------|---------------|-------------------------------------------|
| GET   | `/api/saglik` | Sunucu durumu (os modülü)                 |
| GET   | `/api`        | `/api/seyahatler`'e yönlendirir (redirect)|

### Seyahatler – `/api/seyahatler`

| Metot  | Yol                    | Açıklama                         | Yetki | Başarı |
|--------|------------------------|----------------------------------|-------|--------|
| GET    | `/`                    | Liste (filtre + sayfalama)       |       | 200    |
| GET    | `/istatistik{/:bolge}` | Özet; bölge isteğe bağlı         |       | 200    |
| GET    | `/disa-aktar`          | JSON dosyasını indir (sendFile)  | ✔     | 200    |
| GET    | `/:id`                 | Tek seyahat                      |       | 200    |
| POST   | `/`                    | Yeni seyahat                     | ✔     | 201    |
| PUT    | `/:id`                 | Tamamen güncelle (tüm alanlar)   | ✔     | 200    |
| DELETE | `/:id`                 | Sil                              | ✔     | 200    |

Query parametreleri: `gidildi=true|false`, `bolge=avrupa`, `ulke=italya`, `minPuan=4`, `ara=roma`, `sayfa=1`, `limit=10` (en fazla 50).

Bölgeler: `avrupa, asya, afrika, kuzey-amerika, guney-amerika, okyanusya`

### Kullanıcılar – `/api/kullanicilar`

GET `/` (`?ara=`, sayfalama), GET `/:id`, POST `/`, PUT `/:id`, DELETE `/:id`. Aynı e-posta ikinci kez kaydedilirse **409**.

### Hata kodları

`400` doğrulama / geçersiz id / bozuk JSON · `401` anahtar yok · `403` anahtar yanlış · `404` kayıt veya yol yok · `409` e-posta çakışması · `500` dosya okunamadı/yazılamadı (logs/uygulama.log'a yazılır)

## curl örnekleri

```bash
# Avrupa'da henüz gidilmemiş yerler
curl "http://localhost:3000/api/seyahatler?gidildi=false&bolge=avrupa"

# Yeni seyahat
curl -X POST http://localhost:3000/api/seyahatler \
  -H "Content-Type: application/json" -H "x-api-anahtari: gelistirme-anahtari" \
  -d '{"ulke":"Fransa","sehir":"Paris","bolge":"avrupa","gidildi":false,"notlar":"Louvre"}'

# Güncelle (PUT tüm alanları ister)
curl -X PUT http://localhost:3000/api/seyahatler/6 \
  -H "Content-Type: application/json" -H "x-api-anahtari: gelistirme-anahtari" \
  -d '{"ulke":"Fransa","sehir":"Paris","bolge":"avrupa","gidildi":true,"puan":5,"tarih":"2026-05-01"}'

# Sil
curl -X DELETE http://localhost:3000/api/seyahatler/6 -H "x-api-anahtari: gelistirme-anahtari"
```

## Logger

Her istek konsola ve `logs/uygulama.log` dosyasına method, endpoint ve zaman damgasıyla yazılır:
```
[2026-12-13T09:41:12.512Z] POST /api/seyahatler → 201 (4 ms) [istek-id]
```

## Güvenli yazma sırası (utils/jsonDeposu.js)

1. `JSON.stringify(kayitlar, null, 2)` ile metne çevir
2. Mevcut dosyanın `.bak` yedeğini al
3. Metni `.tmp` dosyasına yaz
4. `renameSync` ile `.tmp`'yi asıl dosyanın yerine koy
5. Hata olursa `logYaz` ile kaydet, uygulamayı çökertme (istemci 500 alır)

## Postman Test Ekran Görüntüleri

### 1. Seyahat ekleme – `POST /api/seyahatler` → 201
![Seyahat ekleme](docs/ekran-goruntuleri/01-seyahat-ekleme.png)

### 2. Seyahat listeleme – `GET /api/seyahatler` → 200
![Seyahat listeleme](docs/ekran-goruntuleri/02-seyahat-listeleme.png)

### 3. Seyahat detayı – `GET /api/seyahatler/:id` → 200
![Seyahat detayı](docs/ekran-goruntuleri/03-seyahat-detay.png)

### 4. Seyahat güncelleme – `PUT /api/seyahatler/:id` → 200
![Seyahat güncelleme](docs/ekran-goruntuleri/04-seyahat-guncelleme.png)

### 5. Seyahat silme – `DELETE /api/seyahatler/:id` → 200
![Seyahat silme](docs/ekran-goruntuleri/05-seyahat-silme.png)

---
Hazırlayan: Nilüfer Göriş · Node.js ile Backend Programlama Bitirme Projesi
