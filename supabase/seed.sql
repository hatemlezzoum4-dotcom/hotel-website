-- =============================================================================
-- Hôtel El Sahel — initial editable content
-- Prices are HISTORICAL REFERENCE VALUES (price_verified = false). The website
-- labels them "indicative – to be confirmed" until an admin verifies them.
-- No amenities, room counts, ratings, history, reviews or dishes are invented:
-- those fields start empty and are filled in from the dashboard.
-- =============================================================================

insert into public.rooms (slug, category, name, short_description, description, capacity,
  price_per_night, currency, price_verified, breakfast_included, breakfast_info, sort_order)
values
('chambre-single', 'single',
  '{"fr":"Chambre Single","ar":"غرفة فردية","en":"Single Room"}',
  '{"fr":"Une chambre individuelle pour un séjour au calme à Douéra.","ar":"غرفة فردية لإقامة هادئة في الدويرة.","en":"A single room for a quiet stay in Douéra."}',
  '{"fr":"Description détaillée à compléter par l’hôtel depuis le tableau de bord.","ar":"الوصف المفصل يُستكمل من طرف الفندق عبر لوحة التحكم.","en":"Detailed description to be completed by the hotel from the dashboard."}',
  1, 4500, 'DZD', false, true,
  '{"fr":"Petit-déjeuner annoncé comme inclus (à confirmer).","ar":"الفطور معلن عنه كمشمول (يُرجى التأكيد).","en":"Breakfast advertised as included (to be confirmed)."}',
  1),
('chambre-double', 'double',
  '{"fr":"Chambre Double","ar":"غرفة مزدوجة","en":"Double Room"}',
  '{"fr":"Une chambre pour deux personnes, pensée pour le confort et le repos.","ar":"غرفة لشخصين، مصممة للراحة والاسترخاء.","en":"A room for two, designed for comfort and rest."}',
  '{"fr":"Description détaillée à compléter par l’hôtel depuis le tableau de bord.","ar":"الوصف المفصل يُستكمل من طرف الفندق عبر لوحة التحكم.","en":"Detailed description to be completed by the hotel from the dashboard."}',
  2, 7000, 'DZD', false, true,
  '{"fr":"Petit-déjeuner annoncé comme inclus (à confirmer).","ar":"الفطور معلن عنه كمشمول (يُرجى التأكيد).","en":"Breakfast advertised as included (to be confirmed)."}',
  2);

insert into public.menu_categories (slug, name, sort_order) values
('dejeuner', '{"fr":"Déjeuner","ar":"الغداء","en":"Lunch"}', 1),
('diner',    '{"fr":"Dîner","ar":"العشاء","en":"Dinner"}', 2);

insert into public.gallery_categories (slug, name, sort_order) values
('exterieur',   '{"fr":"Extérieur","ar":"الواجهة","en":"Exterior"}', 1),
('reception',   '{"fr":"Réception","ar":"الاستقبال","en":"Reception"}', 2),
('chambres',    '{"fr":"Chambres","ar":"الغرف","en":"Rooms"}', 3),
('restaurant',  '{"fr":"Restaurant","ar":"المطعم","en":"Restaurant"}', 4),
('cuisine',     '{"fr":"Cuisine","ar":"الأطباق","en":"Food"}', 5),
('equipements', '{"fr":"Équipements","ar":"المرافق","en":"Facilities"}', 6);

insert into public.hotel_settings (key, value, is_public) values
('hotel', '{
  "name": "Hôtel El Sahel",
  "name_ar": "فندق الساحل",
  "address": {"fr":"01 Rue Mohamed Lazzouni, Douéra, Algérie","ar":"01 شارع محمد لزوني، الدويرة، الجزائر","en":"01 Rue Mohamed Lazzouni, Douéra, Algeria"},
  "phone": "+21323144640",
  "phone_display": "023 14 46 40",
  "email": "elsahelhotel@gmail.com",
  "whatsapp": "",
  "contact_verified": false,
  "maps_query": "Hôtel El Sahel, 01 Rue Mohamed Lazzouni, Douéra, Algérie",
  "opening_info": {"fr":"","ar":"","en":""},
  "classification": ""
}', true),
('social', '{"facebook":"","instagram":"","tiktok":"","tripadvisor":""}', true),
('home', '{
  "hero_title": {"fr":"L’élégance de l’hospitalité à Douéra.","ar":"أناقة الضيافة في الدويرة.","en":"The elegance of hospitality in Douéra."},
  "hero_subtitle": {"fr":"Découvrez une expérience de confort et d’accueil au cœur de Douéra.","ar":"اكتشفوا تجربة من الراحة وحسن الاستقبال في قلب الدويرة.","en":"Discover an experience of comfort and welcome in the heart of Douéra."},
  "intro_title": {"fr":"Une adresse d’accueil à Douéra","ar":"عنوان للضيافة في الدويرة","en":"A welcoming address in Douéra"},
  "intro_text": {"fr":"Hôtel El Sahel vous accueille au 01 Rue Mohamed Lazzouni, à Douéra. Chambres, restaurant et accueil : tout est pensé pour que votre séjour soit simple et reposant.","ar":"يرحب بكم فندق الساحل في 01 شارع محمد لزوني بالدويرة. الغرف والمطعم والاستقبال: كل شيء مهيأ لتكون إقامتكم بسيطة ومريحة.","en":"Hôtel El Sahel welcomes you at 01 Rue Mohamed Lazzouni, Douéra. Rooms, restaurant and reception: everything is designed to make your stay simple and restful."}
}', true),
('about', '{
  "welcome": {"fr":"Bienvenue à l’Hôtel El Sahel, à Douéra, dans la wilaya d’Alger.","ar":"مرحبا بكم في فندق الساحل بالدويرة، ولاية الجزائر.","en":"Welcome to Hôtel El Sahel in Douéra, in the province of Algiers."},
  "philosophy": {"fr":"Texte à rédiger par la direction : la vision et les valeurs de l’hôtel.","ar":"نص تحرره الإدارة: رؤية الفندق وقيمه.","en":"Text to be written by management: the hotel’s vision and values."},
  "hospitality": {"fr":"Texte à rédiger par la direction : l’accueil et le service.","ar":"نص تحرره الإدارة: الاستقبال والخدمة.","en":"Text to be written by management: welcome and service."},
  "comfort": {"fr":"Texte à rédiger par la direction : le confort des chambres.","ar":"نص تحرره الإدارة: راحة الغرف.","en":"Text to be written by management: room comfort."},
  "location": {"fr":"L’hôtel est situé 01 Rue Mohamed Lazzouni, à Douéra.","ar":"يقع الفندق في 01 شارع محمد لزوني بالدويرة.","en":"The hotel is located at 01 Rue Mohamed Lazzouni, Douéra."},
  "experience": {"fr":"Texte à rédiger par la direction : l’expérience des clients.","ar":"نص تحرره الإدارة: تجربة النزلاء.","en":"Text to be written by management: the guest experience."}
}', true),
('restaurant', '{
  "intro": {"fr":"Le restaurant de l’hôtel propose le déjeuner et le dîner.","ar":"يقدم مطعم الفندق وجبتي الغداء والعشاء.","en":"The hotel restaurant serves lunch and dinner."},
  "lunch_price": 1500,
  "dinner_price": 1500,
  "currency": "DZD",
  "prices_verified": false,
  "hours": {"fr":"","ar":"","en":""}
}', true),
('features', '{"items":[
  {"id":"restaurant","icon":"restaurant","label":{"fr":"Restaurant sur place","ar":"مطعم داخل الفندق","en":"On-site restaurant"},"verified":true},
  {"id":"breakfast","icon":"breakfast","label":{"fr":"Petit-déjeuner inclus","ar":"الفطور مشمول","en":"Breakfast included"},"verified":false}
]}', true),
('booking', '{"enabled":true,"max_guests":10,"max_rooms":5,"max_nights":30,"response_time":{"fr":"","ar":"","en":""}}', true),
('languages', '{"enabled":["fr","ar","en"],"default":"fr"}', true),
('notifications', '{"email_enabled":true,"email_recipients":[],"webhook_enabled":false}', false);
