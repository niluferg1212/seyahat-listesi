const VARSAYILAN_LIMIT = 10;
// Üst sınır: biri ?limit=1000000 yazıp tüm veriyi tek seferde çekerek sunucuyu yormasın.
const EN_FAZLA_LIMIT = 50;

// Sayfalama değerleri hatalıysa 400 yerine varsayılanı kullanıyoruz;
// ?sayfa=abc gibi bir hata yüzünden listenin hiç gelmemesi gereksiz sertlik olurdu.
function pozitifTamSayiVeyaVarsayilan(deger, varsayilan) {
  const sayi = Number(deger);
  return Number.isInteger(sayi) && sayi > 0 ? sayi : varsayilan;
}

function sayfala(liste, { sayfa, limit }) {
  const gecerliLimit = Math.min(pozitifTamSayiVeyaVarsayilan(limit, VARSAYILAN_LIMIT), EN_FAZLA_LIMIT);
  const gecerliSayfa = pozitifTamSayiVeyaVarsayilan(sayfa, 1);
  const baslangic = (gecerliSayfa - 1) * gecerliLimit;

  return {
    veri: liste.slice(baslangic, baslangic + gecerliLimit),
    sayfalama: {
      sayfa: gecerliSayfa,
      limit: gecerliLimit,
      toplamKayit: liste.length,
      toplamSayfa: Math.ceil(liste.length / gecerliLimit),
    },
  };
}

module.exports = { sayfala };
