const express = require('express');

const { jsonDeposuOlustur } = require('../utils/jsonDeposu');
const { sayfala } = require('../utils/sayfalama');
const { httpHatasi } = require('../utils/httpHatasi');
const { kayitOlaylari } = require('../utils/olaylar');
const { sonrakiId, indexBulVeyaHata, kucukHarf } = require('../utils/kayitYardimcilari');
const { seyahatDogrula, BOLGELER } = require('../middleware/dogrulama');
const { idDogrula } = require('../middleware/idDogrula');
const { authKontrol } = require('../middleware/authKontrol');

const router = express.Router();
const depo = jsonDeposuOlustur('seyahatler.json');
const KAYNAK_ADI = 'Seyahat';

// Gövdeyi olduğu gibi kaydetmiyoruz: istemci "id" ya da alakasız alanlar
// gönderip kayıtları bozamasın diye yalnızca izin verdiğimiz alanları alıyoruz.
function seyahatAlanlariniSec(govde) {
  return {
    ulke: govde.ulke.trim(),
    sehir: govde.sehir.trim(),
    bolge: govde.bolge,
    tarih: govde.tarih ?? null,
    puan: govde.puan ?? null,
    gidildi: govde.gidildi,
    notlar: govde.notlar?.trim() ?? '',
  };
}

function bolgeGecerliMi(bolge) {
  return BOLGELER.includes(kucukHarf(bolge));
}

// Filtre değeri yanlışsa sessizce yok saymak yerine 400 veriyoruz;
// yoksa kullanıcı filtrelenmiş liste aldığını sanıp yanlış sonuca güvenirdi.
function filtreleriDogrula({ gidildi, bolge, minPuan }) {
  if (gidildi !== undefined && !['true', 'false'].includes(gidildi)) {
    throw httpHatasi(400, 'gidildi filtresi true veya false olmalı');
  }
  if (bolge !== undefined && !bolgeGecerliMi(bolge)) {
    throw httpHatasi(400, `bolge filtresi şunlardan biri olmalı: ${BOLGELER.join(', ')}`);
  }
  if (minPuan !== undefined && Number.isNaN(Number(minPuan))) {
    throw httpHatasi(400, 'minPuan bir sayı olmalı');
  }
}

function seyahatleriFiltrele(seyahatler, { gidildi, bolge, ulke, minPuan, ara }) {
  let sonuc = seyahatler;

  // Query string'de her şey metindir ve "false" metni JS'te truthy'dir;
  // bu yüzden boolean'ı metne çevirip metinle karşılaştırıyoruz.
  if (gidildi !== undefined) sonuc = sonuc.filter((s) => String(s.gidildi) === gidildi);
  if (bolge) sonuc = sonuc.filter((s) => s.bolge === kucukHarf(bolge));
  if (ulke) sonuc = sonuc.filter((s) => kucukHarf(s.ulke) === kucukHarf(ulke));
  if (minPuan !== undefined) sonuc = sonuc.filter((s) => s.puan !== null && s.puan >= Number(minPuan));

  if (ara) {
    const aranan = kucukHarf(ara);
    sonuc = sonuc.filter((s) => [s.ulke, s.sehir, s.notlar].some((alan) => kucukHarf(alan).includes(aranan)));
  }

  return sonuc;
}

function istatistikHesapla(seyahatler) {
  const gidilenler = seyahatler.filter((s) => s.gidildi);
  const puanlilar = gidilenler.filter((s) => s.puan !== null);

  const bolgeyeGore = {};
  seyahatler.forEach((s) => {
    bolgeyeGore[s.bolge] = (bolgeyeGore[s.bolge] || 0) + 1;
  });

  let ortalamaPuan = null;
  if (puanlilar.length > 0) {
    const toplamPuan = puanlilar.reduce((toplam, s) => toplam + s.puan, 0);
    ortalamaPuan = Number((toplamPuan / puanlilar.length).toFixed(1));
  }

  return {
    toplam: seyahatler.length,
    gidilen: gidilenler.length,
    gidilecek: seyahatler.length - gidilenler.length,
    ortalamaPuan,
    bolgeyeGore,
  };
}

// ---- Okuma route'ları (herkese açık) ----

// GET /api/seyahatler?gidildi=false&bolge=avrupa&ara=roma&sayfa=1&limit=10
router.get('/', async (req, res) => {
  filtreleriDogrula(req.query);
  const filtrelenmis = seyahatleriFiltrele(await depo.hepsiniOku(), req.query);
  res.json(sayfala(filtrelenmis, req.query));
});

// Özel (statik) route'lar /:id'den ÖNCE olmalı: yoksa Express "istatistik"
// ya da "disa-aktar" kelimesini id sanır ve istek hiç buraya ulaşmaz.

// {/:bolge} Express 5'te isteğe bağlı parametre demek:
// hem /istatistik hem /istatistik/avrupa aynı route'a düşer.
router.get('/istatistik{/:bolge}', async (req, res) => {
  const { bolge } = req.params;
  let seyahatler = await depo.hepsiniOku();

  if (bolge !== undefined) {
    if (!bolgeGecerliMi(bolge)) throw httpHatasi(400, `bolge şunlardan biri olmalı: ${BOLGELER.join(', ')}`);
    seyahatler = seyahatler.filter((s) => s.bolge === kucukHarf(bolge));
  }

  res.json(istatistikHesapla(seyahatler));
});

// Verinin tamamını dosya olarak indirmek (yedek almak) için; tüm veriyi verdiği için korumalı.
router.get('/disa-aktar', authKontrol, (req, res, next) => {
  // sendFile mutlak yol ister; dosyaYolu __dirname üzerinden kurulduğu için zaten mutlak.
  res.sendFile(depo.dosyaYolu, (err) => {
    if (err) next(err);
  });
});

router.get('/:id', idDogrula, async (req, res) => {
  const seyahatler = await depo.hepsiniOku();
  const index = indexBulVeyaHata(seyahatler, req.kayitId, KAYNAK_ADI);
  res.json(seyahatler[index]);
});

// ---- Yazma route'ları (authKontrol ile korumalı) ----
// Sıra önemli: önce kim olduğuna (401/403), sonra id'ye, en son gövdeye bakıyoruz;
// yetkisi olmayan birine gövdesindeki hataları anlatmanın anlamı yok.

router.post('/', authKontrol, seyahatDogrula, async (req, res) => {
  const seyahatler = await depo.hepsiniOku();
  const yeniSeyahat = { id: sonrakiId(seyahatler), ...seyahatAlanlariniSec(req.body) };

  seyahatler.push(yeniSeyahat);
  await depo.hepsiniYaz(seyahatler);
  kayitOlaylari.emit('eklendi', KAYNAK_ADI, yeniSeyahat);

  res.status(201).json(yeniSeyahat);
});

// PUT kaydın tamamını değiştirir; bu yüzden POST ile aynı tam doğrulamadan geçiyor.
router.put('/:id', authKontrol, idDogrula, seyahatDogrula, async (req, res) => {
  const seyahatler = await depo.hepsiniOku();
  const index = indexBulVeyaHata(seyahatler, req.kayitId, KAYNAK_ADI);

  seyahatler[index] = { id: req.kayitId, ...seyahatAlanlariniSec(req.body) };
  await depo.hepsiniYaz(seyahatler);
  kayitOlaylari.emit('guncellendi', KAYNAK_ADI, seyahatler[index]);

  res.json(seyahatler[index]);
});

router.delete('/:id', authKontrol, idDogrula, async (req, res) => {
  const seyahatler = await depo.hepsiniOku();
  const index = indexBulVeyaHata(seyahatler, req.kayitId, KAYNAK_ADI);

  // splice silinenleri dizi olarak döndürür; tek kaydı almak için [0].
  const silinen = seyahatler.splice(index, 1)[0];
  await depo.hepsiniYaz(seyahatler);
  kayitOlaylari.emit('silindi', KAYNAK_ADI, silinen);

  res.json({ mesaj: 'Seyahat silindi', silinen });
});

module.exports = router;
