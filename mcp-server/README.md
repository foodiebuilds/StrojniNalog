# MCP strežnik StrojniNalog

Strežnik `strojninalog` agentu (npr. Claude Code) omogoča delo s stroji. Teče lokalno prek stdio in kliče obstoječi API backenda (privzeto http://localhost:5176). Poslovna pravila in pravice ostanejo v backendu, strežnik pred klicem preveri samo obliko argumentov.

## Zahteve

- Node.js 24 (strežnik teče brez gradnje, Node odstrani tipe TypeScript).
- Zagnana aplikacija: `docker compose up -d --build` v korenu repozitorija.

## Poverilnice

Agent ima ločen račun: servisni račun odjemalca `strojninalog-mcp` v Keycloaku z vlogo `organizator`. Strežnik se prijavi v obstoječi Keycloak s client credentials in z dobljenim žetonom kliče API.

- Odjemalec in servisni račun sta v `docker/keycloak/strojninalog-realm.json` in se ustvarita ob prvem uvozu realma.
- Pri že uvoženem realmu ju dodaj ročno: Keycloak (http://localhost:8080) → realm `strojninalog` → Clients → Import client z vsebino odjemalca `strojninalog-mcp` iz `docker/keycloak/strojninalog-realm.json` (seznam `clients`). Nato Clients → `strojninalog-mcp` → Service accounts roles → Assign role → `organizator`. Če ima servisni račun vlogo `default-roles-strojninalog`, jo odstrani, ker vsebuje vlogo `narocnik`.
- Skrivnost: Keycloak → Clients → `strojninalog-mcp` → Credentials → Client secret.

Skrivnost vpiši v `mcp-server/.env` (kopija `mcp-server/.env.example`). Datoteka je v `.gitignore`, Node jo prebere ob zagonu strežnika. Spremenljivka `MCP_CLIENT_SECRET`, nastavljena v okolju, ima prednost. Seje Claude Code v ozadju ne vidijo spremenljivk, nastavljenih v terminalu po zagonu, zato je datoteka zanesljivejša.

## Okoljske spremenljivke

| Spremenljivka | Obvezna | Privzeta vrednost |
| --- | --- | --- |
| `MCP_CLIENT_SECRET` | da, v okolju ali v `mcp-server/.env` | – |
| `MCP_CLIENT_ID` | ne | `strojninalog-mcp` |
| `KEYCLOAK_URL` | ne | `http://localhost:8080` |
| `STROJNINALOG_API_URL` | ne | `http://localhost:5176` |

Privzete vrednosti ostalih ustrezajo lokalnemu zagonu. Če jih spremeniš, jih dodaj v `mcp-server/.env`.

## Zagon

- Namestitev: `cd mcp-server && npm ci`
- Claude Code strežnik zažene sam iz `.mcp.json` (`node --env-file-if-exists=mcp-server/.env mcp-server/src/index.ts`). Ob prvem zagonu ga potrdi, povezavo preveri z `/mcp`.
- Ročno: `cd mcp-server && npm start` (strežnik čaka na sporočila MCP na stdin).
- Preverjanje tipov: `cd mcp-server && npm run typecheck`

## Orodja

| Orodje | Vrsta | Argumenti | Kaj naredi |
| --- | --- | --- | --- |
| `seznam_strojev` | branje | `samoRazpolozljivi` (boolean, neobvezen) | `GET /api/stroji` ali `GET /api/stroji/razpolozljivi`. Vrne stroje z `id`, `oznaka`, `naziv`, `opis` in `razpolozljiv`. |
| `ustvari_stroj` | pisanje | `oznaka`, `naziv`, `opis` (neobvezen) | `POST /api/stroji`. Nov stroj je razpoložljiv. Zasedena oznaka vrne napako (HTTP 400). |
| `posodobi_stroj` | pisanje | `id`, `oznaka`, `naziv`, `opis` (neobvezen), `razpolozljiv` | `PUT /api/stroji/{id}`. Zamenja vsa polja, opis brez vrednosti izbriše obstoječi opis. Neobstoječ `id` vrne napako (HTTP 404). |

Argumente preveri shema (zod), preden strežnik pokliče API: oznaka in naziv ne smeta biti prazna ali iz samih presledkov, `id` je pozitivno celo število. Vsako orodje vrne besedilo `HTTP <status>` in telo odgovora API. Odgovor, ki ni uspešen, je označen kot napaka.

## Vir

| URI | Vsebina |
| --- | --- |
| `strojninalog://podatkovni-model` | Podatkovni model aplikacije (`docs/03-podatkovni-model.md`, Markdown). |

## Primer uporabe z agentom

Naloga: preberi podatkovni model in povzemi entiteto `Stroj`, izpiši razpoložljive stroje, ustvari stroj `VAL-01` (»Valjar«, opis »Valjar za utrjevanje podlage.«), stroj `KAM-01` označi kot nerazpoložljiv brez spremembe drugih polj, znova izpiši razpoložljive stroje in povej, kaj se je spremenilo, nato `KAM-01` vrni na razpoložljiv.

Zaporedje klicev, ki ga je izvedel agent:

| # | Klic | Argumenti | Rezultat |
| --- | --- | --- | --- |
| 1 | vir `strojninalog://podatkovni-model` | – | podatkovni model (Markdown) |
| 2 | `seznam_strojev` | `{"samoRazpolozljivi": true}` | HTTP 200, 3 stroji |
| 3 | `ustvari_stroj` | `{"oznaka": "VAL-01", "naziv": "Valjar", "opis": "Valjar za utrjevanje podlage."}` | HTTP 201, `id` 4 |
| 4 | `seznam_strojev` | `{}` | HTTP 200, 4 stroji (`KAM-01`: `id` 2, opis prazen) |
| 5 | `posodobi_stroj` | `{"id": 2, "oznaka": "KAM-01", "naziv": "Tovornjak", "razpolozljiv": false}` | HTTP 204 |
| 6 | `seznam_strojev` | `{"samoRazpolozljivi": true}` | HTTP 200, 3 stroji (`KAM-01` manjka, `VAL-01` je nov) |
| 7 | `posodobi_stroj` | `{"id": 2, "oznaka": "KAM-01", "naziv": "Tovornjak", "razpolozljiv": true}` | HTTP 204 |

Klic 4 prebere obstoječa polja, ker `posodobi_stroj` zamenja vsa polja. `KAM-01` nima opisa, zato ga agent ne pošlje.
