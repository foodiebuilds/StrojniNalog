# 002 – Vodenje razpoložljivosti strojev: naloge

Načrt: `plan.md` (potrjen). Naloge so v vrstnem redu izvedbe. Opravljeno nalogo odkljukaj (`- [x]`).

## Backend

- [x] **1. Izhodni DTO z opisom in razpoložljivostjo.** `StrojDto` dobi `public string? Opis { get; init; }` in `public bool Razpolozljiv { get; init; }`, `PridobiRazpolozljiveAsync` ju nastavi v `Select`.
  - `backend/DTO/Stroji/StrojDto.cs`
  - `backend/Bll/StrojBll.cs`
- [x] **2. Vhodni DTO in testi validacije.** `ShraniStrojDto` z `[Required(ErrorMessage = "Vnesite oznako stroja.")] Oznaka`, `[Required(ErrorMessage = "Vnesite naziv stroja.")] Naziv`, `string? Opis` in `bool Razpolozljiv`. Testa `StrojBrezOznakeAliNazivaNiVeljaven` (`[Theory]`: oznaka `""` in `"   "` → sporočilo za oznako, naziv `""` in `"   "` → sporočilo za naziv) in `StrojBrezOpisaJeVeljaven`.
  - `backend/DTO/Stroji/ShraniStrojDto.cs` (nova)
  - `tests/StrojniNalog.Api.Tests/VarnostInValidacijaTests.cs`
- [x] **3. Enum in Bll.** Enum `ShranjevanjeStrojaRezultat` (`Uspeh`, `NeObstaja`, `OznakaZeObstaja`). `StrojBll` dobi `PridobiVseAsync` (vsi stroji po oznaki), `UstvariAsync` (trim oznake in naziva, prazen opis → `null`, zasedena oznaka → `null`, sicer `Razpolozljiv = true` in DTO) in `PosodobiAsync` (`FindAsync` → `NeObstaja`, oznaka pri drugem stroju → `OznakaZeObstaja`, sicer štiri polja in `SaveChangesAsync` → `Uspeh`). Komentar `shortcut:` za sočasno shranjevanje iste oznake. `Program.cs` se ne spremeni, `StrojBll` je že registriran.
  - `backend/Bll/Enums/ShranjevanjeStrojaRezultat.cs` (nova)
  - `backend/Bll/StrojBll.cs`
- [x] **4. Končne točke in test pravic.** V controller dodaj akcije `Seznam` (`GET`), `Ustvari` (`POST`, 201 ali 400 pri `Oznaka`) in `Posodobi` (`PUT {id:int}`, 204, 404 »Stroj ne obstaja.« ali 400 pri `Oznaka`). Zasebna metoda `OznakaZeObstaja()` vrne `ValidationProblem` s sporočilom »Stroj s to oznako že obstaja.«. Akcije nimajo svojega `[Authorize]`, velja tisti na razredu. Test `UrejanjeStrojevJeDovoljenoSamoOrganizatorju` (`[Fact]`: `AuthorizeAttribute.Roles` na razredu je `AppRoles.Organizator`, nobena javna metoda nima `[AllowAnonymous]`).
  - `backend/Controllers/StrojiController.cs`
  - `tests/StrojniNalog.Api.Tests/VarnostInValidacijaTests.cs`
- [x] **5. Začetni podatki.** Zanko `foreach` za stroje zamenja `if (!context.Stroji.Any()) context.Stroji.AddRange(stroji);` s komentarjem, zakaj. Del za storitve ostane enak.
  - `backend/Data/DatabaseSeeder.cs`
- [x] **6. Primeri klicev.** Obstoječi klic ostane. Dodaj: seznam, nov stroj, nov stroj z oznako `"   "` (400), nov stroj z oznako `" BAG-01 "` (400), označitev nerazpoložljivosti, vrnitev razpoložljivosti, neobstoječ `id` (404) in seznam z žetonom naročnika (403).
  - `backend/Requests/stroji.http`

## Frontend

- [x] **7. Modela.** `Stroj` dobi `opis: string | null` in `razpolozljiv: boolean`. Dodaj `StrojFormValues { oznaka, naziv, opis, razpolozljiv }` in `StrojFormErrors { oznaka?, naziv? }`.
  - `frontend/src/features/delovni-nalogi/models/stroj.ts`
  - `frontend/src/features/stroji/models/strojForm.ts` (nova)
- [x] **8. Validacija s testom.** `validirajStroj(values)` za prazno oznako ali oznako iz presledkov vrne »Vnesite oznako stroja.«, za naziv »Vnesite naziv stroja.«. Test: manjkajoča oznaka (`''`, `'   '`), manjkajoč naziv (`''`, `'   '`) in veljaven stroj brez opisa.
  - `frontend/src/features/stroji/validation/strojValidation.ts` (nova)
  - `frontend/src/features/stroji/validation/strojValidation.test.ts` (nova)
- [x] **9. API.** `pridobiStroje`, `ustvariStroj` in `posodobiStroj` z `apiFetch` in `readApiError`, vsaka s `signal?: AbortSignal`.
  - `frontend/src/features/stroji/api/strojiApi.ts` (nova)
- [x] **10. Hook.** `useStroji()` vrne `{ stroji, loading, error, osvezi }` in uporablja `AbortController` (vzorec `useStoritve.ts`).
  - `frontend/src/features/stroji/hooks/useStroji.ts` (nova)
- [x] **11. Obrazec.** `StrojForm` ima polja oznaka in naziv (`InputField`, obvezna), opis (`TextareaField`) in razpoložljivost (`SelectField` z namigom, samo pri urejanju) ter gumba »Shrani« in »Prekliči«. Validira in pokliče API, ob uspehu pa `onShranjeno()`. Napake: 400 po ključu (`oznaka`, `naziv`, brez razlikovanja velikih črk) k polju, sicer prvo sporočilo kot napaka obrazca; 403 in 404 kot sporočilo obrazca; sicer `error.message`. CSS: `import '../../narocila/components/NarociloForm.css'`.
  - `frontend/src/features/stroji/components/StrojForm.tsx` (nova)
- [x] **12. Stran.** `StrojiPage` ima tabelo (oznaka, naziv, opis, `StatusBadge` Razpoložljiv `success` / Nerazpoložljiv `warning`, gumb »Uredi«) in `StrojForm` s `key` za ponastavitev. Prikaže tudi `LoadingState`, `EmptyState` in napako nalaganja. CSS: `import '../../narocila/components/NarocilaSeznam.css'`.
  - `frontend/src/features/stroji/pages/StrojiPage.tsx` (nova)
- [x] **13. Pot in meni.** Pot `/stroji` dodaj v obstoječi blok `ProtectedRoute allowedRoles={['organizator']}`. V meniju dodaj povezavo »Stroji« pod obstoječim `isOrganizator`.
  - `frontend/src/app/AppRoutes.tsx`
  - `frontend/src/components/layout/AppNavigation.tsx`

## Dokumentacija

- [x] **14. Trenutno stanje v README.** V razdelku »Trenutno stanje« ob MVP US-01–US-07 navedi še US-08 (upravljanje ponudbe storitev) in US-09 (vodenje razpoložljivosti strojev) kot funkcionalnosti po MVP (`docs/02`: funkcionalnosti 8–12 so »Kasneje«, izven MVP).
  - `README.md`
- [x] **15. Zahteve okolja v AGENTS.md.** Kratko dodaj: .NET SDK 10, Node.js 24 z npm, Docker z Docker Compose za zagon aplikacije (vir: `README.md`, vrstici 36 in 116). `AGENTS.md` je zaščitena datoteka, urejanje potrdi uporabnik.
  - `AGENTS.md`

## Preverjanje

- [x] **16. Preverjanje (razdelek »Preverjanje« v `plan.md`).** Vse mora uspeti.
  - [x] `dotnet format backend/StrojniNalog.Api.csproj --verify-no-changes`
  - [x] `dotnet format tests/StrojniNalog.Api.Tests/StrojniNalog.Api.Tests.csproj --verify-no-changes`
  - [x] `dotnet test tests/StrojniNalog.Api.Tests`
  - [x] `dotnet build backend/StrojniNalog.Api.csproj`
  - [x] `cd frontend && npm run lint && npm test && npm run build`
  - [x] Ročno, ko aplikacija teče (`.env` pripravi uporabnik, v Keycloak se prijavi uporabnik): klici iz `backend/Requests/stroji.http` in `delovniNalogi.http` (priprava naloga z nerazpoložljivim strojem → 400, po vrnitvi razpoložljivosti in v prostem terminu → 201). S Playwright na http://localhost:5173 preveri SK1–SK5 ter zahteve 1, 2, 4 in 9 iz tabele pokritosti v `plan.md`.
  - Opomba: klici API (SK1–SK5, zahteve 1–4 in 9) so preverjeni na pravi bazi, 38/38 (`RIRS-CLAUDE/N7/reports/04-claude-preverjanje.md`). Uporabniški vmesnik je preverjen s Playwright MCP, organizator B1–B5 in B7, naročnik C1 (`RIRS-CLAUDE/N7/reports/04-rocno.md`, 9. 12. 2026). B6 (SK3 na strani priprave naloga) ni bil izveden, ker ni bilo potrjenega naročila brez naloga. SK3 je zato preverjen samo prek API v `04-claude-preverjanje.md`, kar je sprejel uporabnik.
