# Booking — zakazivanje termina

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Supabase (Postgres + Auth)

Dve uloge korisnika:

| | Pacijent | Doktor |
|---|---|---|
| **Dashboard** | info o usluzi + sledeći termini | info o usluzi + sledeći termini |
| **Patient** | svoj profil (ime, prezime, godine, email, telefon) + istorija zakazivanja | — (tab se ne prikazuje doktoru) |
| **Appointment** | nedeljni kalendar, izbor doktora, zauzeti termini doktora, zakazivanje/otkazivanje | nedeljni kalendar svojih termina, zakazivanje za pacijenta, izmena, „završen", brisanje |

Header: tabovi (doktor ne vidi tab Patient), ime i uloga korisnika, meni sa „Moj profil" (pacijent → tab Patient, doktor → `/profile`) i „Odjavi se". Neprijavljeni korisnici se preusmeravaju na `/login`.

## Pokretanje lokalno

1. **Supabase projekat** — napravi ga na [supabase.com](https://supabase.com).
2. **Baza** — u Supabase → *SQL Editor* pokreni ceo fajl `supabase/schema.sql`.
3. **Env** — kopiraj `.env.example` u `.env.local` i upiši URL i anon key (Project Settings → API).
4. **Auth URL** — Supabase → *Authentication → URL Configuration*: Site URL `http://localhost:3000`, Redirect URL `http://localhost:3000/auth/callback`.
5. ```bash
   npm install
   npm run dev
   ```
6. Otvori http://localhost:3000 i registruj se.

### Kako postati doktor

Pri registraciji označi **„Registrujem se kao doktor"** i upiši specijalnost.

> ⚠️ Svako ko se registruje može sam da izabere ulogu doktora. Za produkciju razmisli o odobravanju doktora.

Postojećeg korisnika možeš i ručno da prebaciš u doktora:

```sql
update public.profiles
set role = 'doctor', specialty = 'Pedijatar'
where email = 'doktor@primer.com';
```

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
      profile/         profil doktora (ime, specijalnost, statistika)
    auth/callback/     potvrda emaila
  components/          header, logo, prikaz datuma
  lib/                 supabase klijenti, tipovi, datumi, formatiranje
  lib/i18n/            prevodi (sr/en) — SVI tekstovi, uključujući Dashboard
  middleware.ts        osvežava sesiju i štiti rute
supabase/schema.sql    tabele, RLS pravila, trigger za profil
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
