// All UI texts in one place. To add a language: copy `en`, translate, add it to `dictionaries`.

export type Lang = "sr" | "en";
export const LANGS: Lang[] = ["sr", "en"];
export const DEFAULT_LANG: Lang = "sr";
export const LANG_COOKIE = "lang";

const sr = {
  meta: { title: "Booking — zakazivanje termina", description: "Zakazivanje termina kod doktora" },

  nav: {
    dashboard: "Početna",
    patient: "Pacijent",
    appointment: "Termini",
    myProfile: "Moj profil",
    logout: "Odjavi se",
    doctor: "Doktor",
    patientRole: "Pacijent",
    language: "Jezik",
  },

  auth: {
    loginTitle: "Prijava",
    loginSubtitle: "Dobrodošli nazad. Prijavite se na svoj nalog.",
    email: "Email",
    password: "Lozinka",
    loginButton: "Prijavi se",
    loggingIn: "Prijavljivanje…",
    noAccount: "Nemaš nalog?",
    registerLink: "Registruj se",
    registerTitle: "Registracija",
    registerSubtitle: "Napravi nalog za zakazivanje termina.",
    registerAsDoctor: "Registrujem se kao doktor",
    registerAsDoctorHint: "Doktor vidi termine zakazane kod njega i može da zakazuje pacijentima.",
    specialty: "Specijalnost",
    specialtyPlaceholder: "npr. Opšta praksa",
    firstName: "Ime",
    lastName: "Prezime",
    dateOfBirth: "Datum rođenja",
    passwordMin: "Lozinka (min. 8 karaktera)",
    registerButton: "Napravi nalog",
    registering: "Kreiranje naloga…",
    haveAccount: "Već imaš nalog?",
    loginLink: "Prijavi se",
    checkEmailTitle: "Proveri email",
    backToLogin: "Nazad na prijavu",
    errors: {
      missingCredentials: "Unesi email i lozinku.",
      wrongCredentials: "Pogrešan email ili lozinka.",
      missingFields: "Popuni sva obavezna polja.",
      shortPassword: "Lozinka mora imati bar 8 karaktera.",
    },
    confirmEmail: "Nalog je napravljen. Potvrdi email preko linka koji smo ti poslali.",
  },

  missingProfile: {
    title: "Profil nije pronađen",
    body: "Nalog postoji, ali profil nije kreiran. Proveri da li je pokrenut supabase/schema.sql, pa se registruj ponovo.",
  },

  product: {
    eyebrow: "O usluzi",
    title: "Kvantna medicina",
    intro:
      "Ovde ide kratak opis usluge: šta je, kome je namenjena i šta pacijent može da očekuje. Tekst menjaš u fajlu src/lib/i18n/dictionaries.ts.",
    sections: [
      { title: "Šta je usluga", body: "Opis pristupa i metode koju koristite u ordinaciji." },
      { title: "Kako izgleda termin", body: "Trajanje, priprema pre dolaska i tok jednog tretmana." },
      { title: "Kome je namenjena", body: "Za koga je usluga pogodna i kada je bolje prvo se obratiti lekaru opšte prakse." },
    ],
    stepsTitle: "Kako zakazati",
    steps: [
      "Napravi nalog i popuni profil",
      "Izaberi doktora i slobodan termin u tabu Termini",
      "Dobićeš potvrdu i termin u svojoj istoriji",
    ],
    cta: "Zakaži termin",
    disclaimer:
      "Informacije na ovoj stranici nisu zamena za savet lekara. Ukoliko imate hitno zdravstveno stanje, obratite se hitnoj pomoći.",
  },

  dashboard: {
    welcome: "Dobrodošli,",
    upcoming: "Sledeći termini",
    calendar: "Kalendar",
    noUpcoming: "Nema zakazanih termina.",
  },

  profile: {
    title: "Moj profil",
    personalData: "Lični podaci",
    doctorHint: "Ime i specijalnost vide pacijenti pri zakazivanju termina.",
    firstName: "Ime",
    lastName: "Prezime",
    dateOfBirth: "Datum rođenja",
    phone: "Telefon",
    email: "Email",
    specialty: "Specijalnost",
    age: "Godine",
    totalAppointments: "Ukupno termina",
    upcomingAppointments: "Predstojeći termini",
    completedAppointments: "Završeni termini",
    save: "Sačuvaj",
    saving: "Čuvanje…",
    saved: "Profil je sačuvan.",
    nameRequired: "Ime i prezime su obavezni.",
  },

  history: {
    title: "Istorija zakazivanja",
    empty: "Još nema zakazanih termina.",
    dateTime: "Datum i vreme",
    appointment: "Termin",
    doctor: "Doktor",
    patient: "Pacijent",
    status: "Status",
  },

  status: { scheduled: "Zakazan", completed: "Završen", cancelled: "Otkazan" },

  calendar: {
    title: "Termini",
    newAppointment: "Novi termin",
    today: "Danas",
    prevWeek: "Prethodna nedelja",
    nextWeek: "Sledeća nedelja",
    prevMonth: "Prethodni mesec",
    nextMonth: "Sledeći mesec",
    doctors: "Doktori",
    noDoctors: "Još nema doktora u sistemu.",
    busyLegend: "Zauzeti termini izabranog doktora",
    busy: "Zauzeto",
    todayList: "Današnji termini",
    noToday: "Nema termina za danas u prikazanoj nedelji.",
    months: ["Januar", "Februar", "Mart", "April", "Maj", "Jun", "Jul", "Avgust", "Septembar", "Oktobar", "Novembar", "Decembar"],
    weekdays: ["Pon", "Uto", "Sre", "Čet", "Pet", "Sub", "Ned"],
    at: "u",
  },

  modal: {
    newTitle: "Novi termin",
    editTitle: "Izmeni termin",
    name: "Naziv",
    namePlaceholder: "npr. Kontrolni pregled",
    patient: "Pacijent",
    choosePatient: "Izaberi pacijenta…",
    doctor: "Doktor",
    chooseDoctor: "Izaberi doktora…",
    date: "Datum",
    from: "Od",
    to: "Do",
    description: "Opis",
    descriptionOptional: "Opis (opciono)",
    time: "Vreme",
    cancel: "Otkaži",
    save: "Sačuvaj",
    saving: "Čuvanje…",
    edit: "Izmeni",
    cancelAppointment: "Otkaži termin",
    complete: "Završen",
    reopen: "Vrati na zakazan",
    delete: "Obriši",
    confirmDelete: "Obrisati termin trajno?",
    close: "Zatvori",
  },

  errors: {
    notLoggedIn: "Niste prijavljeni.",
    noPermission: "Nemate dozvolu za ovu akciju.",
    overlap: "Doktor već ima termin u tom periodu. Izaberi drugo vreme.",
    endAfterStart: "Kraj termina mora biti posle početka.",
    titleRequired: "Unesi naziv termina.",
    invalidDate: "Neispravan datum ili vreme.",
    pastDate: "Ne možeš zakazati termin u prošlosti.",
    choosePatient: "Izaberi pacijenta.",
    chooseDoctor: "Izaberi doktora.",
  },

  messages: {
    booked: "Termin je zakazan.",
    updated: "Termin je izmenjen.",
    statusChanged: "Status je promenjen.",
    deleted: "Termin je obrisan.",
  },
};

export type Dict = typeof sr;

const en: Dict = {
  meta: { title: "Booking — appointment scheduling", description: "Book appointments with doctors" },

  nav: {
    dashboard: "Dashboard",
    patient: "Patient",
    appointment: "Appointment",
    myProfile: "My profile",
    logout: "Log out",
    doctor: "Doctor",
    patientRole: "Patient",
    language: "Language",
  },

  auth: {
    loginTitle: "Log in",
    loginSubtitle: "Welcome back. Log in to your account.",
    email: "Email",
    password: "Password",
    loginButton: "Log in",
    loggingIn: "Logging in…",
    noAccount: "Don't have an account?",
    registerLink: "Sign up",
    registerTitle: "Sign up",
    registerSubtitle: "Create an account to book appointments.",
    registerAsDoctor: "I'm registering as a doctor",
    registerAsDoctorHint: "Doctors see appointments booked with them and can book for patients.",
    specialty: "Specialty",
    specialtyPlaceholder: "e.g. General practice",
    firstName: "First name",
    lastName: "Last name",
    dateOfBirth: "Date of birth",
    passwordMin: "Password (min. 8 characters)",
    registerButton: "Create account",
    registering: "Creating account…",
    haveAccount: "Already have an account?",
    loginLink: "Log in",
    checkEmailTitle: "Check your email",
    backToLogin: "Back to login",
    errors: {
      missingCredentials: "Enter your email and password.",
      wrongCredentials: "Wrong email or password.",
      missingFields: "Fill in all required fields.",
      shortPassword: "Password must be at least 8 characters.",
    },
    confirmEmail: "Your account was created. Confirm your email using the link we sent you.",
  },

  missingProfile: {
    title: "Profile not found",
    body: "The account exists but has no profile. Check that supabase/schema.sql was run, then sign up again.",
  },

  product: {
    eyebrow: "About the service",
    title: "Quantum medicine",
    intro:
      "A short description of the service goes here: what it is, who it's for and what patients can expect. Edit this text in src/lib/i18n/dictionaries.ts.",
    sections: [
      { title: "What it is", body: "Describe the approach and method used in the practice." },
      { title: "What a visit looks like", body: "Duration, how to prepare and what happens during a session." },
      { title: "Who it's for", body: "Who the service suits and when it's better to see a general practitioner first." },
    ],
    stepsTitle: "How to book",
    steps: [
      "Create an account and fill in your profile",
      "Pick a doctor and a free slot in the Appointment tab",
      "You'll get a confirmation and see it in your history",
    ],
    cta: "Book an appointment",
    disclaimer:
      "The information on this page is not a substitute for medical advice. In an emergency, contact emergency services.",
  },

  dashboard: {
    welcome: "Welcome,",
    upcoming: "Upcoming appointments",
    calendar: "Calendar",
    noUpcoming: "No upcoming appointments.",
  },

  profile: {
    title: "My profile",
    personalData: "Personal details",
    doctorHint: "Patients see your name and specialty when booking.",
    firstName: "First name",
    lastName: "Last name",
    dateOfBirth: "Date of birth",
    phone: "Phone",
    email: "Email",
    specialty: "Specialty",
    age: "Age",
    totalAppointments: "Total appointments",
    upcomingAppointments: "Upcoming appointments",
    completedAppointments: "Completed appointments",
    save: "Save",
    saving: "Saving…",
    saved: "Profile saved.",
    nameRequired: "First and last name are required.",
  },

  history: {
    title: "Appointment history",
    empty: "No appointments yet.",
    dateTime: "Date & time",
    appointment: "Appointment",
    doctor: "Doctor",
    patient: "Patient",
    status: "Status",
  },

  status: { scheduled: "Scheduled", completed: "Completed", cancelled: "Cancelled" },

  calendar: {
    title: "Appointment",
    newAppointment: "New appointment",
    today: "Today",
    prevWeek: "Previous week",
    nextWeek: "Next week",
    prevMonth: "Previous month",
    nextMonth: "Next month",
    doctors: "Doctors",
    noDoctors: "No doctors yet.",
    busyLegend: "Booked slots of the selected doctor",
    busy: "Booked",
    todayList: "Today's appointments",
    noToday: "No appointments today in the selected week.",
    months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
    weekdays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    at: "at",
  },

  modal: {
    newTitle: "New appointment",
    editTitle: "Edit appointment",
    name: "Title",
    namePlaceholder: "e.g. Follow-up visit",
    patient: "Patient",
    choosePatient: "Choose a patient…",
    doctor: "Doctor",
    chooseDoctor: "Choose a doctor…",
    date: "Date",
    from: "From",
    to: "To",
    description: "Description",
    descriptionOptional: "Description (optional)",
    time: "Time",
    cancel: "Cancel",
    save: "Save",
    saving: "Saving…",
    edit: "Edit",
    cancelAppointment: "Cancel appointment",
    complete: "Completed",
    reopen: "Mark as scheduled",
    delete: "Delete",
    confirmDelete: "Delete this appointment permanently?",
    close: "Close",
  },

  errors: {
    notLoggedIn: "You are not logged in.",
    noPermission: "You don't have permission to do this.",
    overlap: "The doctor already has an appointment at that time. Pick another time.",
    endAfterStart: "The end time must be after the start time.",
    titleRequired: "Enter a title for the appointment.",
    invalidDate: "Invalid date or time.",
    pastDate: "You can't book an appointment in the past.",
    choosePatient: "Choose a patient.",
    chooseDoctor: "Choose a doctor.",
  },

  messages: {
    booked: "Appointment booked.",
    updated: "Appointment updated.",
    statusChanged: "Status changed.",
    deleted: "Appointment deleted.",
  },
};

export const dictionaries: Record<Lang, Dict> = { sr, en };

export function isLang(value: unknown): value is Lang {
  return value === "sr" || value === "en";
}
