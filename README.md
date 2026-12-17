# Booking — zakazivanje termina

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
