-- Famous food, opening hours, entry fees and photos for each spot.
-- Run after 16_site_details.sql. Safe to run more than once.

begin;

-- famous_food holds one food on each line, such as "Seven-layer tea: sold at the tea stalls".
alter table public.destinations add column if not exists famous_food text check (char_length(famous_food) <= 2000);
alter table public.attractions add column if not exists famous_food text check (char_length(famous_food) <= 2000);
alter table public.attractions add column if not exists opening_hours text check (char_length(opening_hours) <= 160);
alter table public.attractions add column if not exists entry_fee text check (char_length(entry_fee) <= 160);

-- An official photo can show one spot of the destination.
alter table public.destination_images add column if not exists attraction_id bigint references public.attractions (id) on delete set null;
create index if not exists destination_images_attraction_idx on public.destination_images (attraction_id);

-- Starting text, from general knowledge. Only fills in places that have no food yet, so check it in the admin panel.
update public.destinations d set famous_food = v.food
from (values
  ('coxs-bazar', E'Dried fish (shutki)\nFried sea fish and prawns'),
  ('saint-martins-island', E'Green coconut\nFresh fried sea fish'),
  ('sajek-valley', E'Bamboo chicken: cooked inside a piece of bamboo'),
  ('bandarban', E'Bamboo chicken: cooked inside a piece of bamboo\nMundi: rice noodles of the hill communities'),
  ('rangamati', E'Kaptai Lake fish\nBamboo chicken: cooked inside a piece of bamboo'),
  ('jaflong', E'Beef with satkora: a sour citrus fruit of Sylhet'),
  ('ratargul-swamp-forest', E'Beef with satkora: a sour citrus fruit of Sylhet'),
  ('sreemangal', E'Seven-layer tea\nFresh local tea'),
  ('tanguar-haor', E'Fresh fish from the haor'),
  ('sundarbans', E'Sundarbans honey\nMeat with chui jhal: a hot, spicy vine of the Khulna region'),
  ('sixty-dome-mosque', E'Meat with chui jhal: a hot, spicy vine of the Khulna region'),
  ('lalbagh-fort', E'Old Dhaka biryani\nBakarkhani: a crisp, layered bread'),
  ('ahsan-manzil', E'Old Dhaka biryani\nBakarkhani: a crisp, layered bread'),
  ('mahasthangarh', E'Bogura doi: sweet yoghurt'),
  ('puthia', E'Rajshahi mangoes: in summer'),
  ('kantajew-temple', E'Dinajpur lychees: in early summer'),
  ('kuakata', E'Fried sea fish and crab'),
  ('bhimruli-floating-market', E'Guavas: in the monsoon season'),
  ('birishiri', E'Balish mishti: a large, pillow-shaped sweet of Netrokona')
) as v (slug, food)
where d.famous_food is null and (d.slug = v.slug or d.slug like v.slug || '-%');

commit;

-- Makes the new columns available to the website immediately.
notify pgrst, 'reload schema';

select 'Spot details are ready' as result;
