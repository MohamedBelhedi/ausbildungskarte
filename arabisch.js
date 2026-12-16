/**
 * Arabische Übersetzungen für das zweisprachige Protokoll (Deutsch / Arabisch).
 *
 * Übersetzt werden alle festen Texte der App: Standard-Kategorien und -Punkte, Stufen,
 * Ampel-Bewertungen, Überschriften und Ergebnisse. Eigene Punkte des Fahrlehrers haben
 * optional eine eigene arabische Bezeichnung (Feld "ar"); ohne sie bleibt der deutsche Text.
 * Notizen werden nicht übersetzt – sie stehen so im Protokoll, wie sie geschrieben wurden.
 *
 * Es wird nichts an einen Übersetzungsdienst geschickt: alles steht in dieser Datei.
 * Bitte Fachbegriffe von einer Person mit Arabischkenntnissen gegenlesen lassen.
 */
(function (global) {
  "use strict";

  /** Deutsch → Arabisch, genau nach dem Text in der App */
  const WOERTER = {
    // ---------- Kategorien ----------
    "Grundaufgaben": "المهام الأساسية",
    "Verkehrsbeobachtung": "مراقبة حركة المرور",
    "Kreuzungen & Vorfahrt": "التقاطعات وأولوية المرور",
    "Abbiegen": "الانعطاف",
    "Bahnübergänge": "معابر السكك الحديدية",
    "Sonderfahrt Überland": "قيادة خاصة: خارج المدن",
    "Sonderfahrt Autobahn": "قيادة خاصة: الطريق السريع",
    "Sonderfahrt Dämmerung / Dunkelheit": "قيادة خاصة: الغسق / الظلام",
    "Besonderheiten der Stadt": "خصوصيات المدينة",
    "Voraussetzungen": "الشروط المسبقة",
    "Sonderfahrten (je 45 Minuten)": "القيادات الخاصة (45 دقيقة لكل منها)",
    "Vorfahrt & Lichtzeichen": "أولوية المرور والإشارات الضوئية",
    "Fahraufgaben der Prüfung": "مهام القيادة في الامتحان",
    "Fahrkompetenzen": "كفاءات القيادة",
    "Prüfungssimulation": "محاكاة الامتحان",

    // ---------- Grundaufgaben ----------
    "Seitlich einparken am Fahrbahnrand": "الركن الموازي على حافة الطريق",
    "Einparken in Querparklücke vorwärts": "الركن العمودي إلى الأمام",
    "Umkehren / Wenden": "الرجوع إلى الخلف / الدوران",
    "Gefahrbremsung": "الكبح الطارئ",

    // ---------- Verkehrsbeobachtung ----------
    "Innenspiegel und Außenspiegel": "المرآة الداخلية والمرايا الجانبية",
    "Blinker rechtzeitig setzen": "تشغيل الغمّاز في الوقت المناسب",
    "Schulterblick": "النظر من فوق الكتف",
    "Toter Winkel": "النقطة العمياء",
    "Reihenfolge: Spiegel – Blinker – Schulterblick": "الترتيب: المرآة – الغمّاز – النظر من فوق الكتف",
    "Blickführung / vorausschauend fahren": "توجيه النظر / القيادة الاستباقية",
    "Rückspiegel vor dem Bremsen": "النظر في المرآة قبل الكبح",

    // ---------- Kreuzungen, Abbiegen, Bahnübergänge ----------
    "Rechts vor links": "الأولوية لليمين",
    "Doppeltes Abbiegen (zwei Fahrstreifen) an der Ampel": "الانعطاف المزدوج (مساران) عند الإشارة الضوئية",
    "Bahnübergang mit Schranke / Lichtzeichen": "معبر سكة حديد بحاجز / إشارة ضوئية",
    "Bahnübergang ohne Schranke (Andreaskreuz)": "معبر سكة حديد بدون حاجز (علامة الصليب)",

    // ---------- Überland ----------
    "Geschwindigkeitsanpassung (Kurven, Ortseingang, Sicht)": "ملاءمة السرعة (المنعطفات، مدخل البلدة، الرؤية)",
    "Abstand halten": "الحفاظ على مسافة الأمان",
    "Kurven: Blickführung und Tempo": "المنعطفات: توجيه النظر والسرعة",
    "Überholen auf der Landstraße": "التجاوز على الطريق الريفي",
    "Wild, landwirtschaftlicher Verkehr, Radfahrer": "الحيوانات البرية، المركبات الزراعية، راكبو الدراجات",

    // ---------- Autobahn ----------
    "Einfädeln (Beschleunigungsstreifen)": "الاندماج في السير (مسار التسارع)",
    "Geschwindigkeitsanpassung": "ملاءمة السرعة",
    "Fahrstreifenwechsel": "تغيير المسار",
    "Überholen": "التجاوز",
    "Ausfädeln (Verzögerungsstreifen)": "الخروج من الطريق (مسار التباطؤ)",
    "Verhalten im Stau / Rettungsgasse": "التصرف في الازدحام / ممر الطوارئ",

    // ---------- Dämmerung / Dunkelheit ----------
    "Standlicht": "أضواء الوقوف",
    "Abblendlicht": "الأضواء المنخفضة",
    "Fernlicht: auf- und abblenden": "الأضواء العالية: التشغيل والتخفيض",
    "Warnblinklicht": "أضواء التحذير",
    "Nebelscheinwerfer / Nebelschlussleuchte": "أضواء الضباب الأمامية / الخلفية",
    "Blendung durch Gegenverkehr": "الانبهار بأضواء السيارات المقابلة",
    "Sehen und gesehen werden (Geschwindigkeit an Sichtweite anpassen)": "أن ترى وأن تُرى (ملاءمة السرعة لمدى الرؤية)",

    // ---------- Prüfungskarte ----------
    "Sehtest": "فحص النظر",
    "Erste-Hilfe-Kurs": "دورة الإسعافات الأولية",
    "Antrag bei der Führerscheinstelle": "الطلب لدى مكتب رخص القيادة",
    "Theorieprüfung bestanden": "النجاح في الامتحان النظري",
    "Überlandfahrt": "قيادة خارج المدن",
    "Autobahnfahrt": "قيادة على الطريق السريع",
    "Fahrt bei Dämmerung / Dunkelheit": "قيادة في الغسق / الظلام",
    "Stoppschild (Halt! Vorfahrt gewähren)": "علامة قف (توقف! أعطِ الأولوية)",
    "Vorfahrt gewähren / Vorfahrtstraße": "إعطاء الأولوية / طريق ذو أولوية",
    "Rote Ampel": "الإشارة الحمراء",
    "Abfahrtkontrolle / Fahrtvorbereitung": "الفحص قبل الانطلاق / التحضير للقيادة",
    "Ein- und Ausfahren (Autobahn / Kraftfahrstraße)": "الدخول والخروج (الطريق السريع / طريق السيارات)",
    "Vorbeifahren und Überholen": "المرور بجانب العوائق والتجاوز",
    "Kreuzungen, Einmündungen, Kreisverkehre": "التقاطعات، ملتقيات الطرق، الدوّارات",
    "Kurven": "المنعطفات",
    "Annäherung an Fußgängerüberwege und Haltestellen": "الاقتراب من ممرات المشاة ومحطات الحافلات",
    "Fahrzeugpositionierung": "تموضع المركبة على الطريق",
    "Kommunikation mit anderen": "التواصل مع مستخدمي الطريق الآخرين",
    "Fahrzeugbedienung / umweltbewusste Fahrweise": "التحكم في المركبة / القيادة الصديقة للبيئة",
    "Simulierte Prüfungsfahrt bestanden": "النجاح في محاكاة امتحان القيادة",

    // ---------- Fahrstunde (häufige Fehler) ----------
    "Geschwindigkeit": "السرعة",
    "Vorfahrt & Verkehrsregeln": "الأولوية وقواعد المرور",
    "Fahrzeugbedienung": "التحكم في المركبة",
    "Schulterblick vergessen": "نسيان النظر من فوق الكتف",
    "Spiegel nicht genutzt": "عدم استخدام المرايا",
    "Blinker vergessen / zu spät": "نسيان الغمّاز / تشغيله متأخرًا",
    "Toter Winkel nicht beachtet": "عدم الانتباه للنقطة العمياء",
    "Zu wenig vorausschauend": "قلة القيادة الاستباقية",
    "Zu schnell": "سرعة زائدة",
    "Zu langsam": "بطء زائد",
    "Zu zögerlich": "تردد زائد",
    "Zu spät / zu stark gebremst": "الكبح متأخرًا / بقوة زائدة",
    "Spur nicht gehalten": "عدم الالتزام بالمسار",
    "Falsch eingeordnet": "اتخاذ مسار خاطئ",
    "Abstand zu gering": "مسافة الأمان غير كافية",
    "Vorfahrt / Rechts vor links nicht beachtet": "عدم احترام الأولوية / الأولوية لليمين",
    "Stoppschild: nicht angehalten": "علامة قف: عدم التوقف",
    "Verkehrszeichen übersehen": "عدم الانتباه لإشارات المرور",
    "Fußgänger / Radfahrer übersehen": "عدم الانتباه للمشاة / راكبي الدراجات",
    "Anfahren / Kupplung": "الانطلاق / القابض",
    "Schalten / falscher Gang": "تغيير السرعات / سرعة غير مناسبة",
    "Lenktechnik": "تقنية التوجيه",
    "Motor abgewürgt": "انطفاء المحرك",

    // ---------- Hinweise ----------
    "Rot = Vorfahrt oder Rotlicht missachtet: Prüfung nicht bestanden.":
      "أحمر = عدم احترام الأولوية أو الإشارة الحمراء: رسوب في الامتحان.",
  };

  // Werte in derselben Reihenfolge wie in karte.js
  const STUFEN = ["لم يُتناول بعد", "تمت مناقشته", "تم التدرب عليه", "متقن"];
  const AMPEL = ["لم يُختبر", "بدون أخطاء", "خطأ بسيط", "خطأ جسيم"];
  const HAKEN = ["لم يُنجز", "تم"];

  const STATUS = {
    bestanden: "ناجح",
    nicht_bestanden: "راسب",
    offen: "لم يُقيَّم بعد",
  };

  /** Feste Texte des Protokolls */
  const TEXTE = {
    ausbildungskarte: "بطاقة التدريب على القيادة",
    pruefungsvorbereitung: "التحضير للامتحان",
    praktischePruefung: (n) => `الامتحان العملي رقم ${n}`,
    stand: (d) => `بتاريخ: ${d}`,
    ausbildungSeit: (d) => `التدريب منذ: ${d}`,
    pruefungstag: (d) => `يوم الامتحان: ${d}`,
    beherrscht: (f, g) => `${f} من ${g} نقطة متقنة`,
    erledigt: (f, g) => `${f} من ${g} نقطة منجزة`,
    spalteStand: "الحالة",
    spalteBewertung: "التقييم",
    notizen: "ملاحظات",
    fortsetzung: "(تابع)",
    unterschrift: "توقيع مدرب/ة القيادة",
    seite: (i, n) => `صفحة ${i} من ${n}`,
    zaehler: (w, z) => `${w} من ${z}`,
    keinErgebnis: "لا توجد نتيجة بعد",
    fahrstunde: "درس القيادة",
    fahrstundeVom: (d, z) => `درس القيادة بتاريخ ${d}، الساعة ${z}`,
    hinweise: (n) => (n ? `مجموع الملاحظات: ${n}` : "لم تُسجَّل أخطاء"),
    spalteAnzahl: "العدد",
    mal: (n) => (n === 1 ? "مرة واحدة" : n === 2 ? "مرتان" : n <= 10 ? `${n} مرات` : `${n} مرة`),
    haeufigste: "الأخطاء الأكثر تكرارًا (كل الدروس)",
    inStunden: (n, m) => `${n} (في ${m} ${m === 1 ? "درس" : "دروس"})`,
    weitere: "أخرى",
    /** z. B. „محاكاة الامتحان بتاريخ 14.12.2026: راسب – أخطاء جسيمة: 1، أخطاء بسيطة: 0 (الحد: 4)“ */
    simulationErgebnis: ({ datum, status, schwer, leicht, grenze, offen }) =>
      `محاكاة الامتحان${datum ? ` بتاريخ ${datum}` : ""}: ${STATUS[status]} – ` +
      `أخطاء جسيمة: ${schwer}، أخطاء بسيطة: ${leicht} (الحد: ${grenze})` +
      (offen ? ` · لم يُختبر: ${offen}` : ""),
    pruefungErgebnis: ({ vomPruefer, status, schwer, leicht, offen }) =>
      `${vomPruefer ? "النتيجة حسب الفاحص" : "النتيجة"}: ${status === "offen" ? "لا توجد نتيجة بعد" : STATUS[status]} – ` +
      `أخطاء جسيمة: ${schwer}، أخطاء بسيطة: ${leicht}` + (offen ? ` · لم يُختبر: ${offen}` : ""),
  };

  /** Übersetzung eines festen Textes, oder null wenn es keine gibt */
  const uebersetzen = (text) => (Object.prototype.hasOwnProperty.call(WOERTER, text) ? WOERTER[text] : null);

  /** Arabischer Name einer Kategorie oder eines Punktes: eigene Angabe, Wörterbuch, sonst der deutsche Text */
  const name = (obj) => (obj.ar && obj.ar.trim()) || uebersetzen(obj.name) || obj.name;

  /** Enthält der Text arabische Schrift? (für die Schreibrichtung von Notizen) */
  const istArabisch = (text) => /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text);

  const api = { WOERTER, STUFEN, AMPEL, HAKEN, STATUS, TEXTE, uebersetzen, name, istArabisch };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else global.Arabisch = api;
})(typeof window !== "undefined" ? window : globalThis);
