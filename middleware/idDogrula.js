const { httpHatasi } = require('../utils/httpHatasi');

// URL'den gelen her şey metindir; "5" ile 5 eşit sayılmaz (===), bu yüzden sayıya çeviriyoruz.
// Kontrolü route'lara ayrı ayrı yazmamak için middleware yaptık.
function idDogrula(req, res, next) {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id < 1) {
    // return: hata iletildikten sonra aşağıdaki next() de çalışıp isteği ikinci kez ilerletmesin.
    return next(httpHatasi(400, 'id pozitif bir tam sayı olmalı'));
  }

  req.kayitId = id;
  next();
}

module.exports = { idDogrula };
