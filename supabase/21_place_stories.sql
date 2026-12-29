-- The story of each place: its history, a local legend and interesting facts.
-- Run after 20_buses.sql. Safe to run more than once. It deletes nothing.

begin;

alter table public.destinations add column if not exists history text check (char_length(history) <= 6000);
alter table public.destinations add column if not exists legend text check (char_length(legend) <= 2000);
-- One fact on each line.
alter table public.destinations add column if not exists fun_facts text check (char_length(fun_facts) <= 2000);
-- One source on each line: a name, then its web address.
alter table public.destinations add column if not exists story_sources text check (char_length(story_sources) <= 2000);

-- First texts, written from the sources listed with each place. Only fills places without a story, so your own texts stay.
update public.destinations d
set history = v.history, legend = v.legend, fun_facts = v.fun_facts, story_sources = v.story_sources
from (values
  ('lalbagh-fort', $t$Prince Muhammad Azam, a son of the Mughal emperor Aurangzeb, began this fort in 1678 while he governed Bengal. He was called away before it was finished, and the next governor, Shaista Khan, took over the work.

Then Shaista Khan's daughter, Pari Bibi, died. He is said to have seen this as a sign of bad luck and stopped building. The fort was never completed, and her tomb is its finest building today.$t$,
    $t$Some people say that Pari Bibi was a princess from Assam who married Prince Azam. Banglapedia, however, says that Shaista Khan's own will proves she was his daughter.$t$,
    $t$The fort was first called Fort Aurangabad, after Emperor Aurangzeb.
Pari Bibi was engaged to Prince Azam, who began the fort.$t$,
    $t$Banglapedia: Lalbagh Fort https://en.banglapedia.org/index.php/Lalbagh_Fort
Banglapedia: Bibi Pari https://en.banglapedia.org/index.php/Bibi_Pari
Wikipedia: Lalbagh Fort https://en.wikipedia.org/wiki/Lalbagh_Fort$t$),
  ('ahsan-manzil', $t$French traders once had a trading post here beside the Buriganga. In 1830 Khwaja Alimullah bought it and made it his family's home. His son, Nawab Abdul Ghani, built the palace between 1859 and 1872 and named it after his own son, Ahsanullah.

A tornado badly damaged the palace on 7 April 1888, and the family rebuilt it. Since 1992 it has been a museum about the life of the Nawabs of Dhaka.$t$,
    null,
    $t$Ahsan Manzil means "the house of Ahsan".
The palace also survived damage from the earthquake of 1897.$t$,
    $t$Banglapedia: Ahsan Manzil https://en.banglapedia.org/index.php/Ahsan_Manzil
The Daily Star: A palace on the river https://www.thedailystar.net/in-focus/palace-the-river-ahsan-manzil-1598293$t$),
  ('sonargaon', $t$Sonargaon was a great river port and one of the old capitals of Bengal. In the 16th century it was a centre of power for Isa Khan, who led the Baro-Bhuyan, a group of local rulers who resisted the Mughals. He died in 1599.

The town was famous for muslin, a very fine cotton cloth made by its weavers. The old street of Panam Nagar, lined with empty merchant houses, still shows how rich the traders were. The Folk Art and Crafts Foundation was set up in 1975, and the artist Zainul Abedin is closely linked with its museum.$t$,
    null,
    $t$Jamdani, the patterned cloth still woven in this area, grew out of the muslin tradition.
Isa Khan's son, Musa Khan, took over from him in 1599.$t$,
    $t$Wikipedia: Sonargaon https://en.wikipedia.org/wiki/Sonargaon
Banglapedia: Sonargaon https://en.banglapedia.org/index.php/Sonargaon
The Financial Express: Panam Nagar https://thefinancialexpress.com.bd/lifestyle/others/sneaking-into-the-glorious-history-of-panam-nagar$t$),
  ('mahasthangarh', $t$Mahasthangarh is the earliest city found so far in Bangladesh. It was Pundranagara, a walled city that already existed in the 3rd century BCE. The proof is a small limestone slab with six lines of ancient Brahmi writing, found by a farmer in 1931.

The city became important again under the Pala and Sena kings, between the 8th and 12th centuries. Alexander Cunningham recognised the ruins as the lost Pundranagara in 1879.$t$,
    $t$The nearby mound of Gokul Medh is known as the bridal chamber of Behula and Lakhindar, the couple of a famous old Bengali poem. Lakhindar was the son of the merchant Chand Sadagar. Archaeologists found that the mound was really the base of a Buddhist shrine.$t$,
    $t$The city is more than 2,200 years old.
The writing on the slab is in Prakrit, an ancient language.$t$,
    $t$Wikipedia: Mahasthangarh https://en.wikipedia.org/wiki/Mahasthangarh
Banglapedia: Mahasthan https://en.banglapedia.org/index.php/Mahasthan
Wikipedia: Gokul Medh https://en.wikipedia.org/wiki/Gokul_Medh$t$),
  ('paharpur-buddhist-vihara', $t$This was Somapura Mahavihara, one of the great Buddhist monasteries of South Asia. A seal found here names its founder as Dharmapala, a Pala king who ruled around the end of the 8th century.

Monks came here to live and study until about the 12th century. The ruins became a UNESCO World Heritage Site in 1985.$t$,
    null,
    $t$Tibetan writers say that Dharmapala's successor, Devapala, built the monastery.
Ratnakara Shanti, a teacher of the famous scholar Atisha, was a senior monk here.$t$,
    $t$UNESCO: Ruins of the Buddhist Vihara at Paharpur https://whc.unesco.org/en/list/322/
Wikipedia: Somapura Mahavihara https://en.wikipedia.org/wiki/Somapura_Mahavihara$t$),
  ('kantajew-temple', $t$Maharaja Pran Nath of Dinajpur began this Hindu temple in the early 18th century. His adopted son, Ramnath, completed it in 1752. Its walls are covered with terracotta panels, and it is one of the finest examples of this art in Bangladesh.

The temple once had nine towers. They fell in the great earthquake of 1897 and were never rebuilt, although Maharaja Girijanath repaired the rest.$t$,
    null,
    $t$The style is called navaratna, which means "nine jewels", after the nine lost towers.$t$,
    $t$Banglapedia: Kantanagar Temple https://en.banglapedia.org/index.php/Kantanagar_Temple
Wikipedia: Kantajew Temple https://en.wikipedia.org/wiki/Kantajew_Temple$t$),
  ('puthia-temple-complex', $t$Puthia was the home of a wealthy royal family who built many temples around their lakes. Rani Bhubonmoyee Devi, the widow of Raja Jagat Narayan Roy, built the large Shiva Temple in 1823. The smaller Chhota Shiva temple is from 1804.

The palace, Puthia Rajbari, was built in 1895 for Rani Hemanta Kumari Devi. The Govinda Temple is covered with terracotta scenes and is dedicated to Krishna.$t$,
    null,
    $t$The Shiva Temple is said to be the largest Shiva temple in Bangladesh.
Hemanta Kumari is said to have built the palace in honour of her mother-in-law, Sarat Sundari Devi.$t$,
    $t$Wikipedia: Puthia Temple Complex https://en.wikipedia.org/wiki/Puthia_Temple_Complex
Wikipedia: Pancha Ratna Shiva Temple https://en.wikipedia.org/wiki/Pancha_Ratna_Shiva_Temple
The Daily Star: Lost in a city of temples https://www.thedailystar.net/news-detail-36213$t$),
  ('tajhat-palace', $t$The family that owned Tajhat goes back to Manna Lal Roy, a jeweller from Punjab who settled near Rangpur. The earlier house collapsed in the earthquake of 1897 and killed its owner, Gobinda Lal. Gopal Lal Roy built the present palace in the early 20th century, reportedly between 1908 and 1917.

From 1984 to 1991 the palace was used as a branch of the High Court. It became a protected monument in 1995, and Rangpur Museum moved in around 2005.$t$,
    $t$People say the name comes from a beautiful jewelled "taj", or crown. Some connect it with Manna Lal Roy, the jeweller, and others with Gopal Lal Roy.$t$,
    $t$Judges once worked in the rooms where the museum is now.$t$,
    $t$The Daily Star: The white marvel of Rangpur https://www.thedailystar.net/star-weekend/heritage/the-white-marvel-rangpur-1240588
The Financial Express: Tajhat Zamindar Bari https://thefinancialexpress.com.bd/national/country/tajhat-zamindar-bari-a-tourist-attraction-in-rangpur
Wikipedia: Tajhat Palace https://en.wikipedia.org/wiki/Tajhat_Palace$t$),
  ('sixty-dome-mosque', $t$Khan Jahan Ali, a Muslim saint and governor, built a whole city here near the edge of the Sundarbans in the 15th century. The Sixty Dome Mosque was its largest building. Work began in 1442 and ended in 1459, the year he died.

Bagerhat is now a UNESCO World Heritage Site, known as the Historic Mosque City. His tomb stands beside a large pond a short way from the mosque.$t$,
    $t$People say that Khan Jahan Ali came to Bengal riding on the backs of two crocodiles. The crocodiles of the pond at his tomb were believed to be their descendants, and two famous ones were named Kala Pahar and Dhala Pahar.$t$,
    $t$The mosque does not have sixty domes. It has 77 on the roof and 4 on the corner towers, which makes 81.
The name may come from its 60 pillars.$t$,
    $t$Wikipedia: Sixty Dome Mosque https://en.wikipedia.org/wiki/Sixty_Dome_Mosque
Dhaka Tribune: The mosque of the sixty domes https://archive.dhakatribune.com/feature/2019/05/12/the-mosque-of-the-sixty-domes
Dhaka Tribune: Where the crocodile is a symbol of faith https://www.dhakatribune.com/bangladesh/nation/328897/where-crocodile-is-a-symbol-of-faith$t$),
  ('coxs-bazar', $t$The town is named after Captain Hiram Cox, an officer of the British East India Company. At the end of the 18th century, thousands of people fled here from Arakan, in today's Myanmar. Cox was sent to help them settle.

He died in 1799, before the work was finished. A market was named after him, and "Cox's Bazar" means "Cox's market".$t$,
    null,
    $t$An older name was Panowa, which means "yellow flower". Another was Palongkee.
The beach is often called the longest unbroken natural sea beach in the world.$t$,
    $t$Wikipedia: Cox's Bazar https://en.wikipedia.org/wiki/Cox%27s_Bazar
Dhaka Tribune: The legacy of Hiram Cox https://www.dhakatribune.com/amp/opinion/heritage/121097/the-legacy-of-hiram-cox$t$),
  ('saint-martins-island', $t$Around 5,000 years ago the island was probably part of the Teknaf peninsula. Later the land between them sank below the sea. Arab merchants are said to have been among the first people to stop here, and they called it Jazira, "the island".

People later called it Narikel Jinjira, "coconut island". The name Saint Martin came in British times, and sources do not agree whether it honours a saint or an official named Martin.$t$,
    null,
    $t$Another local name is Daruchini Dwip, "cinnamon island".
At high tide the sea separates Chhera Dwip from the main island.$t$,
    $t$Banglapedia: St Martin's Island https://en.banglapedia.org/index.php/St_Martin's_Island
Wikipedia: Saint Martin's Island https://en.wikipedia.org/wiki/Saint_Martin%27s_Island$t$),
  ('kuakata', $t$Kuakata's story begins with the Rakhine people, who came by sea from Arakan, in today's Myanmar, in the 18th century. They were looking for a safe place to live. Rakhine families still live in the area, and their Buddhist temples are an important part of its culture.$t$,
    $t$The first settlers found only salty water, so they dug a well in the sand for drinking water. "Kua" means well and "kata" means digging, and people say this gave the place its name.$t$,
    $t$An old well near the beach is said to be the one that gave Kuakata its name.$t$,
    $t$Banglapedia: Kuakata https://en.banglapedia.org/index.php/Kuakata
Bangladesh Monitor: Kuakata named after a 236-year-old well https://bangladeshmonitor.com.bd/en/popular-tourist-spot-kuakata-named-after-236-year-old-well
Wikipedia: Kuakata https://en.wikipedia.org/wiki/Kuakata$t$),
  ('sundarbans', $t$The Sundarbans has no permanent villages, but its forest has always fed the people who live around it. Woodcutters, fishers and honey collectors still go in with permits from the Forest Department.

The Bangladeshi part of the forest became a UNESCO World Heritage Site in 1997.$t$,
    $t$People who enter the forest ask for the protection of Bonbibi, the "Lady of the Forest". In the stories she stands against Dakshin Rai, the lord of the tigers. Her story was written down in the late 19th century, and honey collectors and fishers still turn to her.$t$,
    $t$The name most likely comes from the sundari tree, one of the most common trees here.
The part of the forest in India is a separate World Heritage Site.$t$,
    $t$UNESCO: The Sundarbans https://whc.unesco.org/en/list/798/
Wikipedia: Sundarbans https://en.wikipedia.org/wiki/Sundarbans
Roundglass Sustain: Tiger folklore https://roundglasssustain.com/wild-vault/folklore-myths-tiger$t$),
  ('bandarban', $t$Bandarban was part of the Bohmong Circle, the land of the Bohmong chiefs of the Marma people. The first chiefs ruled under the kings of Arakan. The Marma are one of several communities who live in these hills, each with its own language and customs.$t$,
    $t$Long ago, many monkeys came to the edge of the town to eat salt. One story says they crossed the water holding on to each other, like a dam. In the Marma language "maak" is monkey and "chi" is dam, and the Bengali name Bandarban has the same meaning.$t$,
    $t$An older name of the district is Bohmong Htaung, after the Bohmong chiefs.$t$,
    $t$Bandarban District: official website https://bandarban.gov.bd/
Wikipedia: Bohmong Circle https://en.wikipedia.org/wiki/Bohmong_Circle$t$),
  ('rangamati-kaptai-lake', $t$Kaptai Lake looks natural, but people made it. A dam on the Karnaphuli River was finished in the early 1960s to produce electricity, and the water covered about 655 square kilometres of land.

The lake has a sad side too. About 100,000 people lost their homes, most of them Chakma, and a large share of the best farmland in the hills went under water. The old palace of the Chakma king lies below the lake.$t$,
    null,
    $t$Parts of the old town of Rangamati are also under the lake.
Many families later moved to India, where some of their descendants still live.$t$,
    $t$Wikipedia: Kaptai Dam https://en.wikipedia.org/wiki/Kaptai_Dam
International Rivers: The Kaptai Dam https://www.internationalrivers.org/news/the-kaptai-dam-a-story-of-disenfranchisement-displacement-and-destruction/
The Daily Star: Lives from villages under water https://www.thedailystar.net/views/in-focus/news/memories-lives-villages-under-water-2147836$t$),
  ('sajek-valley', $t$The valley takes its name from the Sajek River, which flows along part of the border with India. People are known to have lived here since at least 1885. For a long time it was one of the hardest places in Bangladesh to reach.

Lushai, Pankhua, Tripura, Chakma and Marma people live in this area.$t$,
    null,
    $t$Sajek is nicknamed "the roof of Rangamati" and "the queen of hills".
It belongs to Rangamati District, but most visitors travel through Khagrachhari.$t$,
    $t$Wikipedia: Sajek Valley https://en.wikipedia.org/wiki/Sajek_Valley$t$),
  ('sreemangal', $t$People have lived here for a long time: a copper plate of a king named Marundanath, from the 11th century, was found at nearby Kalapur. The tea came with the British. Tea growing in the Sylhet region began at the Malnicherra estate in the middle of the 19th century, and gardens later spread over these low hills.

Today Sreemangal is called the tea capital of Bangladesh.$t$,
    $t$People say the town is named after two brothers, Sri Das and Mangal Das, who settled on the bank of the Hail Haor.$t$,
    $t$The famous tea with seven coloured layers is said to come from Sreemangal.$t$,
    $t$Banglapedia: Sreemangal Upazila https://en.banglapedia.org/index.php/Sreemangal_Upazila
Wikipedia: Sreemangal Upazila https://en.wikipedia.org/wiki/Sreemangal_Upazila
Janomot: The history of Sreemangal https://english.janomot.com/news/153939/the-history-tradition-and-natural-beauty-of-tea-capitals-srimangal$t$),
  ('jaflong', $t$Jaflong was once a quiet forest in the land of the Khasi and Jaintia kings. Their rule here ended in the 1950s, when the old landlord system was abolished. Later, traders came for the stones that the river brings down from the hills of Meghalaya, and a busy settlement grew up.

Khasi families still live in villages near the river. Taking too many stones has harmed the river and the land around it.$t$,
    $t$Travel guides say the name comes from the Khasi language and means "market of pleasure".$t$,
    $t$The river that brings the stones flows down from the hills of Meghalaya in India.$t$,
    $t$Gowainghat Upazila: official website https://gowainghat.sylhet.gov.bd/
UNB: Jaflong travel guide https://unb.com.bd/category/Lifestyle/sylhets-jaflong-travel-guide-where-natures-beauty-blooms/123846
Wikipedia: Jaflong https://en.wikipedia.org/wiki/Jaflong$t$),
  ('ratargul-swamp-forest', $t$Ratargul is a rare freshwater swamp forest, looked after by the Forest Department. The koroch, jarul, barun and hijal trees here can live with their trunks under water for months. In the monsoon the water can be up to about 6 metres deep, so boats pass between the treetops.$t$,
    null,
    $t$The name is said to come from "rata", the local word for a plant that grows here, also called pati.
In the dry season you can walk where the boats float in the monsoon.$t$,
    $t$Wikipedia: Ratargul Swamp Forest https://en.wikipedia.org/wiki/Ratargul_Swamp_Forest
The Daily Star: Ratargul https://www.thedailystar.net/node/1136530$t$),
  ('tanguar-haor', $t$For about 60 years the fishing rights of this wetland were leased out. In 1999 the government declared it an Ecologically Critical Area, and on 10 July 2000 it became a Ramsar site, a wetland of international importance.

It is one of the most important winter homes for water birds in Bangladesh, but a survey in 2024 found far fewer birds than ten years before. Quiet boats and no litter really help.$t$,
    null,
    $t$It is the second Ramsar site of Bangladesh. The first is the Sundarbans.
A survey in 2024 counted 43,516 birds of 49 kinds.$t$,
    $t$Ramsar: Tanguar Haor https://rsis.ramsar.org/ris/1031
The Daily Star: Tanguar Haor, a paradise lost https://www.thedailystar.net/weekend-read/news/paradise-lost-3517926$t$),
  ('birishiri', $t$Birishiri lies in the old land of Susang Durgapur, which was once ruled by its own royal family. Garo, Hajong and other communities have lived here for generations. The river Someshwari comes down from the Garo Hills of Meghalaya, where it is called Simsang.$t$,
    $t$People say the river is named after Someshwar, a holy man who once took control of this land.$t$,
    $t$The river starts in the Nokrek hills of India.$t$,
    $t$Wikipedia: Someshwari River https://en.wikipedia.org/wiki/Simsang_River
The Financial Express: Susang Durgapur https://thefinancialexpress.com.bd/national/sugang-durgapur-a-splendid-blend-of-natural-beauty-1573746668
TBS: Susang Durgapur https://www.tbsnews.net/features/explorer/susang-durgapur-place-heavenly-beauty-611922$t$),
  ('bhimruli-floating-market', $t$Farmers here grow guavas on narrow strips of land between canals, so boats are the easiest way to carry the fruit. That is how the market came to float. Nobody knows exactly when it began: some reports say about 100 years ago, and others more than 200.

The market is on the Kirtipasha canal and is busiest in July and August.$t$,
    null,
    $t$Guava gardens cover thousands of acres across Jhalokathi, Pirojpur and Barishal.
Growers sell from their boats, and traders buy from theirs.$t$,
    $t$The Daily Star: Floating market of guavas https://www.thedailystar.net/news/floating-market-of-guavas
Dhaka Tribune: Floating orchards of Bhimruli https://www.dhakatribune.com/feature/travel/417473/floating-orchards-of-bhimruli-a-southern$t$),
  ('tetulia', $t$Tetulia was once part of Rangpur, and in 1870 it came under Jalpaiguri, which is now in India. When the land was divided in 1947, Tetulia joined this side of the border. That is why it is almost surrounded by India today.$t$,
    $t$The name is said to come from the tamarind tree, "tetul" in Bengali. Travellers rested in the shade of the many tamarind trees here.$t$,
    $t$On clear days you can see Kanchenjunga, the third highest mountain in the world.$t$,
    $t$Tetulia Upazila: official website https://tetulia.panchagarh.gov.bd/
Wikipedia: Tetulia Upazila https://en.wikipedia.org/wiki/Tetulia_Upazila$t$)
) as v (slug, history, legend, fun_facts, story_sources)
where d.slug = v.slug and d.history is null and d.legend is null and d.fun_facts is null;

commit;

-- Makes the new columns available to the website immediately.
notify pgrst, 'reload schema';

select count(*) || ' places have a story' as result from public.destinations where history is not null;
