// Everything brand-specific lives here. Shop name approved by the owner (2026-12-13); address/phone still placeholders
// until the owner confirms which details may be public.
// The admin's "Site settings" (simioni_yad2.settings) override name / phone / whatsapp / address / hours.
window.BRAND = {
  id: "simioni-yad2",
  schema: "simioni_yad2",
  bucket: "simioni-yad2",
  name: "SIMIONI",
  tagline: "Second-hand boutique",
  phone: "03-000-0000",
  whatsapp: "",               // digits with country code, e.g. 972501234567; empty = the "ask" button calls the phone
  address: "1 Example St, Tel Aviv",
  hours: [["Sun – Thu", "10:00 – 19:00"], ["Fri", "09:00 – 14:00"], ["Sat", "Closed"]],
  bg: "#F4F1EC",              // the studio backdrop every product photo is placed on
};
