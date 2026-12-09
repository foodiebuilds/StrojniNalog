# AGENTS.md – StrojniNalog

Spletna aplikacija za naročanje storitev z gradbeno mehanizacijo. Vloge so naročnik, organizator in izvajalec (Keycloak).

## Ukazi

Ukaze poganjaj v korenu repozitorija, razen kjer je naveden `cd`.

| Kaj | Ukaz |
| --- | --- |
| Namestitev frontenda | `cd frontend && npm ci` |
| Lint frontend | `cd frontend && npm run lint` |
| Lint backend | `dotnet format backend/StrojniNalog.Api.csproj --verify-no-changes` |
| Lint testov backenda | `dotnet format tests/StrojniNalog.Api.Tests/StrojniNalog.Api.Tests.csproj --verify-no-changes` |
| Testi frontend | `cd frontend && npm test` |
| Testi backend | `dotnet test tests/StrojniNalog.Api.Tests` |
| Gradnja frontend | `cd frontend && npm run build` |
| Gradnja backend | `dotnet build backend/StrojniNalog.Api.csproj` |
| Zagon celotne aplikacije | `docker compose up -d --build` |
| Zagon frontenda za razvoj | `cd frontend && npm run dev` |
| Namestitev MCP strežnika | `cd mcp-server && npm ci` |
| Preverjanje tipov MCP strežnika | `cd mcp-server && npm run typecheck` |

Zahteve okolja: .NET SDK 10 in Node.js 24 z npm za lint, teste in gradnjo, Docker z Docker Compose za zagon aplikacije.
Lint, testi in gradnja ne rabijo baze ali Dockerja. Enake ukaze, razen za `mcp-server`, poganja CI (`.github/workflows/ci-cd.yml`).
Za zagon aplikacije mora uporabnik prej pripraviti `.env` (README, razdelek »Lokalni zagon«). Agent tega ne dela.
Naslovi: aplikacija http://localhost:5173, API http://localhost:5176, Keycloak http://localhost:8080.

## Struktura

- `backend/` – ASP.NET Core 10 Web API
  - `Controllers/` – končne točke HTTP in pravice po vlogah
  - `Bll/` – poslovna pravila (`XxxBll`), rezultati v `Bll/Enums/`
  - `DTO/<Področje>/` – vhodni in izhodni podatki
  - `Models/`, `Data/` – entitete, konfiguracije EF Core, migracije, začetni podatki
  - `Requests/*.http` – primeri klicev API
- `frontend/src/`
  - `features/<področje>/` – `api/`, `hooks/`, `models/`, `components/`, `pages/`, `validation/`
  - `app/AppRoutes.tsx` – poti, `components/layout/AppNavigation.tsx` – meni
  - `components/ui/` – skupne komponente
- `tests/StrojniNalog.Api.Tests/` – testi backenda (xUnit)
- `mcp-server/` – MCP strežnik za agenta (TypeScript), kliče API backenda
- `docs/` – dokumentacija, `docs/specs/` – specifikacije novih funkcionalnosti
- `docker/`, `docker-compose.yml` – lokalno okolje (PostgreSQL, Keycloak)

## Dokumentacija in kdaj jo prebrati

- `docs/05-uporabniske-zgodbe.md` – pred delom na funkcionalnosti (US-01 do US-12 s sprejemnimi kriteriji).
- `docs/02-funkcionalnosti-in-obseg.md` – kdo sme kaj (vloge in pravice).
- `docs/03-podatkovni-model.md` – pred spremembo entitet ali DTO.
- `docs/adr/` – pred spremembo arhitekture ali knjižnic. Novo odločitev zapiši kot nov ADR po `docs/adr/adr-template.md`.
- `docs/specs/NNN-ime/` – `spec.md` (zahteve), `plan.md` (tehnični načrt), `tasks.md` (naloge). Delaj po `tasks.md` in sproti odkljukaj opravljene naloge.

## Postopek za novo funkcionalnost

1. Preberi `spec.md` in povezano zgodbo v `docs/05`.
2. Napiši `plan.md` (katere datoteke, končne točke, komponente in testi). Počakaj, da ga uporabnik potrdi.
3. Načrt razdeli na majhne naloge v `tasks.md` (`- [ ]`).
4. Implementiraj nalogo za nalogo, skupaj s testi. Uporabi skill `nova-api-koncna-tocka` za backend in `nova-stran` za frontend.

## Konvencije

- Imena razredov, metod in spremenljivk so slovenska, brez šumnikov (`Narocilo`, `PridobiSeznamAsync`). Besedila za uporabnika so slovenska s šumniki.
- Controller samo kliče Bll in rezultat preslika v odgovor HTTP. Pravila so v Bll.
- Async metode sprejmejo `CancellationToken`.
- Backend testi ne uporabljajo baze. Testiraj pravila, ki se preverijo pred dostopom do baze, in validacijo DTO (vzorec: `PoslovnaPravilaTests.cs`).
- Frontend kliče API samo prek `apiFetch` v `features/<področje>/api/`. Validacija obrazca je v `validation/` in ima test `*.test.ts` (Vitest).
- C# ima zamik 4 presledke (`.editorconfig`), TypeScript sledi ESLint.
- Koda naj bo čim preprostejša. Ne dodajaj plasti, možnosti ali knjižnic, ki jih naloga ne zahteva.

## Pred oddajo spremembe

1. Poženi lint in teste za vse dele, ki si jih spremenil (ukazi zgoraj). Vse mora uspeti.
2. Napako popravi v kodi. Ne izklapljaj pravil linterja in ne briši ali preskakuj testov.
3. Na kratko povej, kaj si spremenil in katere ukaze si pognal.

## Brez izrecne potrditve uporabnika ne spreminjaj

- `backend/Data/Migrations/` (in ne ustvarjaj novih migracij)
- `.github/workflows/`
- `docker-compose.yml`, `docker/`, `Dockerfile`
- `.env.example`, `appsettings*.json`, `Properties/launchSettings.json`
- odvisnosti v `package.json` in `*.csproj` (nova knjižnica = vprašaj)
- `AGENTS.md`, `CLAUDE.md`, `.claude/`, `.mcp.json`

## Varnost

Omejitve so nastavljene v `.claude/settings.json`:

- Agent ne bere `.env` (gesla) in zasebnih ključev (`*.pem`, `*.key`, `*.pfx`). Ukazi lupine, ki omenjajo `.env`, so prepovedani.
- Prepovedani ukazi: `rm -rf`, `git push` (tudi `--force`), `git commit`, `git reset --hard`. Commit, push in pull request naredi uporabnik.
- Za `rm` in urejanje zaščitenih datotek (seznam zgoraj) Claude Code vpraša uporabnika.
- Po vsakem urejanju datoteke `.ts` ali `.tsx` v `frontend/src` ali datoteke `.cs` hook (`.claude/hooks/format.mjs`) zažene `eslint --fix` ali `dotnet format whitespace`. Če hook javi napako, jo popravi.

## MCP

- `playwright` (`.mcp.json`) – brskalnik Microsoft Edge za preverjanje strani na http://localhost:5173. V Keycloak se v odprtem oknu prijavi uporabnik sam. Agent gesel ne vpisuje.
- `strojninalog` (`.mcp.json`) – orodja za stroje prek API backenda. Rabi zagnano aplikacijo in skrivnost v `mcp-server/.env`, ki jo pripravi uporabnik (agent je ne bere). Opis v `mcp-server/README.md`.
