const express = require('express');

const { jsonDeposuOlustur } = require('../utils/jsonDeposu');
const { sayfala } = require('../utils/sayfalama');
const { httpHatasi } = require('../utils/httpHatasi');
const { kayitOlaylari } = require('../utils/olaylar');
const { sonrakiId, indexBulVeyaHata, kucukHarf } = require('../utils/kayitYardimcilari');
const { kullaniciDogrula } = require('../middleware/dogrulama');
const { idDogrula } = require('../middleware/idDogrula');
const { authKontrol } = require('../middleware/authKontrol');

const router = express.Router();
const depo = jsonDeposuOlustur('kullanicilar.json');
const KAYNAK_ADI = 'Kullanıcı';

function kullaniciAlanlariniSec(govde) {
  return {
    ad: govde.ad.trim(),
    // E-postaları küçük harfle saklıyoruz ki "Ali@x.com" ile "ali@x.com" iki ayrı kişi sayılmasın.
    email: govde.email.trim().toLowerCase(),
  };
}

// Aynı e-posta ile ikinci kayıt mantıksız; 409 Conflict "istek doğru ama mevcut veriyle çakışıyor" demek.
// PUT'ta kişinin kendi e-postasını koruması çakışma sayılmasın diye kendi id'sini hariç tutuyoruz.
function emailKullaniliyorsaHata(kullanicilar, email, haricId) {
  const cakisan = kullanicilar.some((k) => k.email === email && k.id !== haricId);
  if (cakisan) throw httpHatasi(409, 'Bu e-posta zaten kayıtlı');
}

// GET /api/kullanicilar?ara=ayse&sayfa=1&limit=10
router.get('/', async (req, res) => {
  let kullanicilar = await depo.hepsiniOku();

  if (req.query.ara) {
    const aranan = kucukHarf(req.query.ara);
    kullanicilar = kullanicilar.filter((k) => kucukHarf(k.ad).includes(aranan));
  }

  res.json(sayfala(kullanicilar, req.query));
});

router.get('/:id', idDogrula, async (req, res) => {
  const kullanicilar = await depo.hepsiniOku();
  const index = indexBulVeyaHata(kullanicilar, req.kayitId, KAYNAK_ADI);
  res.json(kullanicilar[index]);
});

router.post('/', authKontrol, kullaniciDogrula, async (req, res) => {
  const kullanicilar = await depo.hepsiniOku();
  const alanlar = kullaniciAlanlariniSec(req.body);
  emailKullaniliyorsaHata(kullanicilar, alanlar.email);

  const yeniKullanici = { id: sonrakiId(kullanicilar), ...alanlar };
  kullanicilar.push(yeniKullanici);
  await depo.hepsiniYaz(kullanicilar);
  kayitOlaylari.emit('eklendi', KAYNAK_ADI, yeniKullanici);

  res.status(201).json(yeniKullanici);
});

router.put('/:id', authKontrol, idDogrula, kullaniciDogrula, async (req, res) => {
  const kullanicilar = await depo.hepsiniOku();
  const index = indexBulVeyaHata(kullanicilar, req.kayitId, KAYNAK_ADI);
  const alanlar = kullaniciAlanlariniSec(req.body);
  emailKullaniliyorsaHata(kullanicilar, alanlar.email, req.kayitId);

  kullanicilar[index] = { id: req.kayitId, ...alanlar };
  await depo.hepsiniYaz(kullanicilar);
  kayitOlaylari.emit('guncellendi', KAYNAK_ADI, kullanicilar[index]);

  res.json(kullanicilar[index]);
});

router.delete('/:id', authKontrol, idDogrula, async (req, res) => {
  const kullanicilar = await depo.hepsiniOku();
  const index = indexBulVeyaHata(kullanicilar, req.kayitId, KAYNAK_ADI);

  const silinen = kullanicilar.splice(index, 1)[0];
  await depo.hepsiniYaz(kullanicilar);
  kayitOlaylari.emit('silindi', KAYNAK_ADI, silinen);

  res.json({ mesaj: 'Kullanıcı silindi', silinen });
});

module.exports = router;
