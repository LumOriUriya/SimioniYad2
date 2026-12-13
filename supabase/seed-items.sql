-- SIMIONI: translation columns + the first 3 items (with their cleaned photos) next to the items added in the admin.
-- Safe to re-run: an item is added only if no item with the same name exists.
alter table simioni_yad2.products add column if not exists name_he text not null default '';
alter table simioni_yad2.products add column if not exists name_ru text not null default '';
alter table simioni_yad2.products add column if not exists name_ar text not null default '';
alter table simioni_yad2.products add column if not exists desc_he text not null default '';
alter table simioni_yad2.products add column if not exists desc_ru text not null default '';
alter table simioni_yad2.products add column if not exists desc_ar text not null default '';

insert into simioni_yad2.products (name, brand, category, size, condition, price, "desc", images, sort, name_he, name_ru, name_ar, desc_he, desc_ru, desc_ar)
select * from (values
  ($q$Suede Leather Jacket$q$, $q$Virmani$q$, $q$jackets$q$, $q$S$q$, $q$Excellent$q$, 950, $q$Soft suede leather in mint green.
Unlined.
Three-button front, two patch pockets, three-quarter sleeves with turned cuffs.$q$, array[$q$https://lumoriuriya.github.io/SimioniYad2/img/products/1-1.webp$q$,$q$https://lumoriuriya.github.io/SimioniYad2/img/products/1-2.webp$q$,$q$https://lumoriuriya.github.io/SimioniYad2/img/products/1-3.webp$q$], 10, $q$ז׳קט עור זמש$q$, $q$Замшевый жакет$q$, $q$جاكيت جلد شمواه$q$, $q$עור זמש רך בירוק מנטה.
ללא בטנה.
שלושה כפתורים, שני כיסים מודבקים, שרוולי שלושה רבעים עם קיפול.$q$, $q$Мягкая замша мятного цвета.
Без подкладки.
Три пуговицы, два накладных кармана, рукава три четверти с отворотами.$q$, $q$جلد شمواه ناعم بلون أخضر نعناعي.
بدون بطانة.
ثلاثة أزرار، جيبان خارجيان، أكمام ثلاثة أرباع مع ثنية.$q$),
  ($q$Vintage Mechanical Bangle Watch$q$, $q$Gucci$q$, $q$jewelry$q$, $q$$q$, $q$Vintage$q$, 3500, $q$A vintage mechanical watch from the 1960s.
Sterling silver 925.
The bracelet is sculpted as bamboo, inlaid with cobalt-blue enamel.$q$, array[$q$https://lumoriuriya.github.io/SimioniYad2/img/products/2-1.webp$q$,$q$https://lumoriuriya.github.io/SimioniYad2/img/products/2-2.webp$q$], 11, $q$שעון צמיד וינטג׳ מכאני$q$, $q$Винтажные механические часы-браслет$q$, $q$ساعة سوار ميكانيكية فينتاج$q$, $q$שעון מכאני וינטג׳ משנות ה-60 של המאה ה-20.
כסף סטרלינג 925.
הרצועה מפוסלת כבמבוק, עם אמייל בכחול קובלט.$q$, $q$Винтажные механические часы 1960-х годов.
Стерлинговое серебро 925.
Браслет в форме бамбука с эмалью цвета кобальта.$q$, $q$ساعة ميكانيكية فينتاج من ستينيات القرن العشرين.
فضة إسترلينية 925.
السوار منحوت على شكل خيزران مع مينا بلون الكوبالت.$q$),
  ($q$Belted Leather Jacket$q$, $q$$q$, $q$jackets$q$, $q$$q$, $q$$q$, null, $q$Deep teal leather, asymmetric zip, belted waist and zip pockets.$q$, array[$q$https://lumoriuriya.github.io/SimioniYad2/img/products/3-1.webp$q$], 12, $q$ז׳קט עור עם חגורה$q$, $q$Кожаная куртка с поясом$q$, $q$جاكيت جلد مع حزام$q$, $q$עור בגוון טורקיז עמוק, רוכסן אלכסוני, חגורה במותן וכיסים עם רוכסן.$q$, $q$Кожа глубокого бирюзового цвета, косая молния, пояс на талии и карманы на молнии.$q$, $q$جلد بلون فيروزي داكن، سحّاب مائل، حزام عند الخصر وجيوب بسحّاب.$q$)
) v(name, brand, category, size, condition, price, "desc", images, sort, name_he, name_ru, name_ar, desc_he, desc_ru, desc_ar)
where not exists (select 1 from simioni_yad2.products p where p.name = v.name);

notify pgrst, 'reload schema';
select id, name, price, array_length(images, 1) as photos from simioni_yad2.products order by sort, id;
