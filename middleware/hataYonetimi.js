const { logYaz } = require('../utils/logYaz');

// API'yi kullanan program (Postman, fetch) JSON bekler; tarayıcıda gezen kişi ise düz metin görür.
// Bu yüzden iki ayrı 404 cevabı var.
function apiBulunamadi(req, res) {
  res.status(404).json({ hata: `${req.method} ${req.originalUrl} bulunamadı` });
}

function sayfaBulunamadi(req, res) {
  res.status(404).send('Aradığınız sayfa bulunamadı');
}

// Express bir middleware'i hata yakalayıcı olarak ancak 4 parametresi varsa tanır;
// next kullanılmasa da bu yüzden imzada duruyor.
// Express 5 async route'lardaki hataları da otomatik olarak buraya yollar.
// eslint-disable-next-line no-unused-vars
function hataYakalayici(err, req, res, next) {
  // express.json() bozuk JSON gövdesinde kendi hatasını fırlatır; bu istemcinin hatası, 400.
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ hata: 'İstek gövdesi geçerli bir JSON değil' });
  }

  const status = err.status || 500;

  if (status >= 500 && !err.loglandi) {
    logYaz(`HATA [${req.istekId}] ${req.method} ${req.originalUrl} - ${err.stack || err.message}`);
  }

  // 500'lerde iç detayı göstermiyoruz: dosya yolları vb. dışarı sızmasın.
  const govde = { hata: status >= 500 ? 'Sunucuda beklenmeyen bir hata oluştu' : err.message };
  if (err.hatalar) govde.hatalar = err.hatalar;

  return res.status(status).json(govde);
}

module.exports = { apiBulunamadi, sayfaBulunamadi, hataYakalayici };
