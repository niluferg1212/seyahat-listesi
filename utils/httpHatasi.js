// Route'lar ve middleware'ler hata durumunda bunu next(err) ile ya da throw ile iletir,
// cevabı merkezi hata yakalayıcı verir. Böylece her yerde ayrı ayrı
// res.status(...).json(...) yazmak gerekmez ve tüm hatalar aynı biçimde döner.
function httpHatasi(status, mesaj, hatalar) {
  const hata = new Error(mesaj);
  hata.status = status;
  // Doğrulama hatalarında istemci hangi alanların yanlış olduğunu tek seferde görsün diye liste taşıyoruz.
  if (hatalar) hata.hatalar = hatalar;
  return hata;
}

module.exports = { httpHatasi };
