// "LumOU DB" (Supabase). The anon key is public by design; writes are blocked by RLS except for LumOriUriya@gmail.com.
window.DB = {
  url: "https://hjlxuihsfsmnypzvrpwr.supabase.co",
  key: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhqbHh1aWhzZnNtbnlwenZycHdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzMTUwMjMsImV4cCI6MjExMTg5MTAyM30.Y1mDdNGX3MtqXDED7kO2zLrP9juIHU2zxB2YaG1a4V4",
};

window.CATEGORIES = {
  jackets: "Jackets & Coats",
  pants: "Pants & Jeans",
  tops: "Tops & Knitwear",
  dresses: "Dresses & Skirts",
  bags: "Bags & Shoes",
  jewelry: "Jewelry & Watches",
};
window.CONDITIONS = ["New with tags", "New", "Like new", "Excellent", "Very good", "Good", "Vintage"];

// Built-in catalog: shown until the products table exists in the DB (and if the DB cannot be reached).
// Photos: the shop's own, background replaced in the browser by bgremove.js; the items themselves are untouched.
window.PRODUCTS = [
  {
    id: 1, sort: 1, category: "jackets", brand: "Virmani", name: "Suede Leather Jacket",
    size: "S", condition: "Excellent", price: 950, status: "available",
    desc: "Soft suede leather in mint green.\nUnlined.\nThree-button front, two patch pockets, three-quarter sleeves with turned cuffs.",
    images: ["img/products/1-1.webp", "img/products/1-2.webp", "img/products/1-3.webp"],
  },
  {
    id: 2, sort: 2, category: "jewelry", brand: "Gucci", name: "Vintage Mechanical Bangle Watch",
    size: "", condition: "Vintage", price: 3500, status: "available",
    desc: "A vintage mechanical watch from the 1960s.\nSterling silver 925.\nThe bracelet is sculpted as bamboo, inlaid with cobalt-blue enamel.",
    images: ["img/products/2-1.webp", "img/products/2-2.webp"],
  },
  {
    id: 3, sort: 3, category: "jackets", brand: "", name: "Belted Leather Jacket",
    size: "", condition: "", price: null, status: "available",
    desc: "Deep teal leather, asymmetric zip, belted waist and zip pockets.",
    images: ["img/products/3-1.webp"],
  },
];

// Catalog translations by product id: [name, description]. Items added later in the admin show in English
// (marked lang="en") until translated. Russian and Arabic need a native-speaker pass before a real launch.
window.PRODUCT_TR = {
  he: {
    1: ["ז׳קט עור זמש", "עור זמש רך בירוק מנטה.\nללא בטנה.\nשלושה כפתורים, שני כיסים מודבקים, שרוולי שלושה רבעים עם קיפול."],
    2: ["שעון צמיד וינטג׳ מכאני", "שעון מכאני וינטג׳ משנות ה-60 של המאה ה-20.\nכסף סטרלינג 925.\nהרצועה מפוסלת כבמבוק, עם אמייל בכחול קובלט."],
    3: ["ז׳קט עור עם חגורה", "עור בגוון טורקיז עמוק, רוכסן אלכסוני, חגורה במותן וכיסים עם רוכסן."],
  },
  ru: {
    1: ["Замшевый жакет", "Мягкая замша мятного цвета.\nБез подкладки.\nТри пуговицы, два накладных кармана, рукава три четверти с отворотами."],
    2: ["Винтажные механические часы-браслет", "Винтажные механические часы 1960-х годов.\nСтерлинговое серебро 925.\nБраслет в форме бамбука с эмалью цвета кобальта."],
    3: ["Кожаная куртка с поясом", "Кожа глубокого бирюзового цвета, косая молния, пояс на талии и карманы на молнии."],
  },
  ar: {
    1: ["جاكيت جلد شمواه", "جلد شمواه ناعم بلون أخضر نعناعي.\nبدون بطانة.\nثلاثة أزرار، جيبان خارجيان، أكمام ثلاثة أرباع مع ثنية."],
    2: ["ساعة سوار ميكانيكية فينتاج", "ساعة ميكانيكية فينتاج من ستينيات القرن العشرين.\nفضة إسترلينية 925.\nالسوار منحوت على شكل خيزران مع مينا بلون الكوبالت."],
    3: ["جاكيت جلد مع حزام", "جلد بلون فيروزي داكن، سحّاب مائل، حزام عند الخصر وجيوب بسحّاب."],
  },
};
