# Park63 website

Website of the Park63 Flat Owners Welfare Association, Perungalathur, Chennai: notices, events,
documents, office bearers and contact details, an "Ask Park63" chat, and an admin area for the committee.

- **To put it online or run it:** [docs/SETUP.md](docs/SETUP.md)
- **Pages:** React, TypeScript, Vite and Tailwind, on Firebase Hosting
- **Data:** Cloud Firestore. There is no separate server, so `firestore.rules` decides who can read
  and change what. Treat a change there like a change to a lock.
- **Sign-in:** Google accounts listed in the `admins` collection

## Develop

Needs Node.js 22.12+ and, for the local database, Java 25.

```
npm ci
npm run emulators   # local database and sign-in, in one terminal
npm run dev         # the site, in another
npm test            # checks firestore.rules (stop the emulators first)
npm run lint
```

Development never touches the real site. To sign in locally, add a document with the ID
`admin@example.com` to `admins`:

```
curl -X PATCH -H "Authorization: Bearer owner" -H "Content-Type: application/json" -d '{}' \
  "http://127.0.0.1:8080/v1/projects/demo-park63/databases/(default)/documents/admins/admin@example.com"
```

## Data

| Collection | Holds | Public |
| --- | --- | --- |
| `announcements`, `events`, `bearers`, `documents` | What the pages show | Yes |
| `images` | Photos, shrunk to under 1 MB in the browser | One at a time |
| `private_documents` | Links to restricted Drive files, such as SOPs | No, only `readers` and `admins` |
| `settings/contact` | Address, phone, email, office hours | Yes |
| `rules/register` | Community rules that "Ask Park63" answers from, as one JSON text | Yes |
| `settings/assistant` | Whether AI answers are on, the reCAPTCHA site key and the model | Yes |
| `settings/backup` | When a backup was last downloaded | No |
| `history` | Who changed what. Can't be edited | No |
| `readers` | One document per reader of private documents, ID is their Google email | No |
| `admins` | One document per admin, ID is their Google email | No |
