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
