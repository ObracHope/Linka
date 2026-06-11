-- Tanzania regions (31 mikoa)
INSERT INTO regions (code, name, name_sw, capital) VALUES
('01', 'Arusha', 'Arusha', 'Arusha City'),
('02', 'Dar es Salaam', 'Dar es Salaam', 'Dar es Salaam'),
('03', 'Dodoma', 'Dodoma', 'Dodoma City'),
('04', 'Geita', 'Geita', 'Geita Town'),
('05', 'Iringa', 'Iringa', 'Iringa City'),
('06', 'Kagera', 'Kagera', 'Bukoba'),
('07', 'Kaskazini Pemba', 'Pemba Kaskazini', 'Wete'),
('08', 'Kaskazini Unguja', 'Unguja Kaskazini', 'Mkokotoni'),
('09', 'Katavi', 'Katavi', 'Mpanda'),
('10', 'Kigoma', 'Kigoma', 'Kigoma Town'),
('11', 'Kilimanjaro', 'Kilimanjaro', 'Moshi City'),
('12', 'Kusini Pemba', 'Pemba Kusini', 'Chake Chake'),
('13', 'Kusini Unguja', 'Unguja Kusini', 'Koani'),
('14', 'Lindi', 'Lindi', 'Lindi Town'),
('15', 'Manyara', 'Manyara', 'Babati'),
('16', 'Mara', 'Mara', 'Musoma'),
('17', 'Mbeya', 'Mbeya', 'Mbeya City'),
('18', 'Mjini Magharibi', 'Mjini Magharibi', 'Zanzibar City'),
('19', 'Morogoro', 'Morogoro', 'Morogoro City'),
('20', 'Mtwara', 'Mtwara', 'Mtwara Town'),
('21', 'Mwanza', 'Mwanza', 'Mwanza City'),
('22', 'Njombe', 'Njombe', 'Njombe Town'),
('23', 'Pwani', 'Pwani', 'Kibaha'),
('24', 'Rukwa', 'Rukwa', 'Sumbawanga'),
('25', 'Ruvuma', 'Ruvuma', 'Songea'),
('26', 'Shinyanga', 'Shinyanga', 'Shinyanga Town'),
('27', 'Simiyu', 'Simiyu', 'Bariadi'),
('28', 'Singida', 'Singida', 'Singida Town'),
('29', 'Songwe', 'Songwe', 'Vwawa'),
('30', 'Tabora', 'Tabora', 'Tabora Town'),
('31', 'Tanga', 'Tanga', 'Tanga City')
ON CONFLICT (code) DO NOTHING;

-- Dar es Salaam districts (sample)
INSERT INTO districts (region_id, code, name, name_sw, district_type)
SELECT r.id, v.code, v.name, v.name_sw, v.dtype
FROM regions r
CROSS JOIN (VALUES
  ('01', 'Kinondoni', 'Kinondoni', 'municipal'),
  ('02', 'Ilala', 'Ilala', 'municipal'),
  ('03', 'Temeke', 'Temeke', 'municipal'),
  ('04', 'Ubungo', 'Ubungo', 'municipal'),
  ('05', 'Kigamboni', 'Kigamboni', 'municipal')
) AS v(code, name, name_sw, dtype)
WHERE r.code = '02'
ON CONFLICT (region_id, code) DO NOTHING;

-- Kinondoni wards (sample)
INSERT INTO wards (district_id, code, name, name_sw)
SELECT d.id, v.code, v.name, v.name_sw
FROM districts d
JOIN regions r ON r.id = d.region_id AND r.code = '02'
CROSS JOIN (VALUES
  ('01', 'Mikocheni', 'Mikocheni'),
  ('02', 'Msasani', 'Msasani'),
  ('03', 'Oysterbay', 'Oysterbay')
) AS v(code, name, name_sw)
WHERE d.code = '01' AND d.name = 'Kinondoni'
ON CONFLICT (district_id, code) DO NOTHING;

-- Mikocheni streets
INSERT INTO streets (ward_id, name, name_sw)
SELECT w.id, v.name, v.name_sw
FROM wards w
JOIN districts d ON d.id = w.district_id
JOIN regions r ON r.id = d.region_id AND r.code = '02'
WHERE w.name = 'Mikocheni' AND d.name = 'Kinondoni'
CROSS JOIN (VALUES
  ('Mikocheni A', 'Mikocheni A'),
  ('Mikocheni B', 'Mikocheni B'),
  ('Old Bagamoyo Road', 'Barabara ya Bagamoyo')
) AS v(name, name_sw)
ON CONFLICT (ward_id, name) DO NOTHING;

-- Kilimanjaro districts
INSERT INTO districts (id, region_id, code, name, name_sw, district_type)
SELECT v.id::uuid, r.id, v.code, v.name, v.name_sw, v.dtype
FROM regions r
CROSS JOIN (VALUES
  ('d1111111-1111-1111-1111-111111111111', '01', 'Moshi Municipal', 'Moshi Mjini', 'municipal'),
  ('d1222222-2222-2222-2222-222222222222', '02', 'Moshi Rural', 'Moshi Vijijini', 'district'),
  ('d1333333-3333-3333-3333-333333333333', '03', 'Hai', 'Hai', 'district'),
  ('d1444444-4444-4444-4444-444444444444', '04', 'Siha', 'Siha', 'district'),
  ('d1555555-5555-5555-5555-555555555555', '05', 'Rombo', 'Rombo', 'district'),
  ('d1666666-6666-6666-6666-666666666666', '06', 'Mwanga', 'Mwanga', 'district'),
  ('d1777777-7777-7777-7777-777777777777', '07', 'Same', 'Same', 'district')
) AS v(id, code, name, name_sw, dtype)
WHERE r.code = '11'
ON CONFLICT (id) DO NOTHING;

-- Moshi Municipal wards
INSERT INTO wards (id, district_id, code, name, name_sw)
SELECT v.id::uuid, 'd1111111-1111-1111-1111-111111111111'::uuid, v.code, v.name, v.name_sw
FROM (VALUES
  ('w1111111-1111-1111-1111-111111111111', '01', 'Bomambuzi', 'Bomambuzi'),
  ('w1222222-2222-2222-2222-222222222222', '02', 'Karanga', 'Karanga'),
  ('w1333333-3333-3333-3333-333333333333', '03', 'Kiboriloni', 'Kiboriloni'),
  ('w1444444-4444-4444-4444-444444444444', '04', 'Kiusa', 'Kiusa'),
  ('w1555555-5555-5555-5555-555555555555', '05', 'Korongoni', 'Korongoni'),
  ('w1666666-6666-6666-6666-666666666666', '06', 'Longuo', 'Longuo'),
  ('w1777777-7777-7777-7777-777777777777', '07', 'Majengo', 'Majengo'),
  ('w1888888-8888-8888-8888-888888888888', '08', 'Mawenzi', 'Mawenzi'),
  ('w1999999-9999-9999-9999-999999999999', '09', 'Mfumuni', 'Mfumuni'),
  ('w2000000-0000-0000-0000-000000000000', '10', 'Miembeni', 'Miembeni'),
  ('w2111111-1111-1111-1111-111111111111', '11', 'Mji Mpya', 'Mji Mpya'),
  ('w2222222-2222-2222-2222-222222222222', '12', 'Msaranga', 'Msaranga'),
  ('w2333333-3333-3333-3333-333333333333', '13', 'Ng''ambo', 'Ng''ambo'),
  ('w2444444-4444-4444-4444-444444444444', '14', 'Njoro', 'Njoro'),
  ('w2555555-5555-5555-5555-555555555555', '15', 'Shirimatunda', 'Shirimatunda'),
  ('w2666666-6666-6666-6666-666666666666', '16', 'Soweto', 'Soweto')
) AS v(id, code, name, name_sw)
ON CONFLICT (id) DO NOTHING;

-- Bomambuzi streets
INSERT INTO streets (id, ward_id, name, name_sw)
SELECT v.id::uuid, 'w1111111-1111-1111-1111-111111111111'::uuid, v.name, v.name_sw
FROM (VALUES
  ('s1111111-1111-1111-1111-111111111111', 'Old Moshi', 'Old Moshi'),
  ('s1222222-2222-2222-2222-222222222222', 'Rau', 'Rau'),
  ('s1333333-3333-3333-3333-333333333333', 'Kwa Mgogo', 'Kwa Mgogo'),
  ('s1444444-4444-4444-4444-444444444444', 'Kibirichia', 'Kibirichia'),
  ('s1555555-5555-5555-5555-555555555555', 'Mabogini', 'Mabogini'),
  ('s1666666-6666-6666-6666-666666666666', 'Kware', 'Kware')
) AS v(id, name, name_sw)
ON CONFLICT (id) DO NOTHING;

INSERT INTO streets (id, ward_id, name, name_sw)
SELECT v.id::uuid, v.ward_id::uuid, v.name, v.name_sw
FROM (VALUES
  ('s2111111-1111-1111-1111-211111111111', 'w1222222-2222-2222-2222-222222222222', 'Karanga', 'Karanga'),
  ('s2222222-2222-2222-2222-222222222222', 'w1222222-2222-2222-2222-222222222222', 'Shanteli', 'Shanteli'),
  ('s3111111-1111-1111-1111-311111111111', 'w1333333-3333-3333-3333-333333333333', 'Kiboriloni', 'Kiboriloni'),
  ('s3222222-2222-2222-2222-322222222222', 'w1333333-3333-3333-3333-333333333333', 'Kaloleni', 'Kaloleni'),
  ('s4111111-1111-1111-1111-411111111111', 'w1777777-7777-7777-7777-777777777777', 'Majengo', 'Majengo'),
  ('s4222222-2222-2222-2222-422222222222', 'w1777777-7777-7777-7777-777777777777', 'Mianzini', 'Mianzini')
) AS v(id, ward_id, name, name_sw)
ON CONFLICT (id) DO NOTHING;
