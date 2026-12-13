const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const { logYaz } = require('./logYaz');
const { httpHatasi } = require('./httpHatasi');

const VERI_KLASORU = path.join(__dirname, '..', 'data');

// Her kaynak (seyahatler, kullanıcılar) için aynı okuma/yazma mantığını
// tekrar yazmamak adına dosya adını alıp ona özel bir depo üretiyoruz.
function jsonDeposuOlustur(dosyaAdi) {
  const dosyaYolu = path.join(VERI_KLASORU, dosyaAdi);
  const yedekYolu = `${dosyaYolu}.bak`;
  const geciciYol = `${dosyaYolu}.tmp`;

  // fs.promises kullanıyoruz: dosya okunurken sunucu diğer istekleri
  // beklemeden karşılayabilsin (event loop bloklanmasın).
  async function hepsiniOku() {
    try {
      const metin = await fsp.readFile(dosyaYolu, 'utf8');
      return JSON.parse(metin);
    } catch (err) {
      // Dosya henüz oluşmamışsa bu bir hata değil, boş listeyle başlarız.
      if (err.code === 'ENOENT') return [];

      // Bozuk JSON (SyntaxError) ya da izin hatası (EACCES) varsa boş liste DÖNDÜRMÜYORUZ:
      // aksi hâlde sonraki ilk kayıt mevcut tüm veriyi silmiş olurdu.
      // Express 5 bu hatayı otomatik yakalayıp hata yakalayıcıya (500) yollar.
      throw err;
    }
  }

  async function hepsiniYaz(kayitlar) {
    try {
      const metin = JSON.stringify(kayitlar, null, 2);

      // Yeni veri yanlış çıkarsa elle geri dönebilmek için son sağlam hâli saklıyoruz.
      if (fs.existsSync(dosyaYolu)) await fsp.copyFile(dosyaYolu, yedekYolu);

      // Doğrudan asıl dosyaya yazmıyoruz: yazma yarıda kesilirse (elektrik, çökme)
      // dosya yarım kalırdı. Önce geçici dosyaya yazıp sonra yerine koyuyoruz.
      await fsp.writeFile(geciciYol, metin);

      // rename tek adımda gerçekleşir: asıl dosya ya eski ya yeni hâliyle kalır, asla yarım kalmaz.
      // Senkron olması sorun değil, sadece bir isim değişikliği olduğu için anlık biter.
      fs.renameSync(geciciYol, dosyaYolu);
    } catch (err) {
      logYaz(`${dosyaAdi} yazılamadı (${err.code || err.name}): ${err.message}`);

      // Hatayı yutmuyoruz: kayıt yapılamadığı hâlde route'un "201 oluşturuldu"
      // demesi kullanıcıyı yanıltırdı. Uygulama çökmez, istemci 500 alır.
      const hata = httpHatasi(500, 'Veri kaydedilemedi');
      hata.loglandi = true; // hata yakalayıcı ikinci kez loglamasın
      throw hata;
    }
  }

  return { dosyaYolu, hepsiniOku, hepsiniYaz };
}

module.exports = { jsonDeposuOlustur };
