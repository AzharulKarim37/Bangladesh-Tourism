-- Starter data. Run after 01_schema.sql.
-- Safe to run again: existing rows are left unchanged.
-- Coordinates, costs and seasons are approximate: verify them before relying on them.

insert into public.categories (slug, name) values
  ('beach', 'Beaches & Islands'),
  ('hills', 'Hills & Valleys'),
  ('forest', 'Forests & Wildlife'),
  ('water', 'Rivers & Wetlands'),
  ('heritage', 'Historical & Archaeological'),
  ('religious', 'Religious Sites')
on conflict do nothing;

insert into public.destinations (
  category_id, slug, name, division, district, latitude, longitude, budget_level,
  daily_cost_bdt, best_season, summary, description, visiting_tips
)
select c.id, v.slug, v.name, v.division::public.division, v.district, v.latitude, v.longitude,
  v.budget_level::public.budget_level, v.daily_cost_bdt, v.best_season, v.summary,
  v.summary || ' Located in ' || v.district || ' District.', v.visiting_tips
from (values
  ('coxs-bazar', 'Cox''s Bazar', 'beach', 'chattogram', 'Cox''s Bazar', 21.4272, 92.0058, 'medium', 1500, 'November to March',
   'A very long natural sandy sea beach on the Bay of Bengal.',
   'Swim only in areas watched by lifeguards and follow the warning flags.'),
  ('saint-martins-island', 'Saint Martin''s Island', 'beach', 'chattogram', 'Cox''s Bazar', 20.627, 92.323, 'high', 2000, 'November to February',
   'A small coral-fringed island in the far south of the country.',
   'Visits are regulated and depend on the season. Check current government rules before booking.'),
  ('sajek-valley', 'Sajek Valley', 'hills', 'chattogram', 'Rangamati', 23.382, 92.2938, 'medium', 1500, 'July to December',
   'A hilltop valley known for its cloud views and indigenous villages.',
   'Usually reached through Khagrachhari. Carry ID and check current travel advice for the hill tracts.'),
  ('bandarban', 'Bandarban', 'hills', 'chattogram', 'Bandarban', 22.1953, 92.2184, 'medium', 1600, 'October to March',
   'A hill district with high peaks, waterfalls and diverse communities.',
   'Some areas need permission or a registered guide. Check restrictions before travelling.'),
  ('rangamati-kaptai-lake', 'Rangamati & Kaptai Lake', 'water', 'chattogram', 'Rangamati', 22.6533, 92.1789, 'medium', 1300, 'September to February',
   'A lakeside hill town built around the large Kaptai reservoir.',
   'Agree on the boat fare and stops before setting off, and wear a life jacket.'),
  ('jaflong', 'Jaflong', 'water', 'sylhet', 'Sylhet', 25.1634, 92.0175, 'low', 1000, 'June to November',
   'A stone-filled river at the foot of the Meghalaya hills.',
   'Do not cross the border markers, and be careful of strong currents in the rains.'),
  ('ratargul-swamp-forest', 'Ratargul Swamp Forest', 'forest', 'sylhet', 'Sylhet', 25.006, 91.925, 'low', 1000, 'July to October',
   'A freshwater swamp forest explored by small boat.',
   'Keep noise low, take litter back with you and watch for snakes on branches.'),
  ('sreemangal', 'Sreemangal', 'forest', 'sylhet', 'Moulvibazar', 24.3065, 91.7296, 'medium', 1300, 'October to March',
   'The centre of tea country, close to a rainforest national park.',
   'Visit Lawachara early in the morning for the best chance of seeing wildlife.'),
  ('tanguar-haor', 'Tanguar Haor', 'water', 'sylhet', 'Sunamganj', 25.15, 91.07, 'medium', 1500, 'July to October',
   'A vast protected wetland, popular for houseboat trips.',
   'Wear a life jacket and avoid travelling in storms. Winter is better for birdwatching.'),
  ('sundarbans', 'Sundarbans', 'forest', 'khulna', 'Khulna', 21.9497, 89.1833, 'high', 2500, 'November to February',
   'The mangrove forest that is home to the Bengal tiger.',
   'Go with a licensed operator who arranges forest permits and an armed guard.'),
  ('sixty-dome-mosque', 'Sixty Dome Mosque', 'religious', 'khulna', 'Bagerhat', 22.6745, 89.7418, 'low', 800, 'November to February',
   'A 15th-century mosque in the historic Mosque City of Bagerhat.',
   'Dress modestly and avoid prayer times when sightseeing.'),
  ('sonargaon', 'Sonargaon', 'heritage', 'dhaka', 'Narayanganj', 23.6475, 90.598, 'low', 800, 'October to March',
   'A former capital of Bengal with old merchant houses and a folk museum.',
   'An easy day trip from Dhaka. Check the weekly closing day first.'),
  ('lalbagh-fort', 'Lalbagh Fort', 'heritage', 'dhaka', 'Dhaka', 23.7189, 90.3881, 'low', 700, 'October to March',
   'An unfinished 17th-century Mughal fort in Old Dhaka.',
   'Combine it with other Old Dhaka sights. Check the weekly closing day first.'),
  ('ahsan-manzil', 'Ahsan Manzil', 'heritage', 'dhaka', 'Dhaka', 23.7086, 90.406, 'low', 700, 'October to March',
   'The pink riverside palace of the Nawabs of Dhaka.',
   'Allow extra time for Old Dhaka traffic.'),
  ('paharpur-buddhist-vihara', 'Paharpur Buddhist Vihara', 'heritage', 'rajshahi', 'Naogaon', 25.0311, 88.9769, 'low', 800, 'November to February',
   'The ruins of a great 8th-century Buddhist monastery.',
   'There is little shade, so bring water and a hat.'),
  ('mahasthangarh', 'Mahasthangarh', 'heritage', 'rajshahi', 'Bogura', 24.961, 89.343, 'low', 800, 'November to February',
   'One of the oldest known urban archaeological sites in Bangladesh.',
   'Try the well-known yoghurt of Bogura while you are nearby.'),
  ('puthia-temple-complex', 'Puthia Temple Complex', 'religious', 'rajshahi', 'Rajshahi', 24.362, 88.834, 'low', 700, 'November to February',
   'A cluster of historic Hindu temples around a former royal estate.',
   'Ask before photographing worshippers.'),
  ('kantajew-temple', 'Kantajew Temple', 'religious', 'rangpur', 'Dinajpur', 25.7905, 88.6667, 'low', 800, 'November to February',
   'An 18th-century temple covered in detailed terracotta panels.',
   'Do not touch the terracotta. Morning light is good for photographs.'),
  ('tajhat-palace', 'Tajhat Palace', 'heritage', 'rangpur', 'Rangpur', 25.725, 89.245, 'low', 700, 'November to February',
   'A grand former zamindar palace that now houses a museum.',
   'Check the weekly closing day before visiting.'),
  ('tetulia', 'Tetulia', 'hills', 'rangpur', 'Panchagarh', 26.49, 88.345, 'low', 900, 'October to November',
   'The northern tip of the country, with distant Kanchenjunga views on clear days.',
   'Mountain views depend on clear skies and are best soon after sunrise.'),
  ('kuakata', 'Kuakata', 'beach', 'barishal', 'Patuakhali', 21.8167, 90.12, 'medium', 1200, 'November to March',
   'A beach known for views of both sunrise and sunset over the sea.',
   'Check the weather and signal warnings before visiting in the monsoon.'),
  ('bhimruli-floating-market', 'Bhimruli Floating Market', 'water', 'barishal', 'Jhalokathi', 22.73, 90.18, 'low', 900, 'July to September',
   'A seasonal floating market where growers sell guavas from boats.',
   'Arrive in the morning during guava season, when trading is busiest.'),
  ('birishiri', 'Birishiri', 'hills', 'mymensingh', 'Netrokona', 25.125, 90.683, 'low', 900, 'October to March',
   'Coloured clay hills and a clear river near the Garo Hills.',
   'Roads can be rough, so allow extra travel time.'),
  ('gajni', 'Gajni', 'forest', 'mymensingh', 'Sherpur', 25.2, 90.1, 'low', 800, 'October to March',
   'A forested picnic area in the low hills near the northern border.',
   'Wild elephants sometimes enter the area. Follow local advice and leave before dark.')
) as v (slug, name, category, division, district, latitude, longitude, budget_level,
  daily_cost_bdt, best_season, summary, visiting_tips)
join public.categories c on c.slug = v.category
on conflict do nothing;

insert into public.tags (name) values
  ('adventure'),
  ('architecture'),
  ('beach'),
  ('birdwatching'),
  ('boating'),
  ('clouds'),
  ('culture'),
  ('family'),
  ('food'),
  ('forest'),
  ('hills'),
  ('history'),
  ('island'),
  ('lake'),
  ('mountain view'),
  ('photography'),
  ('religious'),
  ('river'),
  ('seafood'),
  ('swimming'),
  ('tea garden'),
  ('trekking'),
  ('waterfall'),
  ('wetland'),
  ('wildlife')
on conflict do nothing;

insert into public.destination_tags (destination_id, tag_id)
select d.id, t.id
from (values
  ('coxs-bazar', array['beach', 'swimming', 'family', 'seafood', 'photography']),
  ('saint-martins-island', array['beach', 'island', 'boating', 'seafood', 'photography']),
  ('sajek-valley', array['hills', 'clouds', 'adventure', 'photography', 'culture']),
  ('bandarban', array['hills', 'trekking', 'adventure', 'waterfall', 'culture']),
  ('rangamati-kaptai-lake', array['lake', 'boating', 'hills', 'culture', 'family']),
  ('jaflong', array['river', 'hills', 'boating', 'photography', 'family']),
  ('ratargul-swamp-forest', array['forest', 'boating', 'wildlife', 'photography']),
  ('sreemangal', array['tea garden', 'forest', 'wildlife', 'trekking', 'family']),
  ('tanguar-haor', array['wetland', 'boating', 'birdwatching', 'photography', 'adventure']),
  ('sundarbans', array['forest', 'wildlife', 'boating', 'adventure', 'photography']),
  ('sixty-dome-mosque', array['history', 'architecture', 'religious', 'family']),
  ('sonargaon', array['history', 'architecture', 'culture', 'family']),
  ('lalbagh-fort', array['history', 'architecture', 'photography', 'family']),
  ('ahsan-manzil', array['history', 'architecture', 'river', 'family']),
  ('paharpur-buddhist-vihara', array['history', 'architecture', 'religious', 'photography']),
  ('mahasthangarh', array['history', 'culture', 'family']),
  ('puthia-temple-complex', array['history', 'architecture', 'religious', 'photography']),
  ('kantajew-temple', array['history', 'architecture', 'religious', 'photography']),
  ('tajhat-palace', array['history', 'architecture', 'family']),
  ('tetulia', array['mountain view', 'tea garden', 'river', 'photography']),
  ('kuakata', array['beach', 'swimming', 'culture', 'seafood', 'photography']),
  ('bhimruli-floating-market', array['river', 'boating', 'culture', 'food', 'photography']),
  ('birishiri', array['hills', 'river', 'culture', 'photography']),
  ('gajni', array['forest', 'hills', 'family', 'wildlife'])
) as v (slug, tags)
join public.destinations d on d.slug = v.slug
join public.tags t on t.name = any (v.tags)
on conflict do nothing;

insert into public.attractions (destination_id, name)
select d.id, a.name
from (values
  ('coxs-bazar', array['Laboni Beach', 'Himchari', 'Inani Beach']),
  ('saint-martins-island', array['Chhera Dwip', 'West Beach']),
  ('sajek-valley', array['Konglak Hill', 'Ruilui Para']),
  ('bandarban', array['Nilgiri', 'Nilachal', 'Buddha Dhatu Jadi']),
  ('rangamati-kaptai-lake', array['Hanging Bridge', 'Shuvolong Waterfall', 'Rajban Vihara']),
  ('jaflong', array['Piyain River', 'Zero Point']),
  ('ratargul-swamp-forest', array['Forest boat route']),
  ('sreemangal', array['Lawachara National Park', 'Baikka Beel', 'Tea gardens']),
  ('tanguar-haor', array['Watchtower', 'Niladri Lake']),
  ('sundarbans', array['Karamjal', 'Kotka', 'Hiron Point']),
  ('sixty-dome-mosque', array['Tomb of Khan Jahan Ali', 'Bagerhat Museum']),
  ('sonargaon', array['Panam City', 'Folk Art and Crafts Museum']),
  ('lalbagh-fort', array['Tomb of Pari Bibi', 'Fort museum']),
  ('ahsan-manzil', array['Palace museum', 'Sadarghat riverfront']),
  ('paharpur-buddhist-vihara', array['Central temple', 'Site museum']),
  ('mahasthangarh', array['Citadel walls', 'Gokul Medh', 'Site museum']),
  ('puthia-temple-complex', array['Govinda Temple', 'Shiva Temple', 'Puthia Rajbari']),
  ('kantajew-temple', array['Terracotta panels', 'Nayabad Mosque']),
  ('tajhat-palace', array['Rangpur Museum', 'Palace gardens']),
  ('tetulia', array['Mahananda riverside', 'Banglabandha Zero Point']),
  ('kuakata', array['Gangamati', 'Lebur Char', 'Rakhine village']),
  ('bhimruli-floating-market', array['Guava orchards', 'Canal boat ride']),
  ('birishiri', array['Bijoypur China Clay Hills', 'Someshwari River']),
  ('gajni', array['Gajni Abakash Kendra'])
) as v (slug, attractions)
join public.destinations d on d.slug = v.slug
cross join unnest(v.attractions) as a (name)
on conflict do nothing;

-- Placeholder listings, not real businesses. Replace them with verified ones.
insert into public.accommodations (destination_id, name, type, price_per_night_bdt, description)
select d.id, x.label || ', ' || d.name, x.type::public.accommodation_type,
  x.share * case d.budget_level when 'low' then 1500 when 'medium' then 3000 else 5000 end,
  'Sample listing for development. Not a real business.'
from public.destinations d
cross join (values ('Sample Hotel', 'hotel', 1.0), ('Sample Guest House', 'guest_house', 0.6)) as x (label, type, share)
where d.slug in (
  'coxs-bazar',
  'saint-martins-island',
  'sajek-valley',
  'bandarban',
  'rangamati-kaptai-lake',
  'jaflong',
  'ratargul-swamp-forest',
  'sreemangal',
  'tanguar-haor',
  'sundarbans',
  'sixty-dome-mosque',
  'sonargaon',
  'lalbagh-fort',
  'ahsan-manzil',
  'paharpur-buddhist-vihara',
  'mahasthangarh',
  'puthia-temple-complex',
  'kantajew-temple',
  'tajhat-palace',
  'tetulia',
  'kuakata',
  'bhimruli-floating-market',
  'birishiri',
  'gajni'
)
on conflict do nothing;

insert into public.transport_options (destination_id, mode, operator, origin, departure_time, fare_bdt)
select d.id, x.mode::public.transport_mode, x.operator, 'Dhaka', x.departs::time, x.fare
from public.destinations d
cross join (values ('bus', 'Sample Bus Service', '08:00', 900), ('car', 'Sample Car Rental', null, 3000)) as x (mode, operator, departs, fare)
where d.slug in (
  'coxs-bazar',
  'saint-martins-island',
  'sajek-valley',
  'bandarban',
  'rangamati-kaptai-lake',
  'jaflong',
  'ratargul-swamp-forest',
  'sreemangal',
  'tanguar-haor',
  'sundarbans',
  'sixty-dome-mosque',
  'sonargaon',
  'lalbagh-fort',
  'ahsan-manzil',
  'paharpur-buddhist-vihara',
  'mahasthangarh',
  'puthia-temple-complex',
  'kantajew-temple',
  'tajhat-palace',
  'tetulia',
  'kuakata',
  'bhimruli-floating-market',
  'birishiri',
  'gajni'
)
on conflict do nothing;

insert into public.travel_tips (title, body) values
  ('Before you travel', 'Check the weather, book transport early around Eid and public holidays, and carry a photo ID.'),
  ('On the water', 'Wear a life jacket on every boat trip and do not board an overloaded vessel.'),
  ('Health', 'Drink bottled or purified water, carry your regular medicine and use mosquito repellent.')
on conflict do nothing;

insert into public.emergency_contacts (name, phone, note) values
  ('National Emergency Service', '999', 'Police, fire and ambulance'),
  ('Government Information Service', '333', 'Public information and services'),
  ('Violence Against Women and Children Helpline', '109', null)
on conflict do nothing;

select count(*) as destinations from public.destinations;
