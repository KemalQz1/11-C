/*
 * Telefonun yön sensörü. Pusula ve gökyüzü sayfaları aynı okumayı kullanır.
 * Yönler [doğu, kuzey, yukarı] biçiminde üç sayıyla anlatılır.
 */
const aciFarki = (hedef, simdiki) => ((((hedef - simdiki) % 360) + 540) % 360) - 180;
const vektordenYon = ([dogu, kuzey]) => (Math.atan2(dogu, kuzey) / DERECE + 360) % 360;

/** Sensörün üç açısından ekranın sağının, üst kenarının ve arka kameranın baktığı yönü bulur. */
function telefonYonleri(alfa, beta, gama) {
  const [sa, ca] = [Math.sin(alfa * DERECE), Math.cos(alfa * DERECE)];
  const [sb, cb] = [Math.sin(beta * DERECE), Math.cos(beta * DERECE)];
  const [sg, cg] = [Math.sin(gama * DERECE), Math.cos(gama * DERECE)];
  // Ekran yan çevrildiyse "üst kenar" da değişir.
  const ekran = (screen.orientation?.angle ?? window.orientation ?? 0) * DERECE;
  const sag = [ca * cg - sa * sb * sg, sa * cg + ca * sb * sg, -cb * sg];
  const boy = [-cb * sa, ca * cb, sb];
  return {
    sag: sag.map((deger, i) => deger * Math.cos(ekran) - boy[i] * Math.sin(ekran)),
    ust: boy.map((deger, i) => deger * Math.cos(ekran) + sag[i] * Math.sin(ekran)),
    kamera: [-(cg * sa * sb + ca * sg), -(sa * sg - ca * cg * sb), -(cb * cg)],
  };
}

const yonSensoru = {
  sapma: 0, // seçili ilde pusula iğnesinin gerçek kuzeyden farkı
  bakis: null, // yumuşatılmış son okuma: { sag, ust, kamera }
  goreli: null, // kuzeyi bilmeyen tarayıcının son okuması
  kuzeyBiliniyor: false,
  iphoneFarki: null,
  elleFark: null, // kullanıcı gördüğü bir cisme doğrultunca bulunan düzeltme
  okundu: () => {},

  isle(olay) {
    if (olay.alpha === null || olay.beta === null || olay.gamma === null) return;
    let alfa = olay.alpha;
    if (typeof olay.webkitCompassHeading === "number") {
      // iPhone: alpha rastgele bir yerden başlar. Kuzeyle farkı, telefon yatayken pusuladan öğrenilir.
      if (olay.webkitCompassHeading < 0) return;
      const yatay = Math.abs(olay.beta) < 45 && Math.abs(olay.gamma) < 45;
      if (yatay || this.iphoneFarki === null) {
        this.iphoneFarki = 360 - olay.webkitCompassHeading - alfa;
      }
      alfa += this.iphoneFarki - this.sapma;
      this.kuzeyBiliniyor = true;
    } else if (olay.absolute || olay.type === "deviceorientationabsolute") {
      alfa -= this.sapma;
      this.kuzeyBiliniyor = true;
    } else {
      // Bazı tarayıcılar yalnızca dönüşü ölçer, kuzeyi bilmez. Kuzeyi bilen okuma geliyorsa bu atlanır.
      if (this.kuzeyBiliniyor) return;
      this.goreli = telefonYonleri(alfa, olay.beta, olay.gamma);
      if (this.elleFark === null) return;
      alfa -= this.elleFark;
    }
    const yeni = telefonYonleri(alfa, olay.beta, olay.gamma);
    const eski = this.bakis ?? yeni;
    const yumusat = (ad) => eski[ad].map((deger, i) => deger + (yeni[ad][i] - deger) * 0.2);
    this.bakis = { sag: yumusat("sag"), ust: yumusat("ust"), kamera: yumusat("kamera") };
    this.okundu();
  },

  /** iPhone'daki bütün tarayıcılar sensör için izin ister ve bunu yalnızca bir dokunuştan sonra gösterir. */
  async izinIste() {
    if (typeof DeviceOrientationEvent === "undefined") return "yok";
    if (typeof DeviceOrientationEvent.requestPermission !== "function") return "tamam";
    try {
      return (await DeviceOrientationEvent.requestPermission()) === "granted" ? "tamam" : "izin";
    } catch {
      return "izin"; // tarayıcı izin penceresini gösteremedi
    }
  },

  /** Dinlemeye başlar. Üç saniye içinde ne geldiğini söyler: "hazir", "elle" (kuzey bilinmiyor) ya da "sessiz". */
  dinle(okundu) {
    this.okundu = okundu;
    if (!this.dinliyor) {
      this.dinliyor = true;
      const isle = (olay) => this.isle(olay);
      window.addEventListener("deviceorientationabsolute", isle);
      window.addEventListener("deviceorientation", isle);
    }
    return new Promise((bitti) => {
      const baslangic = Date.now();
      const bak = setInterval(() => {
        if (!this.bakis && Date.now() - baslangic < 3000) return;
        clearInterval(bak);
        bitti(this.bakis ? "hazir" : this.goreli ? "elle" : "sessiz");
      }, 100);
    });
  },

  /** Arka kamera, yönü bilinen bir cisme doğrultulduğunda kuzeyi hesaplar. */
  elleAyarla(azimut) {
    if (!this.goreli) return false;
    // Alfa saat yönünün tersine artar; bu yüzden fark ters işaretle uygulanır.
    this.elleFark = aciFarki(azimut, vektordenYon(this.goreli.kamera));
    this.bakis = null;
    return true;
  },
};
