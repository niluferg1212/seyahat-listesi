const fs = require('fs');
const path = require('path');

const LOG_KLASORU = path.join(__dirname, '..', 'logs');
const LOG_DOSYASI = path.join(LOG_KLASORU, 'uygulama.log');

// logs/ klasörü .gitignore'da olduğu için projeyi yeni indiren kişide bulunmaz; baştan oluşturuyoruz.
fs.mkdirSync(LOG_KLASORU, { recursive: true });

// zamanDamgasi verilmezse "şimdi" kullanılır; logger kendi zamanını verir
// ki satırdaki saat isteğin geldiği an olsun.
function logYaz(mesaj, zamanDamgasi = new Date().toISOString()) {
  const satir = `[${zamanDamgasi}] ${mesaj}\n`;

  // Async appendFile: log yazmak kullanıcının isteğini bekletmemeli.
  // Log yazılamazsa uygulama çökmesin diye hatayı yalnızca konsola basıyoruz.
  fs.appendFile(LOG_DOSYASI, satir, (err) => {
    if (err) console.error('Log dosyasına yazılamadı:', err.message);
  });
}

module.exports = { logYaz };
