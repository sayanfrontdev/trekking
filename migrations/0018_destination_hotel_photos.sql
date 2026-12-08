ALTER TABLE destination_hotels ADD COLUMN image_url TEXT;
ALTER TABLE destination_hotels ADD COLUMN image_source_url TEXT;

INSERT INTO destination_hotels
  (destination_slug, hotel_slug, name, address, phone, phone_label, source_url, sort_order)
VALUES
  ('sandakphu', 'shikhar-lodge', 'Shikhar Lodge', 'Tumling, Singalila Ridge, Ilam, Nepal', '+91 95647 97551', 'Reservations', 'https://www.darjeeling-tourism.com/darj_0000b1.htm', 5),
  ('sandakphu', 'siddhartha-lodge', 'Siddhartha Lodge', 'Near the Kanchenjunga viewpoint, Tumling, Ilam, Nepal', '+91 95933 20408', 'Phone', 'https://www.darjeeling-tourism.com/darj_0000f4.htm', 6),
  ('sandakphu', 'gairibas-hut', 'Gairibas GTA Trekkers Hut', 'Gairibas, Singalila National Park, Darjeeling district, West Bengal, India', '+91 354 2254879', 'GTA tourism office', 'https://darjeelingkalimpongtourism.com/contact-us/', 7),
  ('darjeeling', 'ramada-darjeeling', 'Ramada by Wyndham Darjeeling Gandhi Road', '2–3 Auckland Villa, Gandhi Road, near Capital Tower, Darjeeling, West Bengal 734101, India', '+91 354 3540000', 'Phone', 'https://ramadadarjeeling.com/contact-ramada-darjeeling/', 5),
  ('darjeeling', 'sterling-darjeeling', 'Sterling Darjeeling', 'B1, Ghoom Monastery Road, Ghoom, Darjeeling, West Bengal 734102, India', '+91 79697 92031', 'Reservations', 'https://booking.sterlingholidays.com/sterlingdarjeeling', 6),
  ('sikkim', 'chumbi-retreat', 'The Chumbi Mountain Retreat & Spa', 'Naku Chumbong, Pelling, Sikkim 737113, India', '+91 96792 92301', 'Reservations', 'https://stay.clubmahindra.com/chumbi', 5),
  ('sikkim', 'summit-norling', 'Summit Norling Resort & Spa', 'Near Central Jail, Rongey, Gangtok, Sikkim 737101, India', '+91 99331 66590', 'Hotel', 'https://www.summithotels.in/hotel-directory/gangtok-hotels.html', 6),
  ('kashmir', 'radisson-riverfront', 'Radisson Collection Hotel & Spa, Riverfront Srinagar', 'Jhelum Bund, Rajbagh, near Silk Factory Road, Srinagar, Jammu and Kashmir 190008, India', '+91 194 2310111', 'Phone', 'https://www.radissonhotels.com/en-us/hotels/radisson-collection-srinagar/contact', 5),
  ('kashmir', 'radisson-srinagar', 'Radisson Hotel Srinagar', '11 Maulana Azad Road, Srinagar, Jammu and Kashmir 190001, India', '+91 194 2484000', 'Phone', 'https://www.radissonhotels.com/en-us/hotels/radisson-srinagar/contact', 6),
  ('himachal', 'the-himalayan', 'The Himalayan', 'Hadimba Road, Manali, Kullu Valley, Himachal Pradesh 175131, India', '+91 1902 250999', 'Phone', 'https://thehimalayan.com/location-contacts/', 5),
  ('himachal', 'hotel-batseri', 'Hotel Batseri', 'Batseri, Sangla, Kinnaur, Himachal Pradesh 172106, India', '+91 80912 80668', 'Phone', 'https://hotelbatseri.com/contact/', 6)
ON CONFLICT(destination_slug, hotel_slug) DO NOTHING;

WITH photos(destination_slug, hotel_slug, image_url, image_source_url) AS (
  VALUES
    ('sandakphu', 'gta-trekkers-hut', 'https://accommodation.darjeelingkalimpongtourism.com/wp-content/uploads/2021/09/sandakphu-trekkers-hut-10.jpg', 'https://accommodation.darjeelingkalimpongtourism.com/listing/sandakphu-trekkers-hut/'),
    ('sandakphu', 'sherpa-chalet', 'https://www.darjeeling-tourism.com/darj_i00022f.jpg', 'https://www.darjeeling-tourism.com/darj_0000f9.htm'),
    ('sandakphu', 'pandim-lodge', 'https://images.fusionstays.com/files/?url=https://res.cloudinary.com/fusionstays/image/upload/c_fill,e_sharpen:100,q_auto,f_auto,fl_progressive,w_750,h_500/v1774506154/property/2010/fce4ikhtfubxsojzh8r1.jpg', 'https://www.fusionstays.com/room/pandim-lodge-kalapokhri/'),
    ('sandakphu', 'hotel-shovraj', 'https://www.darjeeling-tourism.com/darj_i0007f5.jpg', 'https://www.darjeeling-tourism.com/darj_000156.htm'),
    ('sandakphu', 'shikhar-lodge', 'https://www.darjeeling-tourism.com/darj_i0004d6.jpg', 'https://www.darjeeling-tourism.com/darj_0000b1.htm'),
    ('sandakphu', 'siddhartha-lodge', 'https://www.darjeeling-tourism.com/darj_i0004d8.jpg', 'https://www.darjeeling-tourism.com/darj_0000f4.htm'),
    ('sandakphu', 'gairibas-hut', 'https://www.darjeeling-tourism.com/darj_i0004dc.jpg', 'https://www.darjeeling-tourism.com/darj_0000ee.htm'),
    ('darjeeling', 'windamere-hotel', 'https://www.windamerehotel.com/blog/images/post/windamere-hotel.jpg', 'https://www.windamerehotel.com/blog/10-best-hotels-in-darjeeling'),
    ('darjeeling', 'the-elgin-darjeeling', 'https://www.elginhotels.com/wp-content/uploads/2021/07/Premium-Attic-Suite.jpg', 'https://www.elginhotels.com/hotels-in-darjeeling-elgin-darjeeling-heritage-spa-resort-since-1887/'),
    ('darjeeling', 'mayfair-hill-resort', 'https://assets.simplotel.com/simplotel/image/upload/w_5000,h_2316/x_265,y_0,w_4470,h_2316,r_0,c_crop/q_80,w_900,dpr_1,f_jpg,fl_progressive,c_limit/mayfair-hill-resort-darjeeling/ourtyard-view', 'https://www.mayfairhotels.com/hill-resort-darjeeling/'),
    ('darjeeling', 'cedar-inn', 'https://assets.simplotel.com/simplotel/image/upload/x_0,y_378,w_4032,h_2268,r_0,c_crop/q_80,w_900,dpr_1,f_jpg,fl_progressive,c_limit/cedar-inn-darjeeling/20221022_140418', 'https://www.cedarinn.in/location.html'),
    ('darjeeling', 'ramada-darjeeling', 'https://ramadadarjeeling.com/wp-content/uploads/2022/10/Ramada-Darjeeling-Gandhi-Road-Premium-King-Room.jpg', 'https://ramadadarjeeling.com/'),
    ('darjeeling', 'sterling-darjeeling', 'https://www.sterlingholidays.com/rooms/darjeeling-kushalaya/darjeeling-banner-image-new-2026-nov.jpg', 'https://www.sterlingholidays.com/resorts-hotels/darjeeling'),
    ('sikkim', 'denzong-regency', 'https://denzongregency.com/Photos/5-star-hotel-in-gangtok-sikkim-12.jpg', 'https://denzongregency.com/'),
    ('sikkim', 'the-elgin-nor-khill', 'https://www.elginhotels.com/wp-content/uploads/2020/02/gallery-pic1-4.jpg', 'https://www.elginhotels.com/hotels-in-gangtok-elgin-nor-khill-gallery/'),
    ('sikkim', 'mayfair-gangtok', 'https://assets.simplotel.com/simplotel/image/upload/x_394,y_0,w_3317,h_2244,r_0,c_crop/q_80,w_900,dpr_1,f_jpg,fl_progressive,c_limit/mayfair-spa-resort-casino-gangtok/G4_my5gly', 'https://www.mayfairhotels.com/spa-resort-casino-gangtok/'),
    ('sikkim', 'elgin-mount-pandim', 'https://www.elginhotels.com/wp-content/uploads/2020/02/gallery-pic1-5.jpg', 'https://www.elginhotels.com/hotels-in-pelling-elgin-mount-pandim-gallery/'),
    ('sikkim', 'chumbi-retreat', 'https://www.rci.com/static/Resorts/Assets/F844E01L.jpg', 'https://www.afvclub.ca/search-resorts/resort/F844'),
    ('sikkim', 'summit-norling', 'https://assets.simplotel.com/simplotel/image/upload/x_2,y_0,w_1591,h_895,r_0,c_crop/q_80,w_900,dpr_1,f_jpg,fl_progressive,c_limit/summit-norling-resort-spa-gangtok/main_ss_c1bf33fb', 'https://www.summithotels.in/gangtok-norling-resort-and-spa/'),
    ('kashmir', 'lalit-grand-palace', 'https://www.thelalit.com/wp-content/uploads/2017/02/Hotel-Attractions-Heritage-Place-820-400-820x400.jpg', 'https://www.thelalit.com/the-lalit-srinagar/'),
    ('kashmir', 'taj-dal-view', 'https://cdn.sanity.io/images/ocl5w36p/prod5/65b215b8fce051b11137e7a31b792d36f68597cc-975x472.jpg?auto=format&w=900', 'https://www.tajhotels.com/en-in/blog/travel-inspiration/top-places-to-visit-in-srinagar'),
    ('kashmir', 'pine-n-peak', 'https://www.itchotels.com/content/dam/itchotels/in/umbrella/welcomHotel/hotels/welcomhotelpinenpeak-pahalgam/images/overview-landing-page/overview/desktop/new-lobby.jpg', 'https://www.itchotels.com/in/en/welcomhotelpinenpeak-pahalgam'),
    ('kashmir', 'khyber-himalayan-resort', 'https://www.khyberhotels.com/public/uploads/5953823b7dcb5e8666f1bbe91b572b89.jpg.webp', 'https://www.khyberhotels.com/'),
    ('kashmir', 'radisson-riverfront', 'https://media.radissonhotels.net/image/radisson-collection-hotel-spa-riverfront-srinagar/exterior/16256-126774-f76708082_3XL.jpg?impolicy=Card', 'https://www.radissonhotels.com/en-us/hotels/radisson-collection-srinagar'),
    ('kashmir', 'radisson-srinagar', 'https://media.radissonhotels.net/image/radisson-hotel-srinagar/exterior/16256-114091-f85024494_3XL.jpg?impolicy=Card', 'https://www.radissonhotels.com/en-us/hotels/radisson-srinagar'),
    ('himachal', 'span-resort', 'https://spanresorts.com/wp-content/uploads/2025/12/main-cover.jpg', 'https://spanresorts.com/'),
    ('himachal', 'hotel-deyzor', 'https://assets.cntraveller.in/photos/67064fb362252a357a56fbea/16%3A9/w_960%2Cc_limit/Outlook-aonqxf00.jpg', 'https://www.cntraveller.in/story/where-to-eat-on-a-spiti-road-trip/'),
    ('himachal', 'banjara-sangla', 'https://www.banjaracamps.com/images/Sub_Details/sangla-exp4.jpg', 'https://www.banjaracamps.com/camps-retreats-in-himalayan-valley-himachal/holidays-in-sangla-himachal/22/default.aspx'),
    ('himachal', 'welcomhotel-shimla', 'https://www.itchotels.com/content/dam/itchotels/in/umbrella/welcomHotel/hotels/welcomhotelshimla-shimla/images/overview-landing-page/headmast/desktop/exterior-three.jpg', 'https://www.itchotels.com/in/en/welcomhotelshimla-shimla'),
    ('himachal', 'the-himalayan', 'https://thehimalayan.com/wp-content/uploads/2017/09/Castle-Facade-Dramatic_v1-min.jpg', 'https://thehimalayan.com/'),
    ('himachal', 'hotel-batseri', 'https://gos3.ibcdn.com/9aa101b0c8d611eebdd10a58a9feac02.jpg', 'https://www.makemytrip.com/hotels/photos-of-hotel_batseri-details-sangla.html')
)
UPDATE destination_hotels AS hotel
SET image_url = photos.image_url,
    image_source_url = photos.image_source_url
FROM photos
WHERE hotel.destination_slug = photos.destination_slug
  AND hotel.hotel_slug = photos.hotel_slug;
