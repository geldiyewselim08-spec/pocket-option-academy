# POCKET OPTION ACADEMY — başlangyç taslama

Bu bukja Netlify üçin başlangyç web-programma çeşme kodudyr. Häzirlikçe ol Netlify-a ýerleşdirilmedi we daşarky hyzmat açarlary girizilmedi.

## Işleýän gurluş
- Türkmençe, Royal Purple + Black interfeýs
- Admin / okuwçy login sahypasy
- Admin panelinden şahsy okuwçy hasaby döretmek
- Okuwçynyň hasabyny işjeň/ýapyk etmek
- LIVE wideo otagy üçin LiveKit müşderi birikmesi
- Pocket Option saýtyny aýratyn penjirede açmak (DEMO okuwçy tarapyndan ulanylýar)

## Zerur hyzmatlar
1. Netlify hasaby
2. Supabase taslamasy
3. LiveKit Cloud taslamasy

## 1. Supabase sazlamasy
1. Supabase-de täze project dörediň.
2. SQL Editor bölüminde `supabase/schema.sql` faýlynyň mazmunyny işlediň.
3. Authentication -> Providers -> Email bölüminde Email provider-i açyň.
4. Supabase Auth arkaly ilkinji admin ulanyjysyny dörediň. E-mail hökmünde `admin@academy.local` ulanyp bilersiňiz; paroly özüňiz belläň.
5. Auth -> Users bölüminden şol admin ulanyjynyň UUID-sini alyň.
6. SQL Editor-de şu soragy UUID we görkezilýän adyňyz bilen ýerine ýetiriň:
   `insert into public.profiles (id, username, display_name, role, active) values ('UUID_BU_YERE', 'admin', 'Mugallym', 'admin', true);`
7. Project Settings -> API bölüminden Project URL we anon/public key alyň.

## 2. LiveKit sazlamasy
1. LiveKit Cloud-da project dörediň.
2. WebSocket URL, API Key we API Secret alyň.
3. API Secret-i hiç haçan frontend koduna goşmaň.

## 3. Netlify-a ýerleşdirmek
1. ZIP-i açyň we GitHub-da täze repository döretmek üçin faýllary ýükläň.
2. Netlify -> Add new site -> Import an existing project saýlaň.
3. Build command: `npm run build`
4. Publish directory: `dist`
5. Site configuration -> Environment variables bölüminde şu üýtgeýänleri goşuň:

Frontend (Vite build):
- `VITE_SUPABASE_URL` = Supabase Project URL
- `VITE_SUPABASE_ANON_KEY` = Supabase anon/public key

Netlify Functions (server-side):
- `SUPABASE_URL` = Supabase Project URL
- `SUPABASE_ANON_KEY` = Supabase anon/public key
- `SUPABASE_SERVICE_ROLE_KEY` = Supabase service_role key (diňe serverde!)
- `LIVEKIT_URL` = LiveKit WebSocket URL
- `LIVEKIT_API_KEY` = LiveKit API Key
- `LIVEKIT_API_SECRET` = LiveKit API Secret

6. Deploy saýlaň. Environment variables üýtgedilenden soň täzeden deploy ediň.

## 4. Lokal synag
Node.js 20+ gerek:
- `npm install`
- `npm install livekit-server-sdk`
- `npm run dev`

Netlify Functions-i lokal synag etmek üçin Netlify CLI gerek: `npm install -g netlify-cli`, soň `netlify dev`.

## Giriş maglumatlary
- Admin login: `admin`
- Okuwçy loginleri: admin panelinden özüňiz döredýärsiňiz.
- Login atlary 3–24 sany latyn harpy/san/._- bolup biler.
- Parol azyndan 8 nyşan bolmaly.

## Howpsuzlyk bellikleri
- `SUPABASE_SERVICE_ROLE_KEY` we `LIVEKIT_API_SECRET` diňe Netlify server environment variables-de saklanmaly.
- Hiç bir açary HTML/JS içine ýazmaň ýa-da okuwçylara ibermäň.
- Ilki diňe DEMO hasapda türgenleşiň. Akademiýa Pocket Option bilen resmi broker integrasiýasyny etmeýär; okuwçylar öz hasaplaryna aýratyn girýärler.
- Live sapagy başlamazdan öň brauzerde kamera/mikrofon rugsatlaryny beriň.
- Bu başlangyç wersiýada okuwçylar LIVE otaga goşulyp bilýärler; sapagy doly dolandyrmak we otagyň ýagdaýyny sinhronlamak üçin indiki tapgyrda live-room dolandyryşyny giňeltmek gerek.

## Tehniki bellik
`livekit-server-sdk` package.json-a goşulmalydyr. Netlify build wagtynda funksiýanyň garaşlylygyny üpjün etmek üçin `npm install livekit-server-sdk` buýrugy bilen package.json-a goşuň.
