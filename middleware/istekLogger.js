const crypto = require('crypto');
const { logYaz } = require('../utils/logYaz');

// Logger: her isteğin method, endpoint ve zaman damgası hem konsola
// hem logs/uygulama.log dosyasına yazılır.
function istekLogger(req, res, next) {
  // Zaman damgasını isteğin GELDİĞİ an alıyoruz, cevabın bittiği an değil.
  const zamanDamgasi = new Date().toISOString();
  const baslangic = Date.now();

  // Her isteğe benzersiz bir kimlik veriyoruz: log dosyasında aynı anda gelen
  // istekler karıştığında hangi satırın hangi isteğe ait olduğunu bulabilmek için.
  req.istekId = crypto.randomUUID();
  // Kimliği istemciye de gönderiyoruz ki sorun bildirirken bu numarayı verebilsin.
  res.setHeader('X-Istek-Id', req.istekId);

  // Status kodu ve süre cevap gönderilince belli olur; o yüzden "finish" olayında yazıyoruz.
  res.on('finish', () => {
    const sure = Date.now() - baslangic;
    const satir = `${req.method} ${req.originalUrl} → ${res.statusCode} (${sure} ms) [${req.istekId}]`;
    console.log(`[${zamanDamgasi}] ${satir}`);
    logYaz(satir, zamanDamgasi);
  });

  next();
}

module.exports = { istekLogger };
