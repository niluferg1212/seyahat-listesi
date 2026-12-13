const os = require('os');
const path = require('path');
const express = require('express');

const { istekLogger } = require('./middleware/istekLogger');
const { apiBulunamadi, sayfaBulunamadi, hataYakalayici } = require('./middleware/hataYonetimi');
const seyahatRouter = require('./routes/seyahatler');
const kullaniciRouter = require('./routes/kullanicilar');

const app = express();

// path.resolve mutlak yol üretir; uygulama hangi klasörden başlatılırsa başlatılsın
// public/ klasörü doğru bulunur (göreli "public" yazsaydık terminalin bulunduğu yere göre arardı).
const PUBLIC_KLASORU = path.resolve(__dirname, 'public');

// ---- Herkese uygulanan middleware'ler (app.use) ----
// Logger en başta: hatalı veya 404 dönen istekler de kayda girsin.
app.use(istekLogger);
app.use(express.json());
app.use(express.static(PUBLIC_KLASORU));

// ---- Yardımcı route'lar ----

// Sunucunun ayakta olup olmadığını hızlıca görmek için; os modülü sunucunun durumunu verir.
app.get('/api/saglik', (req, res) => {
  res.json({
    durum: 'çalışıyor',
    calismaSuresiSn: Math.round(process.uptime()),
    bilgisayar: os.hostname(),
    platform: os.platform(),
    bosBellekMB: Math.round(os.freemem() / 1024 / 1024),
  });
});

// /api tek başına bir kaynak değil; yazan kişiyi asıl listeye yönlendiriyoruz.
app.get('/api', (req, res) => {
  res.redirect('/api/seyahatler');
});

// ---- Kaynak router'ları ----
app.use('/api/seyahatler', seyahatRouter);
app.use('/api/kullanicilar', kullaniciRouter);

// ---- Hiçbir şey eşleşmezse ----
// Bunlar en sonda olmalı: Express middleware'leri sırayla dener, buraya kadar
// gelen istek hiçbir route'a uymamış demektir.
// /*yol Express 5'te "/api/ altındaki her şey" demek: API'ye gelen bilinmeyen istek JSON 404 alır.
app.all('/api/*yol', apiBulunamadi);
// Geri kalan her şey (tarayıcıda yanlış adres) düz metin 404 alır.
app.use(sayfaBulunamadi);
app.use(hataYakalayici);

module.exports = app;
