-- Public demo business. Anyone with the link can book here.
-- An online academy in Pakistan whose students live abroad, so the demo shows
-- slots in the visitor's own time zone. Open every day 08:00–23:00 Karachi time,
-- which overlaps the daytime of the Gulf, UK and North America.
INSERT INTO clinics (slug, name, phone, address, timezone, plan)
VALUES ('demo', 'Bright Path Academy (Demo)', '+920000000000', 'Online classes', 'Asia/Karachi', 'demo');

INSERT INTO services (clinic_id, name, duration_min) VALUES
  (1, 'Free trial class', 30),
  (1, 'Quran class', 30),
  (1, 'Maths tutoring', 45);

INSERT INTO availability (clinic_id, weekday, start_time, end_time, slot_min) VALUES
  (1,0,'08:00','23:00',30),(1,1,'08:00','23:00',30),(1,2,'08:00','23:00',30),
  (1,3,'08:00','23:00',30),(1,4,'08:00','23:00',30),(1,5,'08:00','23:00',30),
  (1,6,'08:00','23:00',30);
