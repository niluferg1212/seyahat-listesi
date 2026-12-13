const { httpHatasi } = require('../utils/httpHatasi');

// Anahtar koda yazılmıyor, .env'den geliyor: kod GitHub'a gitse bile anahtar gitmesin.
// Varsayılan değer sadece yerel geliştirme kolaylığı için; gerçek ortamda .env'de değiştirilmeli.
const API_ANAHTARI = process.env.API_ANAHTARI || 'gelistirme-anahtari';

// Bu middleware app.use() ile değil, route'lara tek tek ekleniyor:
// listeyi okumak herkese açık kalsın, sadece veriyi değiştiren istekler korunsun.
function authKontrol(req, res, next) {
  // HTTP başlık adları Node'da her zaman küçük harfe çevrilmiş gelir.
  const gelenAnahtar = req.headers['x-api-anahtari'];

  if (!gelenAnahtar) {
    return next(httpHatasi(401, 'Bu işlem için x-api-anahtari başlığı gerekli'));
  }
  if (gelenAnahtar !== API_ANAHTARI) {
    return next(httpHatasi(403, 'API anahtarı geçersiz'));
  }

  next();
}

module.exports = { authKontrol };
