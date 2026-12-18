// Site wording in four languages (Lumou standard). Russian and Arabic need a native-speaker pass before a real launch.
// Language order: ?lang= → saved choice (siteLang) → the brand's default (BRAND.lang). The <head> script sets lang/dir before paint.
window.LANGS = { en: "English", he: "עברית", ru: "Русский", ar: "العربية" };
window.RTL = ["he", "ar"];
window.I18N = {
  en: {
    motion_on: "Motion: on", motion_off: "Motion: off", door_hint: "Scroll to step inside",
    rail_title: "Every piece, one of a kind", rail_hint: "Drag the rail or use the arrows. Choose a piece to see it up close.", rail_label: "The rail, {n} pieces", zones_label: "Turn to the wall",
    zone: { rail: "Rail", shoes: "Shoes", bags: "Bags", jewelry: "Jewellery & watches" }, scroll_prev: "Move the rail back", scroll_next: "Move the rail on",
    prev_piece: "Previous piece", next_piece: "Next piece", back_rail: "Back to the rail", one_kind: "One of a kind", ask_piece: "Ask about this piece", all_photos: "All photos",
    piece_label: "{name}, {price}", focus_live: "{name}, {price}. Piece {i} of {n}.", new_in: "New in", new_n: "{n} pieces", new_1: "1 piece", just_arrived: "Just arrived, photos from the shop",
    skip: "Skip to content", nav_label: "Main", nav_shop: "Shop", nav_how: "How it works", nav_visit: "Visit us", signin: "Sign in",
    lang_label: "Language", tagline: "Second-hand boutique",
    kicker: "Pre-loved, one of a kind", h1: "Beautiful pieces, ready for their next story.",
    lead: "Designer leather, quality denim and vintage finds. Each piece is checked by hand, and there is only one of each.",
    cta: "Browse the collection", shop_title: "The collection", filter_label: "Filter by category", all: "All",
    piece: "piece", pieces: "pieces", vat: "Prices include VAT.", empty: "No pieces in this category right now.", more_shop: "More pieces in the shop", more_shop_link: "Opening hours", visit_p: "See the pieces up close and try them on in the shop.",
    how_title: "How it works",
    s1_t: "Find your piece", s1_p: "Every item is photographed as it is. Size, condition and price are on each card.",
    s2_t: "Come and see it", s2_p: "See the piece up close in the shop. The opening hours are below.",
    s3_t: "Try it on", s3_p: "Try it on in the shop, and if it is yours, take it home.",
    visit_title: "Visit the shop", directions: "Directions", new_tab: "(opens in a new tab)",
    contact_wa: "Message us on WhatsApp", call: "Call",
    foot_note: "Prices include VAT. Items are pre-owned and sold as described.", a11y_link: "Accessibility statement", admin_link: "Shop admin",
    close: "Close", menu: "Menu", photos: "Photos", photo_n: "Photo {n}", photo_of: "{name}, photo {n} of {total}",
    size: "Size", condition: "Condition", category: "Category", price_req: "Price in store", price_store: "Price in store", addr_req: "The address will be posted here.", sold: "Sold", reserved: "Reserved",
    ask_wa: "Ask about this item on WhatsApp", ask_call: "Call to ask about this item", one_piece: "One piece only. Prices include VAT.",
    wa_msg: "Hi, I'm interested in the {item}. Is it still available?", size_short: "size {s}",
    cat: { jackets: "Jackets & Coats", pants: "Pants & Jeans", tops: "Tops & Knitwear", dresses: "Dresses & Skirts", bags: "Bags", shoes: "Shoes", jewelry: "Jewelry & Watches" },
    cond: { "New with tags": "New with tags", New: "New", "Like new": "Like new", Excellent: "Excellent", "Very good": "Very good", Good: "Good", Vintage: "Vintage" },
    days: { "Sun – Thu": "Sun – Thu", Fri: "Fri", Sat: "Sat", Closed: "Closed" },
  },
  he: {
    motion_on: "תנועה: פועלת", motion_off: "תנועה: כבויה", door_hint: "גללו כדי להיכנס",
    rail_title: "כל פריט, אחד ויחיד", rail_hint: "גררו את המתלה או השתמשו בחיצים. בחרו פריט כדי לראות אותו מקרוב.", rail_label: "המתלה, {n} פריטים", zones_label: "פונים לקיר",
    zone: { rail: "מתלה", shoes: "נעליים", bags: "תיקים", jewelry: "תכשיטים ושעונים" }, scroll_prev: "להזיז את המתלה אחורה", scroll_next: "להזיז את המתלה קדימה",
    prev_piece: "הפריט הקודם", next_piece: "הפריט הבא", back_rail: "חזרה למתלה", one_kind: "פריט יחיד", ask_piece: "לשאול על הפריט", all_photos: "כל התמונות",
    piece_label: "{name}, {price}", focus_live: "{name}, {price}. פריט {i} מתוך {n}.", new_in: "חדש בחנות", new_n: "{n} פריטים", new_1: "פריט אחד", just_arrived: "הגיעו עכשיו, תמונות מהחנות",
    skip: "דילוג לתוכן", nav_label: "ראשי", nav_shop: "החנות", nav_how: "איך זה עובד", nav_visit: "בואו לבקר", signin: "כניסה",
    lang_label: "שפה", tagline: "בוטיק יד שנייה",
    kicker: "יד שנייה, פריט יחיד", h1: "פריטים יפים, מוכנים לסיפור הבא שלהם.",
    lead: "עור של מעצבים, ג׳ינס איכותי ומציאות וינטג׳. כל פריט נבדק ביד, ויש רק אחד מכל אחד.",
    cta: "לקולקציה", shop_title: "הקולקציה", filter_label: "סינון לפי קטגוריה", all: "הכול",
    piece: "פריט", pieces: "פריטים", vat: "המחירים כוללים מע״מ.", empty: "אין כרגע פריטים בקטגוריה הזאת.", more_shop: "עוד פריטים מחכים בחנות", more_shop_link: "שעות הפתיחה", visit_p: "רואים את הפריטים מקרוב ומודדים אותם בחנות.",
    how_title: "איך זה עובד",
    s1_t: "מוצאים פריט", s1_p: "כל פריט מצולם כמו שהוא. מידה, מצב ומחיר מופיעים בכל כרטיס.",
    s2_t: "באים לראות", s2_p: "רואים את הפריט מקרוב בחנות. שעות הפתיחה מופיעות למטה.",
    s3_t: "מודדים", s3_p: "מודדים בחנות, ואם הוא שלכם, לוקחים אותו הביתה.",
    visit_title: "בואו לחנות", directions: "הוראות הגעה", new_tab: "(נפתח בלשונית חדשה)",
    contact_wa: "הודעה בוואטסאפ", call: "התקשרו",
    foot_note: "המחירים כוללים מע״מ. הפריטים משומשים ונמכרים כפי שתוארו.", a11y_link: "הצהרת נגישות", admin_link: "ניהול החנות",
    close: "סגירה", menu: "תפריט", photos: "תמונות", photo_n: "תמונה {n}", photo_of: "{name}, תמונה {n} מתוך {total}",
    size: "מידה", condition: "מצב", category: "קטגוריה", price_req: "המחיר בחנות", price_store: "המחיר בחנות", addr_req: "הכתובת תפורסם כאן.", sold: "נמכר", reserved: "שמור",
    ask_wa: "לשאול על הפריט בוואטסאפ", ask_call: "להתקשר ולשאול על הפריט", one_piece: "פריט יחיד. המחירים כוללים מע״מ.",
    wa_msg: "היי, אני מתעניין/ת בפריט {item}. הוא עדיין זמין?", size_short: "מידה {s}",
    cat: { jackets: "ז׳קטים ומעילים", pants: "מכנסיים וג׳ינסים", tops: "חולצות וסריגים", dresses: "שמלות וחצאיות", bags: "תיקים", shoes: "נעליים", jewelry: "תכשיטים ושעונים" },
    cond: { "New with tags": "חדש עם תווית", New: "חדש", "Like new": "כמו חדש", Excellent: "מצב מצוין", "Very good": "מצב טוב מאוד", Good: "מצב טוב", Vintage: "וינטג׳" },
    days: { "Sun – Thu": "א׳ – ה׳", Fri: "ו׳", Sat: "שבת", Closed: "סגור" },
  },
  ru: {
    motion_on: "Анимация: вкл.", motion_off: "Анимация: выкл.", door_hint: "Прокрутите, чтобы войти",
    rail_title: "Каждая вещь — единственная", rail_hint: "Перетащите вешалку или нажмите на стрелки. Выберите вещь, чтобы рассмотреть её.", rail_label: "Вешалка, вещей: {n}", zones_label: "Повернуться к стене",
    zone: { rail: "Вешалка", shoes: "Обувь", bags: "Сумки", jewelry: "Украшения и часы" }, scroll_prev: "Сдвинуть вешалку назад", scroll_next: "Сдвинуть вешалку вперёд",
    prev_piece: "Предыдущая вещь", next_piece: "Следующая вещь", back_rail: "Назад к вешалке", one_kind: "В единственном экземпляре", ask_piece: "Спросить об этой вещи", all_photos: "Все фото",
    piece_label: "{name}, {price}", focus_live: "{name}, {price}. Вещь {i} из {n}.", new_in: "Новое", new_n: "Вещей: {n}", new_1: "1 вещь", just_arrived: "Только что прибыло, фото из магазина",
    skip: "Перейти к содержимому", nav_label: "Главное меню", nav_shop: "Магазин", nav_how: "Как это работает", nav_visit: "Адрес", signin: "Вход",
    lang_label: "Язык", tagline: "Бутик секонд-хенд",
    kicker: "С историей, в единственном экземпляре", h1: "Красивые вещи, готовые к новой истории.",
    lead: "Дизайнерская кожа, качественный деним и винтажные находки. Каждая вещь проверена вручную и есть только в одном экземпляре.",
    cta: "Смотреть коллекцию", shop_title: "Коллекция", filter_label: "Фильтр по категории", all: "Все",
    piece: "вещь", pieces: "вещей", vat: "Цены включают НДС.", empty: "Сейчас в этой категории нет вещей.", more_shop: "Ещё больше вещей в магазине", more_shop_link: "Часы работы", visit_p: "Посмотрите вещи вблизи и примерьте их в магазине.",
    how_title: "Как это работает",
    s1_t: "Найдите свою вещь", s1_p: "Каждая вещь сфотографирована как есть. Размер, состояние и цена указаны в карточке.",
    s2_t: "Приходите посмотреть", s2_p: "Посмотрите вещь вблизи в магазине. Часы работы указаны ниже.",
    s3_t: "Примерьте", s3_p: "Примерьте вещь в магазине и, если она ваша, заберите её домой.",
    visit_title: "Приходите в магазин", directions: "Как добраться", new_tab: "(откроется в новой вкладке)",
    contact_wa: "Написать в WhatsApp", call: "Позвонить",
    foot_note: "Цены включают НДС. Вещи были в употреблении и продаются в описанном состоянии.", a11y_link: "Заявление о доступности", admin_link: "Управление магазином",
    close: "Закрыть", menu: "Меню", photos: "Фото", photo_n: "Фото {n}", photo_of: "{name}, фото {n} из {total}",
    size: "Размер", condition: "Состояние", category: "Категория", price_req: "Цена в магазине", price_store: "Цена в магазине", addr_req: "Адрес будет опубликован здесь.", sold: "Продано", reserved: "Отложено",
    ask_wa: "Спросить об этой вещи в WhatsApp", ask_call: "Позвонить и спросить об этой вещи", one_piece: "Единственный экземпляр. Цены включают НДС.",
    wa_msg: "Здравствуйте, меня интересует {item}. Она ещё доступна?", size_short: "размер {s}",
    cat: { jackets: "Куртки и пальто", pants: "Брюки и джинсы", tops: "Топы и трикотаж", dresses: "Платья и юбки", bags: "Сумки", shoes: "Обувь", jewelry: "Украшения и часы" },
    cond: { "New with tags": "Новое с биркой", New: "Новое", "Like new": "Как новое", Excellent: "Отличное", "Very good": "Очень хорошее", Good: "Хорошее", Vintage: "Винтаж" },
    days: { "Sun – Thu": "Вс – Чт", Fri: "Пт", Sat: "Сб", Closed: "Закрыто" },
  },
  ar: {
    motion_on: "الحركة: تعمل", motion_off: "الحركة: متوقفة", door_hint: "مرّر للدخول",
    rail_title: "كل قطعة فريدة من نوعها", rail_hint: "اسحب الرف أو استخدم الأسهم. اختر قطعة لتراها عن قرب.", rail_label: "الرف، {n} قطع", zones_label: "التفت إلى الجدار",
    zone: { rail: "الرف", shoes: "أحذية", bags: "حقائب", jewelry: "مجوهرات وساعات" }, scroll_prev: "حرّك الرف للخلف", scroll_next: "حرّك الرف للأمام",
    prev_piece: "القطعة السابقة", next_piece: "القطعة التالية", back_rail: "العودة إلى الرف", one_kind: "قطعة فريدة", ask_piece: "اسأل عن هذه القطعة", all_photos: "كل الصور",
    piece_label: "{name}، {price}", focus_live: "{name}، {price}. القطعة {i} من {n}.", new_in: "وصل حديثًا", new_n: "{n} قطع", new_1: "قطعة واحدة", just_arrived: "وصلت للتو، صور من المتجر",
    skip: "تخطَّ إلى المحتوى", nav_label: "القائمة الرئيسية", nav_shop: "المتجر", nav_how: "كيف يعمل", nav_visit: "زورونا", signin: "دخول",
    lang_label: "اللغة", tagline: "بوتيك ملابس مستعملة",
    kicker: "مستعمل بعناية، قطعة واحدة فقط", h1: "قطع جميلة، جاهزة لقصتها التالية.",
    lead: "جلد من مصممين، جينز عالي الجودة وقطع فينتاج. كل قطعة فُحصت يدويًا، ولا يوجد منها إلا واحدة.",
    cta: "تصفّح المجموعة", shop_title: "المجموعة", filter_label: "التصفية حسب الفئة", all: "الكل",
    piece: "قطعة", pieces: "قطع", vat: "الأسعار تشمل ضريبة القيمة المضافة.", empty: "لا توجد قطع في هذه الفئة حاليًا.", more_shop: "المزيد من القطع في المتجر", more_shop_link: "ساعات العمل", visit_p: "شاهدوا القطع عن قرب وجرّبوها في المتجر.",
    how_title: "كيف يعمل",
    s1_t: "اختاروا قطعتكم", s1_p: "كل قطعة مصوّرة كما هي. المقاس والحالة والسعر مذكورة في كل بطاقة.",
    s2_t: "تعالوا لرؤيتها", s2_p: "شاهدوا القطعة عن قرب في المتجر. ساعات العمل مذكورة أدناه.",
    s3_t: "جرّبوها", s3_p: "جرّبوها في المتجر، وإن أعجبتكم خذوها إلى البيت.",
    visit_title: "زوروا المتجر", directions: "الاتجاهات", new_tab: "(يُفتح في علامة تبويب جديدة)",
    contact_wa: "راسلونا عبر واتساب", call: "اتصلوا",
    foot_note: "الأسعار تشمل ضريبة القيمة المضافة. القطع مستعملة وتُباع كما هو موصوف.", a11y_link: "بيان إمكانية الوصول", admin_link: "إدارة المتجر",
    close: "إغلاق", menu: "القائمة", photos: "الصور", photo_n: "صورة {n}", photo_of: "{name}، صورة {n} من {total}",
    size: "المقاس", condition: "الحالة", category: "الفئة", price_req: "السعر في المتجر", price_store: "السعر في المتجر", addr_req: "سيُنشر العنوان هنا.", sold: "بيعت", reserved: "محجوزة",
    ask_wa: "اسأل عن هذه القطعة عبر واتساب", ask_call: "اتصل واسأل عن هذه القطعة", one_piece: "قطعة واحدة فقط. الأسعار تشمل ضريبة القيمة المضافة.",
    wa_msg: "مرحبًا، أنا مهتم/ة بـ {item}. هل ما زالت متوفرة؟", size_short: "مقاس {s}",
    cat: { jackets: "جاكيتات ومعاطف", pants: "بناطيل وجينز", tops: "بلوزات وتريكو", dresses: "فساتين وتنانير", bags: "حقائب", shoes: "أحذية", jewelry: "مجوهرات وساعات" },
    cond: { "New with tags": "جديد مع البطاقة", New: "جديد", "Like new": "كالجديد", Excellent: "ممتازة", "Very good": "جيدة جدًا", Good: "جيدة", Vintage: "فينتاج" },
    days: { "Sun – Thu": "الأحد – الخميس", Fri: "الجمعة", Sat: "السبت", Closed: "مغلق" },
  },
};

(function () {
  const q = new URLSearchParams(location.search).get("lang");
  let saved = null; try { saved = localStorage.getItem("siteLang"); } catch {}
  const pick = [q, saved, (window.BRAND && window.BRAND.lang) || "en"].find((l) => l && window.I18N[l]);
  window.LANG = pick;
  window.t = (key, vars) => {
    const v = key.split(".").reduce((o, k) => (o ? o[k] : undefined), window.I18N[window.LANG]) ??
      key.split(".").reduce((o, k) => (o ? o[k] : undefined), window.I18N.en) ?? key;
    return typeof v === "string" && vars ? v.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "") : v;
  };
  window.setLang = (l) => {
    try { localStorage.setItem("siteLang", l); } catch {}
    const u = new URL(location.href); u.searchParams.delete("lang");
    location.replace(u.toString());
  };
  // apply text: data-t (text), data-ta="attr:key;attr:key"
  window.applyI18n = (root = document) => {
    document.documentElement.lang = window.LANG;
    document.documentElement.dir = window.RTL.includes(window.LANG) ? "rtl" : "ltr";
    root.querySelectorAll("[data-t]").forEach((el) => (el.textContent = window.t(el.dataset.t)));
    root.querySelectorAll("[data-ta]").forEach((el) => el.dataset.ta.split(";").forEach((p) => { const [a, k] = p.split(":"); el.setAttribute(a, window.t(k)); }));
    const sel = document.getElementById("langSel");
    if (sel && !sel.options.length) {
      sel.innerHTML = Object.entries(window.LANGS).map(([k, v]) => `<option value="${k}" lang="${k}">${v}</option>`).join("");
      sel.onchange = () => window.setLang(sel.value);
    }
    if (sel) sel.value = window.LANG;
  };
})();
