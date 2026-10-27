insert into master_exercises (name, muscle_group, description)
values
  -- Chest
  ('Barbell Bench Press', 'chest', 'Latihan compound utama untuk melatih otot dada bagian tengah dan trisep pada bangku datar.'),
  ('Incline Dumbbell Press', 'chest', 'Latihan dorong dengan dumbbell pada sudut miring untuk menargetkan dada bagian atas.'),
  ('Cable Chest Fly', 'chest', 'Gerakan isolasi menggunakan kabel untuk melatih kontraksi penuh pada otot dada.'),

  -- Back
  ('Lat Pulldown', 'back', 'Latihan tarikan vertikal dengan mesin kabel untuk membentuk lebar otot punggung.'),
  ('Barbell Bent-Over Row', 'back', 'Gerakan tarikan horizontal dengan barbell untuk melatih ketebalan otot punggung tengah.'),
  ('Seated Cable Row', 'back', 'Latihan mendayung dengan kabel posisi duduk untuk melatih otot punggung tengah dan rhomboid.'),

  -- Shoulders
  ('Overhead Press', 'shoulders', 'Latihan angkat beban di atas kepala secara compound untuk melatih seluruh bahu dan stabilitas inti.'),
  ('Dumbbell Lateral Raise', 'shoulders', 'Gerakan isolasi lateral menggunakan dumbbell untuk membentuk otot bahu samping.'),
  ('Face Pull', 'shoulders', 'Latihan tarikan kabel setinggi wajah untuk memperkuat bahu belakang dan postur tubuh atas.'),

  -- Biceps
  ('Barbell Bicep Curl', 'biceps', 'Gerakan curl standar dengan barbell untuk memaksimalkan beban pada otot bisep.'),
  ('Dumbbell Hammer Curl', 'biceps', 'Gerakan curl dengan pegangan netral untuk melatih otot bisep dan brachioradialis.'),
  ('Incline Dumbbell Curl', 'biceps', 'Latihan curl pada bangku miring untuk memberi regangan maksimal pada kepala panjang bisep.'),

  -- Triceps
  ('Triceps Rope Pushdown', 'triceps', 'Latihan isolasi trisep menggunakan tali kabel untuk kontraksi maksimal di bagian bawah.'),
  ('Skull Crusher', 'triceps', 'Gerakan ekstensi trisep posisi berbaring dengan barbell EZ untuk melatih kepala panjang trisep.'),
  ('Overhead cabel Teiceps Extension', 'triceps', 'Latihan ekstensi trisep di atas kepala dengan Cabel untuk regangan optimal otot trisep.'),

  -- Forearms
  ('Barbell Wrist Curl', 'forearms', 'Gerakan isolasi fleksi pergelangan tangan untuk melatih otot fleksor lengan bawah.'),
  ('Reverse Barbell Curl', 'forearms', 'Gerakan curl dengan pegangan overhand untuk melatih otot ekstensor lengan bawah.'),

  -- Quads
  ('Barbell Back Squat', 'quads', 'Latihan compound kaki utama untuk membangun kekuatan dan massa otot paha depan.'),
  ('Leg Press', 'quads', 'Gerakan dorong beban dengan mesin untuk melatih otot paha depan dengan aman bagi tulang belakang.'),
  ('Leg Extension', 'quads', 'Latihan isolasi dengan mesin untuk melatih kontraksi penuh pada otot paha depan.'),

  -- Hamstrings
  ('Romanian Deadlift', 'hamstrings', 'Gerakan engsel pinggul (hip hinge) dengan barbell untuk melatih paha belakang dan rantai posterior.'),
  ('Lying Leg Curl', 'hamstrings', 'Gerakan isolasi fleksi lutut dengan mesin posisi tengkurap untuk melatih otot paha belakang.'),
  ('Seated Leg Curl', 'hamstrings', 'Latihan isolasi paha belakang dengan mesin posisi duduk saat posisi panggul tertekuk.'),

  -- Glutes
  ('Barbell Hip Thrust', 'glutes', 'Gerakan ekstensi pinggul dengan punggung bersandar pada bangku untuk aktivasi maksimal otot bokong.'),
  ('Bulgarian Split Squat', 'glutes', 'Latihan squat satu kaki di bangku untuk menargetkan otot bokong dan stabilitas paha.'),

  -- Calves
  ('Standing Calf Raise', 'calves', 'Gerakan jinjit posisi berdiri untuk melatih otot betis utama (gastrocnemius).'),
  ('Seated Calf Raise', 'calves', 'Gerakan jinjit posisi duduk untuk mengisolasi otot betis bagian dalam (soleus).'),

  -- Core
  ('Hanging Leg Raise', 'core', 'Latihan angkat kaki sambil bergantung pada bar untuk melatih otot perut bagian bawah.'),
  ('Cable Woodchopper', 'core', 'Gerakan rotasi tubuh diagonal dengan kabel untuk melatih otot perut samping (obliques).'),
  ('Ab Wheel Rollout', 'core', 'Gerakan mendorong roda ab ke depan untuk melatih kekuatan anti-ekstensi dinding perut.')
on conflict do nothing;

