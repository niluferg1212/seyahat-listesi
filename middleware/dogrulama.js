const { httpHatasi } = require('../utils/httpHatasi');

const BOLGELER = ['avrupa', 'asya', 'afrika', 'kuzey-amerika', 'guney-amerika', 'okyanusya'];

function bosOlmayanMetinMi(deger) {
  return typeof deger === 'string' && deger.trim() !== '';
}

// new Date("2026-02-31") hata vermeden 3 Mart'a kayar; bu yüzden tarihi
// tekrar metne çevirip girilen değerle birebir aynı mı diye bakıyoruz.
function gecerliTarihMi(deger) {
  if (typeof deger !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(deger)) return false;
  const tarih = new Date(deger);
  return !Number.isNaN(tarih.getTime()) && tarih.toISOString().slice(0, 10) === deger;
}

function seyahatHatalariniBul({ ulke, sehir, bolge, tarih, puan, gidildi, notlar }) {
  const hatalar = [];

  if (!bosOlmayanMetinMi(ulke)) hatalar.push('ulke zorunlu ve boş olmayan bir metin olmalı');
  if (!bosOlmayanMetinMi(sehir)) hatalar.push('sehir zorunlu ve boş olmayan bir metin olmalı');
  if (!BOLGELER.includes(bolge)) hatalar.push(`bolge şunlardan biri olmalı: ${BOLGELER.join(', ')}`);
  if (typeof gidildi !== 'boolean') hatalar.push('gidildi true veya false olmalı (tırnaksız)');

  // Plan aşamasındaki bir seyahatin tarihi belli olmayabilir, o yüzden tarih isteğe bağlı.
  if (tarih != null && !gecerliTarihMi(tarih)) hatalar.push('tarih YYYY-AA-GG biçiminde geçerli bir tarih olmalı');

  if (puan != null && !(Number.isInteger(puan) && puan >= 1 && puan <= 5)) {
    hatalar.push('puan 1 ile 5 arasında bir tam sayı olmalı');
  }
  // Gidilmemiş bir yere puan vermek veriyi tutarsız yapar.
  if (gidildi === false && puan != null) hatalar.push('gidilmemiş bir yere puan verilemez');

  if (notlar != null && typeof notlar !== 'string') hatalar.push('notlar metin olmalı');

  return hatalar;
}

function kullaniciHatalariniBul({ ad, email }) {
  const hatalar = [];

  if (!bosOlmayanMetinMi(ad)) hatalar.push('ad zorunlu ve boş olmayan bir metin olmalı');
  // Basit kontrol yeterli: e-postanın gerçekten var olduğunu ancak doğrulama maili kanıtlar.
  if (typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email)) hatalar.push('email geçerli bir e-posta olmalı');

  return hatalar;
}

// Her kaynak için ayrı middleware yazmak yerine, kontrol fonksiyonunu alıp
// middleware'e çeviren tek bir üretici kullanıyoruz (DRY).
function dogrulamaMiddlewareOlustur(hatalariBul) {
  return (req, res, next) => {
    // Content-Type: application/json gönderilmezse req.body undefined gelir; çökmesin diye {}.
    const hatalar = hatalariBul(req.body ?? {});

    if (hatalar.length > 0) {
      return next(httpHatasi(400, 'Doğrulama hatası', hatalar));
    }
    next();
  };
}

module.exports = {
  BOLGELER,
  seyahatDogrula: dogrulamaMiddlewareOlustur(seyahatHatalariniBul),
  kullaniciDogrula: dogrulamaMiddlewareOlustur(kullaniciHatalariniBul),
};
