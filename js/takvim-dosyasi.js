/*
 * Olayı takvime ekler. Android'de Google Takvim'i bilgiler doldurulmuş olarak açar,
 * öbür cihazlarda takvim uygulamalarının açabildiği .ics dosyasını indirir.
 * basla ve bitis Date ise saatli, "20270104" gibi bir metinse bütün gün süren olay yazılır.
 */
function takvimDosyasiIndir({ kimlik, basla, bitis, baslik, aciklama, uyariZamani, uyari }) {
  const kacis = (metin) => metin.replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n");
  const damga = (tarih) => tarih.toISOString().replace(/[-:]|\.\d+/g, "");
  const baglanti = document.createElement("a");

  if (/Android/i.test(navigator.userAgent)) {
    // Bağlantıyla hatırlatma saati verilemiyor. Bütün gün süren olay bu yüzden 17.00'ye yazılır:
    // Google Takvim'in kendi hatırlatması o akşamüstü gelir.
    const adres = new URL("https://calendar.google.com/calendar/render");
    const aralik =
      typeof basla === "string" ? `${basla}T170000/${basla}T180000` : `${damga(basla)}/${damga(bitis)}`;
    adres.search = new URLSearchParams({
      action: "TEMPLATE",
      text: baslik,
      dates: aralik,
      ctz: "Europe/Istanbul",
      details: aciklama,
    });
    baglanti.href = adres;
    baglanti.target = "_blank";
    baglanti.rel = "noopener noreferrer";
    baglanti.click();
    return;
  }

  const zaman = (deger) => (typeof deger === "string" ? `;VALUE=DATE:${deger}` : `:${damga(deger)}`);
  const satirlar = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Gokyuzu Defteri//Gok olaylari//TR",
    "BEGIN:VEVENT",
    `UID:${kimlik}@gokyuzudefteri`,
    `DTSTAMP:${damga(new Date())}`,
    `DTSTART${zaman(basla)}`,
    ...(bitis ? [`DTEND${zaman(bitis)}`] : []),
    `SUMMARY:${kacis(baslik)}`,
    `DESCRIPTION:${kacis(aciklama)}`,
    "BEGIN:VALARM",
    `TRIGGER:${uyariZamani}`,
    "ACTION:DISPLAY",
    `DESCRIPTION:${kacis(uyari)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  baglanti.href = URL.createObjectURL(new Blob([satirlar.join("\r\n")], { type: "text/calendar" }));
  baglanti.download = `${kimlik}.ics`;
  baglanti.click();
  setTimeout(() => URL.revokeObjectURL(baglanti.href), 10000);
}
