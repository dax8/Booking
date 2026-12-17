# Paripovic Medic — zakazivanje termina

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Supabase (Postgres + Auth)

Tri uloge korisnika:

| | Pacijent | Doktor | Admin |
|---|---|---|---|
| **Dashboard** | info o usluzi + sledeći termini | info o usluzi + sledeći termini | info o usluzi + svi sledeći termini |
| **Patient** | svoj profil (ime, prezime, godine, email, telefon) + istorija zakazivanja | — (tab se ne prikazuje doktoru) | — |
| **Appointment** | nedeljni kalendar, izbor doktora, zauzeti termini doktora, zakazivanje/otkazivanje | nedeljni kalendar svojih termina, zakazivanje za pacijenta, izmena, „završen", brisanje | svi termini, filter po doktoru, zakazivanje za bilo kog pacijenta |
| **Admin** | — | — | odobravanje doktora, uloge, (de)aktivacija naloga, tekst Dashboarda |

Header: tabovi (doktor ne vidi tab Patient, samo admin vidi tab Admin), ime i uloga korisnika, meni sa „Moj profil" (pacijent → tab Patient, doktor i admin → `/profile`) i „Odjavi se". Neprijavljeni korisnici se preusmeravaju na `/login`.

## Pokretanje lokalno

1. **Supabase projekat** — napravi ga na [supabase.com](https://supabase.com).
2. **Baza** — u Supabase → *SQL Editor* pokreni ceo fajl `supabase/schema.sql`, pa zatim redom sve fajlove iz `supabase/migrations/` (002, 003, …).
3. **Env** — kopiraj `.env.example` u `.env.local` i upiši URL i anon key (Project Settings → API).
   Za kreiranje korisnika iz admin panela upiši i `SUPABASE_SERVICE_ROLE_KEY` (Project Settings → API Keys → **secret** key).
   Taj ključ zaobilazi sva pravila pristupa — nikad ga ne stavljaj u kod, na GitHub ni u promenljivu sa `NEXT_PUBLIC_`.
4. **Auth URL** — Supabase → *Authentication → URL Configuration*: Site URL `http://localhost:3000`, Redirect URL `http://localhost:3000/auth/callback`.
5. ```bash
   npm install
   npm run dev
   ```
6. Otvori http://localhost:3000 i registruj se.

### Uloge

- **Pacijent** — svako ko se registruje bez oznake „doktor".
- **Doktor** — pri registraciji označi **„Registrujem se kao doktor"**. Nalog **čeka odobrenje admina**; do tada vidi samo poruku da čeka.
- **Admin** — postavlja se samo ručno, u SQL Editoru:

```sql
update public.profiles set role = 'admin', approved = true where email = 'tvoj@email.com';
```

Admin u tabu **Admin → Korisnici** kreira korisnike (odmah aktivni, bez emaila za potvrdu), odobrava doktore, menja uloge i deaktivira naloge, a u **Admin → Sadržaj** menja tekst Dashboarda za svaki jezik.
Svoju ulogu i status admin ne može da menja (da se ne bi slučajno zaključao).

> Za brže testiranje možeš isključiti potvrdu emaila: *Authentication → Providers → Email → Confirm email*.

## Struktura

```
src/
  app/
    (auth)/            login, register, server akcije (login/register/logout)
    (app)/             zaštićeni deo sa headerom
      dashboard/       info o proizvodu
      patient/         profil + istorija (pacijent) / lista pacijenata (doktor)
      appointment/     kalendar, modal za termin, server akcije
      profile/         profil doktora/admina
      admin/           korisnici (odobravanje, uloge) i uređivanje teksta Dashboarda
    auth/callback/     potvrda emaila
  components/          header, logo, prikaz datuma
  lib/                 supabase klijenti, tipovi, datumi, formatiranje
  lib/i18n/            prevodi (sr/en) — SVI tekstovi, uključujući Dashboard
  middleware.ts        osvežava sesiju i štiti rute
supabase/schema.sql    tabele, RLS pravila, trigger za profil
supabase/migrations/   izmene baze posle početne šeme (pokreću se redom)
```

## Zahtevi za termin i mejlovi

1. Pacijent bira doktora i vreme → šalje **zahtev** (status *Na čekanju*, termin je rezervisan).
2. Doktor dobija **mejl** sa detaljima i linkom ka kalendaru.
3. U aplikaciji doktor klikne termin → **Prihvati** ili **Odbij** (uz opcionu poruku).
4. Pacijent dobija **mejl** sa odgovorom (i porukom doktora). Odbijen termin oslobađa vreme.

Ako pacijent promeni vreme već potvrđenog termina, termin se vraća na *Na čekanju* i doktor ponovo dobija mejl.
Termine koje zakaže doktor ili admin su odmah potvrđeni (bez mejla). Mejlovi stižu na jeziku koji je korisnik poslednji izabrao.

**Podešavanje (Resend):** napravi nalog na [resend.com](https://resend.com), kreiraj API key i upiši u `.env.local`
`RESEND_API_KEY`, `EMAIL_FROM`, `APP_URL` (vidi `.env.example`). Bez ključa se mejlovi samo ispisuju u terminalu.
Sa pošiljaocem `onboarding@resend.dev` Resend šalje **samo na email tvog Resend naloga** — za prave pacijente
verifikuj svoj domen u Resendu.

## Neradni dani (praznici i odsustva)

Admin u **Admin → Neradni dani** blokira period:
- **Praznik** — važi za sve doktore (npr. Nova godina, Božić).
- **Odmor / odsustvo** ili **Drugo** — za jednog doktora ili za sve.
- Ceo dan / više dana, ili samo određeni sati.

U blokiranom periodu niko ne može da zakaže ni pomeri termin (proverava se u bazi). Blokade se vide u kalendaru
(šrafirano), u malom kalendaru i traci dana (crveno). Ako u periodu već postoje termini, admin dobija upozorenje
sa brojem termina — oni se ne otkazuju sami. Admin klikom na blokadu u kalendaru može da je ukloni.

## Jezici (srpski / engleski)

Prekidač **SR / EN** je u headeru (i na stranicama za prijavu). Izbor se pamti u kolačiću `lang`; pri prvoj poseti
koristi se jezik browsera. Svi tekstovi su u `src/lib/i18n/dictionaries.ts` — `en` mora imati iste ključeve kao `sr`
(TypeScript to proverava). Tekst o proizvodu na Dashboardu menjaš u delu `product` za oba jezika.

## Bezbednost (RLS)

- Pacijent vidi samo svoje termine i profile doktora.
- Doktor vidi sve pacijente i samo termine koji su kod njega.
- Doktor ne može imati dva termina koja se preklapaju (constraint u bazi).
- Korisnik ne može sam promeniti svoju ulogu ni email.

## Deploy (kasnije)

Vercel → Import iz GitHub-a → dodaj iste env promenljive → u Supabase dodaj produkcijski domen u Site URL / Redirect URLs.
