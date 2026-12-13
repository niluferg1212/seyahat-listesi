const { httpHatasi } = require('./httpHatasi');

// "liste.length + 1" kullanmıyoruz: ortadan bir kayıt silinince
// aynı id ikinci kez verilir ve iki kayıt çakışırdı.
function sonrakiId(liste) {
  if (liste.length === 0) return 1;
  return Math.max(...liste.map((kayit) => kayit.id)) + 1;
}

// GET/PUT/DELETE'in hepsi "bul, yoksa 404" yaptığı için tek yerde topladık.
function indexBulVeyaHata(liste, id, kaynakAdi) {
  const index = liste.findIndex((kayit) => kayit.id === id);
  if (index === -1) throw httpHatasi(404, `${kaynakAdi} bulunamadı (id: ${id})`);
  return index;
}

// Varsayılan toLowerCase "İstanbul"u "i̇stanbul" (noktalı i) yapar ve arama tutmaz;
// Türkçe kurallarıyla küçültünce "istanbul" araması doğru eşleşir.
function kucukHarf(metin) {
  return String(metin).toLocaleLowerCase('tr-TR');
}

module.exports = { sonrakiId, indexBulVeyaHata, kucukHarf };
