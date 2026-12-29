-- Why visit: short reasons to choose each place.
-- Run after 22_spot_descriptions.sql. Safe to run more than once. It deletes nothing.

begin;

-- One reason on each line: a short title, a colon, then one sentence.
alter table public.destinations add column if not exists why_visit text check (char_length(why_visit) <= 2000);

-- First texts. Only fills places without reasons, so your own texts stay.
update public.destinations d
set why_visit = v.why_visit
from (values
  ('abua-para', $t$Village life in the hills: See the simple, slow life of a small village in Bandarban.
A quiet break: Leave the noise of the city behind for a day or two.
Good for a trek with friends: The hills around it suit people who like to walk.$t$),
  ('ahsan-manzil', $t$The Pink Palace: One of the best-known buildings in Dhaka, right beside the Buriganga.
See how the Nawabs lived: The museum keeps their rooms, furniture and portraits.
A palace with a past: A tornado badly damaged it in 1888, and the family built it up again.
River life next door: Watch the big launches at Sadarghat, a short walk away.$t$),
  ('bandarban', $t$Clouds below you: Nilachal and Nilgiri are hilltop viewpoints known for their morning clouds.
A golden temple on a hill: Buddha Dhatu Jadi has wide views over the hills.
Many cultures in one district: The Marma and other communities live here, each with their own language and customs.
A beautiful drive: The road to Nilgiri winds through the hills for about 47 km.$t$),
  ('bhimruli-floating-market', $t$A market on the water: Farmers sell guavas straight from their boats.
Fresh from the orchard: Thousands of guava orchards grow along the canals around it.
A boat ride through it all: Hire a small boat and pass between the sellers.
Only for a short season: It is busiest in July and August, so it feels special.$t$),
  ('birishiri', $t$Blue-green water and white hills: The clay hills of Bijoypur look like nowhere else in the country.
A clear river from the hills: The Someshwari comes down from the Garo Hills of India.
Garo and Hajong culture: These communities have lived here for generations.$t$),
  ('coxs-bazar', $t$A beach that seems endless: It is often called the longest unbroken natural sea beach in the world.
Sunsets over the sea: Laboni Beach is an easy place to watch one.
More than one beach: Busy Sugandha and quiet, rocky Inani feel like two different trips.
Hills beside the sea: Himchari has a green hill and a small waterfall by the coast.$t$),
  ('gajni', $t$Forest and low hills: It lies at the foot of the Garo Hills, near the northern border.
Made for a picnic: There is a lake, a watchtower and plenty of shade.
Easy for families: It is a popular day trip from Sherpur.$t$),
  ('jaflong', $t$Hills, river and stones: A clear river runs over a bed of stones, with the hills of Meghalaya behind it.
A boat ride on the Piyain: See people collect stones along the river.
The edge of the country: At Zero Point you can look across to Dawki in India.
Khasi villages: Khasi families still live near the river.$t$),
  ('kantajew-temple', $t$Stories in clay: Terracotta panels cover the outer walls, with scenes from the Ramayana, the Mahabharata and daily life.
One of the finest of its kind: It is among the best examples of terracotta art in Bangladesh.
A temple that lost its towers: Its nine towers fell in the earthquake of 1897.
An old mosque nearby: Nayabad Mosque, from 1793, has terracotta of its own.$t$),
  ('kuakata', $t$Sunrise and sunset over the sea: You can see both from the same coast.
Quiet corners: Lebur Char and Gangamati have forest beside the beach.
Rakhine culture: Visit a village known for handwoven cloth and a large statue of the Buddha.$t$),
  ('lalbagh-fort', $t$A fort that was never finished: Work stopped after the governor's daughter, Pari Bibi, died.
A beautiful Mughal tomb: Pari Bibi's tomb is made of black stone and white marble.
Mughal Dhaka in one visit: The museum shows objects from that time.
Easy to combine: Other sights of Old Dhaka are close by.$t$),
  ('mahasthangarh', $t$The oldest city found in Bangladesh: People lived here more than 2,200 years ago.
Walk on ancient walls: The old city walls run for more than 1.5 km.
A legend in brick: Gokul Medh is linked to the story of Behula and Lakshindar.
Bogura yoghurt: Try the famous sweet yoghurt while you are nearby.$t$),
  ('paharpur-buddhist-vihara', $t$A World Heritage Site: UNESCO listed these ruins in 1985.
A huge old monastery: 177 rooms for monks surround a cross-shaped temple.
More than 1,000 years old: It was founded around the end of the 8th century.
Clay pictures: Look for the terracotta plaques around the base of the temple.$t$),
  ('puthia-temple-complex', $t$Many temples in one walk: Old Hindu temples stand close together around the lakes.
One of the largest Shiva temples in the country: It was built in 1823 beside the water.
Walls full of stories: Terracotta scenes cover the Govinda Temple on all four sides.
A royal palace too: Puthia Rajbari, with its tall columns, dates from 1895.$t$),
  ('rangamati-kaptai-lake', $t$A day on the water: Travel by boat between green hills on a very large lake.
The Hanging Bridge: The 335-foot footbridge is the best-known sight of the town.
A waterfall by boat: Shuvolong is best during or just after the rainy season.
Hill culture: Rajban Vihara is an important Buddhist monastery for the hill communities.$t$),
  ('ratargul-swamp-forest', $t$A forest you visit by boat: In the monsoon you glide between trees standing in the water.
A rare place: Freshwater swamp forests like this are hard to find.
Quiet nature: Small boats and still water make it a calm trip.
Two places in one: In the dry season you can walk where the boats float in the monsoon.$t$),
  ('saint-martins-island', $t$A real island trip: It is a small island in the far south, with coral around it.
Sunset on West Beach: The long western beach is the best side to watch it.
The coconut island: That is what its local name, Narikel Jinjira, means.$t$),
  ('sajek-valley', $t$Wake up above the clouds: Mornings here are known for clouds filling the valley.
The view from Konglak: A short, steep walk leads to a village on top of the hill.
Stay in a hilltop village: Ruilui Para is about 1,800 feet high and has most of the cottages.
Many communities: Lushai, Tripura, Chakma and other people live in this area.$t$),
  ('sixty-dome-mosque', $t$81 domes, not 60: Count them yourself, 77 on the roof and 4 on the corner towers.
Part of a World Heritage Site: Bagerhat is known as the Historic Mosque City.
Almost 600 years old: Work on the mosque began in 1442.
Meet its builder: The tomb of Khan Jahan Ali stands beside a large pond nearby.$t$),
  ('sonargaon', $t$An old capital of Bengal: This was once a great river port.
A street frozen in time: Panam City is lined with the empty houses of rich merchants.
The home of fine cloth: The area was famous for muslin, and jamdani is still woven here.
An easy day trip: It is close to Dhaka, and the folk museum has a large park.$t$),
  ('sreemangal', $t$The tea capital: Low green hills covered with tea bushes surround the town.
Gibbons in the rainforest: Lawachara National Park is best known for its hoolock gibbons.
Winter birds: Thousands of them come to Baikka Beel between November and February.
Seven-layer tea: This colourful drink is said to come from Sreemangal.$t$),
  ('sundarbans', $t$The home of the Bengal tiger: You may not see one, but you will be in its forest.
Wildlife from the boat: Look for deer, monkeys, crocodiles and birds.
A World Heritage Site: UNESCO listed this mangrove forest in 1997.
Possible in a day: Karamjal, near Mongla, is the easiest part to visit.$t$),
  ('tajhat-palace', $t$A grand white palace: A wide staircase leads up to the front.
A museum inside: It has around 300 objects, including a black stone image of Vishnu.
From palace to court: Part of the High Court worked here from 1984 to 1991.
Green gardens: They are a good place to rest and take photos.$t$),
  ('tanguar-haor', $t$Sleep on the water: Houseboat trips are the favourite way to see this huge wetland.
Hills on the horizon: From the watchtower you can see the hills of Meghalaya.
A blue lake nearby: Niladri Lake fills an old limestone quarry.
Birds in winter: Water birds come here from far away.$t$),
  ('tetulia', $t$See Kanchenjunga from Bangladesh: On clear autumn days its snowy top may appear.
The far north: Banglabandha Zero Point is the northern border point of the country.
A river between two countries: From the bank of the Mahananda you look across to India.$t$),
  ('tomatungi', $t$Mountain views: This is a spot for people who love the hills of Bandarban.
Good for a trek with friends: Bring walking shoes and take your time.$t$),
  ('utmachora', $t$Stream, stones and hills: Water flows over scattered stones, with rows of hills behind.
Calmer than the famous spots: In late autumn the water is gentle and there are fewer visitors.
Easy to combine: Many people come here on the same trip as Sada Pathor in Bholaganj.$t$)
) as v (slug, why_visit)
where d.slug = v.slug and d.why_visit is null;

commit;

-- Makes the new column available to the website immediately.
notify pgrst, 'reload schema';

select count(*) || ' places have reasons to visit' as result from public.destinations where why_visit is not null;
