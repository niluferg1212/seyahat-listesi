const EventEmitter = require('events');
const { logYaz } = require('./logYaz');

// Route'lar "bir seyahat eklendi" diye haber verir, ne yapılacağını burası bilir.
// Böylece ileride bildirim, e-posta gibi yeni bir tepki eklemek istersek
// route'lara hiç dokunmadan sadece yeni bir dinleyici eklememiz yeter.
const kayitOlaylari = new EventEmitter();

kayitOlaylari.on('eklendi', (kaynak, kayit) => {
  logYaz(`${kaynak} eklendi: id ${kayit.id}`);
});

kayitOlaylari.on('guncellendi', (kaynak, kayit) => {
  logYaz(`${kaynak} güncellendi: id ${kayit.id}`);
});

kayitOlaylari.on('silindi', (kaynak, kayit) => {
  logYaz(`${kaynak} silindi: id ${kayit.id}`);
});

module.exports = { kayitOlaylari };
