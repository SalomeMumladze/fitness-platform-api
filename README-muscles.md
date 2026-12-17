# FitTrack Pro — Muscle groups and anatomical filters

ამ განახლებაში მხოლოდ Exercise module-ის კუნთების კლასიფიკაცია იცვლება.
არსებული Exercise Categories (Strength, Cardio, Yoga და სხვა 20 კატეგორია),
favorites, custom exercises, visibility, media და pagination უცვლელია.

## 1. ინსტალაცია

1. შექმენი არსებული PostgreSQL ბაზის backup და შეინახე სამუშაო ცვლილებები Git-ში.
2. ZIP-ის შიდა საქაღალდის **შიგთავსი** გადაიტანე fitness-platform-api root-ში, შესაბამისი ფაილების ჩანაცვლებით. დანარჩენი პროექტი არ წაშალო.
3. პროექტის root-ში გაუშვი:

```bash
npx prisma migrate status --config prisma7.config.ts
npx prisma migrate dev --config prisma7.config.ts
npm run db:generate
npx tsx prisma/seeds/muscles-only.ts
npm run db:validate
npm run build
npm test -- --runInBand build-muscle-filter.spec.ts
npm run start:dev
```

`prisma7.config.ts` სახელია ატვირთულ package.json-ში არსებული სკრიპტებიდან; თუ შენს მიმდინარე პროექტში სხვა config გამოიყენება, შეცვალე პარამეტრი.
თუ Prisma reset-ს შემოგთავაზებს ან migration drift-ს აჩვენებს, გააჩერე პროცესი — reset არ გააკეთო.
მიგრაცია მხოლოდ nullable parentId ველს, index-ს და foreign key-ს ამატებს.
Seed გაუშვი მხოლოდ migration-ისა და generate-ის შემდეგ.
`npm run db:seed` ამ ეტაპზე არ არის საჭირო: სრული exercise seed-ი არსებულ exercise-muscle კავშირებს ახლიდან წერს!

## 2. ჯგუფები

`GET /exercises/muscles?language=EN&level=GROUP` — Hevy-ის 20 ძირითადი ჯგუფი:
abdominals, abductors, adductors, biceps, calves, cardio, chest, forearms,
full-body, glutes, hamstrings, lats, lower-back, neck, quadriceps,
shoulders, traps, triceps, upper-back, other.

`GET /exercises/muscles?language=KA&level=GROUP` — ქართული სახელები.
`GET /exercises/muscles?language=EN&level=ANATOMICAL` — 28 კონკრეტული კუნთი/რეგიონი.
`GET /exercises/muscles?language=EN&level=ALL` — ყველა არსებული ჩანაწერი; ძველი endpoint-ის default არის ALL, თავსებადობისთვის. 
Frontend-ის Primary Muscle Group და Other Muscles ველებისთვის გამოიყენე GROUP.
Response-ს დაემატა nullable parentSlug; არსებული id/slug/imageUrl/name ველები უცვლელია.

Hevy-ის API-ში lower_back, upper_back, full_body გამოიყენება underscore-ით.
არსებული პროექტის slug სტანდარტთან თავსებადობისთვის ბაზაში შევინარჩუნეთ kebab-case:
lower-back, upper-back, full-body. Import seed და query ორივე ფორმას მიიღებს.

## 3. ფილტრაცია

```http
GET /exercises?language=EN&muscle=biceps
GET /exercises?language=EN&muscle=biceps&muscleRole=PRIMARY
GET /exercises?language=EN&muscle=long-head-bicep&muscleRole=SECONDARY
GET /exercises?language=EN&muscle=quadriceps&category=strength
```

ჯგუფი აბრუნებს ჯგუფზე ან პირდაპირ შვილობილ კუნთზე მიბმულ ვარჯიშებს.
კონკრეტული კუნთი არ აფართოებს ძიებას თავის მშობელ ჯგუფზე.
მრავალი muscle value არის OR (ნებისმიერი არჩეული კუნთი), ხოლო category და სხვა ფილტრები AND-ით ერთიანდება.
Muscle role მოწმდება იმავე ExerciseMuscle კავშირზე.
ALL role მიიღება როგორც როლის შეზღუდვის არარსებობა.
ძველი SVG alias-ები ნორმალიზდება; front-shoulders/rear-shoulders Basic ფილტრში shoulders-ად ითვლება.
tibialis და inner-thigh: inner-thigh Basic ფილტრში adductors-ად ითვლება; tibialis-ის ზუსტი ნაწილი და Hevy ჯგუფი ჯერ გადასამოწმებელია, ამიტომ არ არის ავტომატურად კლასიფიცირებული.
Advanced exact IDs-ის საბოლოო ინტეგრაციისთვის საჭიროა რვავე SVG-ის შემოწმება.

## 4. მონაცემთა შენარჩუნება

- უკვე არსებობს unique Muscle.slug და composite primary key (exerciseId, muscleId).
- abs გადაირქმევა abdominals-ად; თუ ორივე ჩანაწერი არსებობს, ურთიერთკავშირები გადატანილი იქნება canonical ჩანაწერზე, ხოლო legacy ID წაიშლება. PRIMARY იგებს PRIMARY/SECONDARY კონფლიქტში.
- იგივე მექანიზმი მოქმედებს მხოლოდ ცნობილ ეკვივალენტურ alias-ებზე. უცნობი muscle rows არ იშლება.
- obliques რჩება ცალკე ჩანაწერად იგივე ID-ით და abdominals-ის შვილად.
- ახალი anatomical target-ების დამატება **არ ნიშნავს ვარჯიშებზე ავტომატურ მიბმას**. არსებული biceps ჯგუფის ჩანაწერი არ ამტკიცებს long-head ან short-head აქტივაციას. ზუსტი ფილტრი ასეთ ვარჯიშს მხოლოდ მონაცემთა გამდიდრების შემდეგ დააბრუნებს.
- PRIMARY/SECONDARY მართვის DTO-ში არსებული arrays და ვალიდაცია უცვლელია, რომ არსებული ვარჯიშები არ გატყდეს. Hevy-ის ერთ-ერთი primary ჯგუფის არჩევას Frontend-ში დავამატებთ; Advanced ფორმაში შეიძლება რამდენიმე primary კუნთი იყოს.
- ზუსტი კუნთებისა და რეგიონების კატალოგი ეფუძნება მოცემულ MUSCLE_LABELS-ს; ეს არ არის გადამოწმებული exercise-by-exercise ანატომიური მონაცემთა ბაზა.

## 5. გადამოწმება

გარემოში რეალური NestJS/Prisma dependencies, migration history, Prisma Client და PostgreSQL ბაზა არ იყო ხელმისაწვდომი. სრული build, Prisma migration და მონაცემთა ბაზაზე integration test აქ არ ჩატარებულა.
Node-ის შემოწმებებმა გაიარა: 20 უნიკალური ჯგუფი, 28 უნიკალური anatomy targets, ყველა parent-ის არსებობა, 45 არსებული სავარჯიშო seed-ის muscle references, aliases, OR/role semantics, კატეგორიისა და ownership/favorites ფილტრის შენარჩუნება. Mock transaction-ით შემოწმდა aliases-ის გაერთიანება, PRIMARY role precedence, არსებული ID-ისა და ფოტოს შენარჩუნება, განმეორებითი seed-ის idempotency.
დამატებულია Jest unit test, რომელიც პროექტში dependencies-ის არსებობის შემდეგ შეგიძლია გაუშვა.
