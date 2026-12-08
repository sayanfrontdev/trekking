CREATE TABLE IF NOT EXISTS destination_hotels (
  destination_slug TEXT NOT NULL,
  hotel_slug TEXT NOT NULL,
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  phone TEXT NOT NULL,
  phone_label TEXT NOT NULL DEFAULT 'Phone',
  source_url TEXT NOT NULL,
  sort_order INTEGER NOT NULL,
  PRIMARY KEY (destination_slug, hotel_slug)
);

INSERT INTO destination_hotels
  (destination_slug, hotel_slug, name, address, phone, phone_label, source_url, sort_order)
VALUES
  ('sandakphu', 'gta-trekkers-hut', 'Sandakphu GTA Trekkers Hut', 'Sandakphu, Singalila National Park, West Bengal 734201, India', '+91 354 2254879', 'GTA tourism office', 'https://darjeelingkalimpongtourism.com/contact-us/', 1),
  ('sandakphu', 'sherpa-chalet', 'Sherpa Chalet Lodge', 'Sandakphu, Mabu, Ilam, Nepal', '+91 99334 88159', 'Reservations', 'https://www.darjeeling-tourism.com/darj_0000f9.htm', 2),
  ('sandakphu', 'pandim-lodge', 'Pandim Lodge', 'Kalipokhri, Sandakpur, Ilam, Nepal', '+91 93339 64774', 'Phone', 'https://www.darjeeling-tourism.com/darj_000079.htm', 3),
  ('sandakphu', 'hotel-shovraj', 'Hotel Shovraj', 'Lower Srikhola, P.O. Rimbick, Darjeeling, West Bengal 734201, India', '+91 99334 88243', 'Phone', 'https://www.naturediary.in/srikhola-travel-guide/', 4),
  ('darjeeling', 'windamere-hotel', 'Windamere Hotel', 'Observatory Hill, Darjeeling, West Bengal 734101, India', '+91 76699 11913', 'Reservations', 'https://www.windamerehotel.com/contact', 1),
  ('darjeeling', 'the-elgin-darjeeling', 'The Elgin, Darjeeling', '18 H.D. Lama Road, Darjeeling, West Bengal 734101, India', '+91 84201 99177', 'Front desk', 'https://www.elginhotels.com/elgin-hotels-contact-us/', 2),
  ('darjeeling', 'mayfair-hill-resort', 'MAYFAIR Hill Resort, Darjeeling', 'The Mall, opposite Governor House, Darjeeling, West Bengal 734101, India', '+91 92339 04007', 'Front desk', 'https://www.mayfairhotels.com/hill-resort-darjeeling/contact-us.html', 3),
  ('darjeeling', 'cedar-inn', 'Cedar Inn', 'Jalapahar Road, below St. Paul''s School, Darjeeling, West Bengal 734101, India', '+91 354 2254446', 'Phone', 'https://www.cedarinn.in/location.html', 4),
  ('sikkim', 'denzong-regency', 'Denzong Regency', 'Cherry Banks, Gangtok, Sikkim 737101, India', '+91 70763 99472', 'Front desk', 'https://denzongregency.com/', 1),
  ('sikkim', 'the-elgin-nor-khill', 'The Elgin Nor-Khill', 'Paljore Stadium Road, Gangtok, Sikkim 737101, India', '+91 75969 67577', 'Front desk', 'https://www.elginhotels.com/elgin-hotels-contact-us/', 2),
  ('sikkim', 'mayfair-gangtok', 'MAYFAIR Spa Resort & Casino, Gangtok', 'Lower Samdur Block, Ranipool, Sikkim 737135, India', '+91 92328 55007', 'Front desk', 'https://www.mayfairhotels.com/spa-resort-casino-gangtok/', 3),
  ('sikkim', 'elgin-mount-pandim', 'The Elgin Mount Pandim', 'Monastery Road, Pemayangtse, Pelling, Sikkim 737113, India', '+91 84201 99171', 'Phone', 'https://www.elginhotels.com/elgin-hotels-contact-us/', 4),
  ('kashmir', 'lalit-grand-palace', 'The LaLiT Grand Palace Srinagar', 'Gupkar Road, Srinagar, Jammu and Kashmir 190001, India', '+91 194 2501001', 'Phone', 'https://www.thelalit.com/the-lalit-srinagar/contact-us/', 1),
  ('kashmir', 'taj-dal-view', 'Taj Dal View, Srinagar', 'Kralsangri, Brein, Srinagar, Jammu and Kashmir 191121, India', '+91 194 2461111', 'Phone', 'https://www.tajhotels.com/en-in/hotels/taj-dal-view-srinagar', 2),
  ('kashmir', 'pine-n-peak', 'Welcomhotel Pine N Peak, Pahalgam', 'Aru Road, near Amusement Park, Pahalgam, Jammu and Kashmir 192126, India', '+91 94190 45325', 'Phone', 'https://www.itchotels.com/in/en/contact-us', 3),
  ('kashmir', 'khyber-himalayan-resort', 'The Khyber Himalayan Resort & Spa', 'Hotel Khyber Road, Forest Block, near Gulmarg Gondola, Gulmarg, Jammu and Kashmir 193403, India', '+91 1954 350666', 'Resort', 'https://www.khyberhotels.com/contact-us', 4),
  ('himachal', 'span-resort', 'Span Resort & Spa', '14 Mile, P.O. Katrain, Kullu–Manali Highway, Himachal Pradesh 175129, India', '+91 98160 40138', 'Phone', 'https://spanresorts.com/', 1),
  ('himachal', 'hotel-deyzor', 'Hotel Deyzor', 'Near BSNL Office, V.P.O. New Kaza, Spiti, Himachal Pradesh 172114, India', '+91 98050 56347', 'Phone', 'https://hoteldeyzor.com/about-us/', 2),
  ('himachal', 'banjara-sangla', 'Banjara Camp & Retreat, Sangla', 'V.P.O. Batseri, Sangla, Kinnaur, Himachal Pradesh 172106, India', '+91 96546 41285', 'Reservations', 'https://www.banjaracamps.com/contact_us.aspx', 3),
  ('himachal', 'welcomhotel-shimla', 'Welcomhotel by ITC Hotels, Shimla', 'Village Patengali (Tarapur), P.O. Mashobra, Shimla, Himachal Pradesh 171007, India', '+91 177 2860300', 'Phone', 'https://www.itchotels.com/in/en/contact-us', 4)
ON CONFLICT(destination_slug, hotel_slug) DO NOTHING;
