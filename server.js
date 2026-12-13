// app.js ile server.js ayrı: testlerde uygulamayı port açmadan kullanabilmek için
// "uygulamayı tanımlamak" ile "sunucuyu başlatmak" farklı dosyalarda duruyor.

// .env'yi ek paket (dotenv) kurmadan yüklüyoruz. Dosya yoksa çökmek yerine
// varsayılan değerlerle devam etmek istediğimiz için hatayı bilerek yutuyoruz.
try {
  process.loadEnvFile();
} catch {
  // .env yok: aşağıdaki varsayılanlar kullanılacak
}

const app = require('./app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Sunucu http://localhost:${PORT} adresinde çalışıyor`);
});
