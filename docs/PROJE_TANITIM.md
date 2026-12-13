# Seyahat Listesi API – Proje Tanıtım Dokümanı

Node.js ile Backend Programlama – Bitirme Projesi
Hazırlayan: Nilüfer Göriş

---

## 1. Projenin Amacı

Seyahat Listesi API; kişilerin gittikleri ve gitmek istedikleri yerleri tek bir sistem üzerinden kaydedip takip edebilmesi için geliştirilmiş bir **REST API**'dir. Projenin amacı, eğitim boyunca öğrenilen Node.js temelleri, Express.js ile sunucu geliştirme, routing, middleware, CRUD işlemleri ve JSON ile veri yönetimini gerçek hayatta kullanılabilecek bir uygulamada göstermektir.

## 2. Senaryo

Seyahat etmeyi seven bir kullanıcı; gittiği şehirleri, bu şehirlere verdiği puanları ve notlarını kaybetmek istemez. Aynı zamanda ileride gitmek istediği yerlerin bir listesini tutmak ister. Bu kullanıcının şu sorulara hızlıca cevap bulabilmesi gerekir:

- Hangi yerlere gittim, hangilerine henüz gitmedim?
- Avrupa'da gitmediğim yerler hangileri?
- En çok beğendiğim (yüksek puanlı) yerler hangileri?
- Genel olarak kaç yere gittim, ortalama puanım ne?

Sistem; seyahat kaydı eklemeyi, listelemeyi, tek bir kaydı görüntülemeyi, güncellemeyi ve silmeyi; bu kayıtları filtrelemeyi, aramayı, sayfalamayı ve özet istatistik çıkarmayı sağlar. Ayrıca sistemi kullanan kişiler için ikinci bir kaynak olarak **kullanıcılar** tutulur. Sistem tamamen REST API mantığında çalışır; istemci olarak Postman veya bir web sayfası kullanılabilir.

## 3. Sistem Özeti

| Özellik | Açıklama |
|---|---|
| Seyahat CRUD | Ekleme, listeleme, detay, güncelleme, silme (`/api/seyahatler`) |
| Kullanıcı CRUD | İkinci kaynak (`/api/kullanicilar`) |
| Routing | Her kaynak için ayrı `express.Router` dosyası (`routes/`) |
| Logger middleware | Her isteğin method, endpoint ve zaman damgası konsola ve `logs/uygulama.log` dosyasına yazılır |
| Validation middleware | POST ve PUT isteklerinde alanlar doğrulanır, hatalıysa 400 döner |
| Yetki kontrolü | Veriyi değiştiren istekler `x-api-anahtari` başlığı ister (401/403) |
| Filtreleme ve arama | `gidildi`, `bolge`, `ulke`, `minPuan`, `ara` |
| Sayfalama | `sayfa`, `limit` (en fazla 50) |
| Raporlama | `/api/seyahatler/istatistik`: toplam, gidilen, gidilecek, ortalama puan, bölgelere göre dağılım |
| Kalıcı veri | JSON dosyaları; güvenli yazma (`.bak` yedeği → `.tmp` → `renameSync`) |

**Kullanılan teknolojiler:** Node.js, Express.js 5, `fs/promises`, `path`, `events`, `crypto`, `os`, Postman (test).

## 4. Veri Modeli

**Seyahat** (`data/seyahatler.json`)

| Alan | Tip | Açıklama |
|---|---|---|
| `id` | number | Sistem tarafından otomatik verilir |
| `ulke` | string | Zorunlu |
| `sehir` | string | Zorunlu |
| `bolge` | string | `avrupa`, `asya`, `afrika`, `kuzey-amerika`, `guney-amerika`, `okyanusya` |
| `tarih` | string \| null | `YYYY-AA-GG`; plan aşamasında boş olabilir |
| `puan` | number \| null | 1–5; gidilmemiş yere puan verilemez |
| `gidildi` | boolean | `true` / `false` |
| `notlar` | string | İsteğe bağlı |

**Kullanıcı** (`data/kullanicilar.json`): `id`, `ad`, `email` (benzersiz; aynı e-posta ikinci kez kaydedilemez).

## 5. API Tasarımı (Endpoint Listesi)

| Metot | Endpoint | Açıklama | Başarı kodu |
|---|---|---|---|
| POST | `/api/seyahatler` | Seyahat ekleme | 201 |
| GET | `/api/seyahatler` | Seyahat listeleme (filtre + sayfalama) | 200 |
| GET | `/api/seyahatler/:id` | Seyahat detayı | 200 |
| PUT | `/api/seyahatler/:id` | Seyahat güncelleme | 200 |
| DELETE | `/api/seyahatler/:id` | Seyahat silme | 200 |
| GET | `/api/seyahatler/istatistik{/:bolge}` | Özet rapor | 200 |
| GET | `/api/seyahatler/disa-aktar` | Verinin JSON dosyası olarak indirilmesi | 200 |
| GET, POST, PUT, DELETE | `/api/kullanicilar` | Kullanıcı CRUD | 200 / 201 |
| GET | `/api/saglik` | Sunucu durumu | 200 |

**Hata durumları:** `400` geçersiz veri, id veya filtre · `401` API anahtarı yok · `403` API anahtarı yanlış · `404` kayıt ya da adres bulunamadı · `409` e-posta zaten kayıtlı · `500` sunucu hatası (ayrıntısı log dosyasına yazılır).

## 6. Mimari

İstek, sırayla şu katmanlardan geçer:

```
İstek → Logger → express.json() → express.static → Router (/api/seyahatler veya /api/kullanicilar)
      → [yetki kontrolü] → [id kontrolü] → [doğrulama] → Route fonksiyonu → JSON dosyası → Cevap
      (hiçbir route eşleşmezse → 404, hata olursa → merkezi hata yakalayıcı)
```

Veri dosyası güvenli şekilde yazılır: önce mevcut dosyanın `.bak` yedeği alınır, yeni veri geçici bir `.tmp` dosyasına yazılır ve `renameSync` ile tek adımda asıl dosyanın yerine konur. Böylece yazma işlemi yarıda kesilse bile veri bozulmaz.

Kurulum adımları için **README.md**, Postman test kanıtları için **docs/ekran-goruntuleri/** klasörüne bakınız.
