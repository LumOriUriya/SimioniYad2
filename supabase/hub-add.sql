-- Add SIMIONI to the LumOU Hub landing page (lumou_hub.sites). Safe to re-run.
insert into lumou_hub.sites (id, sort, grp, title, subtitle, url, admin_url, image, image_fit, status) values
  ('simioni-yad2', 60, 'חנויות', 'SIMIONI יד 2', 'בוטיק יד 2 באנגלית · ניקוי רקע אוטומטי לתמונות בניהול',
     'https://lumoriuriya.github.io/SimioniYad2/',
     'https://lumoriuriya.github.io/SimioniYad2/admin.html',
     'https://lumoriuriya.github.io/SimioniYad2/img/products/1-1.webp', 'cover', 'POC')
on conflict (id) do update set
  sort = excluded.sort, grp = excluded.grp, title = excluded.title, subtitle = excluded.subtitle,
  url = excluded.url, admin_url = excluded.admin_url, image = excluded.image,
  image_fit = excluded.image_fit, status = excluded.status;
