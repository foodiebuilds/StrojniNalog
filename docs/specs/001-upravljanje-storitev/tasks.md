# 001 – Upravljanje ponudbe storitev: naloge

Načrt: `plan.md` (potrjen). Naloge so v vrstnem redu izvedbe. Opravljeno nalogo odkljukaj (`- [x]`).

## Backend

- [x] **1. Izhodni DTO z aktivnostjo.** `VrstaStoritveDto` dobi `public bool Aktivna { get; init; }`, `PridobiAktivneStoritveAsync` v `Select` nastavi `Aktivna = x.Aktivna`.
  - `backend/DTO/Storitve/VrstaStoritveDto.cs`
  - `backend/Bll/NarociloBll.cs`
- [x] **2. Vhodni DTO in testi validacije.** `ShraniVrstoStoritveDto` z `[Required(ErrorMessage = "Vnesite naziv storitve.")] Naziv`, `string? Opis` in `bool Aktivna`. Testa `StoritevBrezNazivaNiVeljavna` (`[Theory]` z `""` in `"   "`) in `StoritevBrezOpisaJeVeljavna`.
  - `backend/DTO/Storitve/ShraniVrstoStoritveDto.cs` (nova)
  - `tests/StrojniNalog.Api.Tests/VarnostInValidacijaTests.cs`
- [x] **3. Bll.** `VrstaStoritveBll` s `PridobiVseAsync` (po nazivu), `UstvariAsync` (trim, prazen opis → `null`, `Aktivna = true`) in `PosodobiAsync` (`ExecuteUpdateAsync`, vrne `false`, ko storitev ne obstaja). Registracija `AddScoped<VrstaStoritveBll>()`.
  - `backend/Bll/VrstaStoritveBll.cs` (nova)
  - `backend/Program.cs`
- [x] **4. Končne točke in test pravic.** V controller dodaj `VrstaStoritveBll` ter akcije `Seznam` (`GET`), `Ustvari` (`POST`, 201) in `Posodobi` (`PUT {id:int}`, 204 ali 404 »Storitev ne obstaja.«), vse z `[Authorize(Roles = AppRoles.Organizator)]`. Dodaj test `UrejanjeStoritevJeDovoljenoSamoOrganizatorju` (refleksija na `AuthorizeAttribute.Roles`).
  - `backend/Controllers/VrsteStoritevController.cs`
  - `tests/StrojniNalog.Api.Tests/VarnostInValidacijaTests.cs`
- [x] **5. Začetni podatki.** Storitve se dodajo samo, ko je tabela prazna (`if (!context.VrsteStoritev.Any()) AddRange`). Del za stroje ostane enak.
  - `backend/Data/DatabaseSeeder.cs`
- [x] **6. Primeri klicev.** V `storitve.http` dodaj klice: seznam, ustvarjanje, ustvarjanje z nazivom `"   "` (400), deaktivacijo, ponovno aktivacijo, neobstoječ `id` (404) in seznam z žetonom naročnika (403).
  - `backend/Requests/storitve.http` (nova)

## Frontend

- [x] **7. Modela.** `VrstaStoritve` dobi `aktivna: boolean`. Dodaj `StoritevFormValues { naziv, opis, aktivna }` in `StoritevFormErrors { naziv? }`.
  - `frontend/src/features/narocila/models/vrstaStoritve.ts`
  - `frontend/src/features/storitve/models/storitevForm.ts` (nova)
- [x] **8. Validacija s testom.** `validirajStoritev(values)` za prazen naziv ali naziv iz presledkov vrne »Vnesite naziv storitve.«. Test: manjkajoč naziv (`''`, `'   '`) in veljavna storitev brez opisa.
  - `frontend/src/features/storitve/validation/storitevValidation.ts` (nova)
  - `frontend/src/features/storitve/validation/storitevValidation.test.ts` (nova)
- [x] **9. API.** `pridobiStoritve`, `ustvariStoritev` in `posodobiStoritev` z `apiFetch` in `readApiError`, vsaka s `signal?: AbortSignal`.
  - `frontend/src/features/storitve/api/storitveApi.ts` (nova)
- [x] **10. Hook.** `useStoritve()` vrne `{ storitve, loading, error, osvezi }` in uporablja `AbortController` (vzorec `useAktivneStoritve.ts`).
  - `frontend/src/features/storitve/hooks/useStoritve.ts` (nova)
- [x] **11. Obrazec.** `StoritevForm` ima polja naziv (`InputField`), opis (`TextareaField`) in stanje (`SelectField`, samo pri urejanju) ter gumba »Shrani« in »Prekliči«. Validira in pokliče API, ob uspehu pa `onShranjeno()`. Napake prikaže tako: 400 pri nazivu, 403 in 404 kot sporočilo obrazca, sicer `error.message`.
  - `frontend/src/features/storitve/components/StoritevForm.tsx` (nova)
- [x] **12. Stran.** `StoritvePage` ima tabelo (naziv, opis, `StatusBadge` Aktivna/Neaktivna, gumb »Uredi«) in `StoritevForm` s `key` za ponastavitev. Prikaže tudi `LoadingState`, `EmptyState` in napako nalaganja. CSS uvozi izrecno: `import '../../narocila/components/NarocilaSeznam.css'`.
  - `frontend/src/features/storitve/pages/StoritvePage.tsx` (nova)
- [x] **13. Pot in meni.** Pot `/storitve` dodaj v obstoječi blok `ProtectedRoute allowedRoles={['organizator']}`. V meniju dodaj `isOrganizator` in povezavo »Storitve«.
  - `frontend/src/app/AppRoutes.tsx`
  - `frontend/src/components/layout/AppNavigation.tsx`

## Preverjanje

- [x] **14. Preverjanje (razdelek »Preverjanje« v `plan.md`).** Vse mora uspeti.
  - [x] `dotnet format backend/StrojniNalog.Api.csproj --verify-no-changes`
  - [x] `dotnet format tests/StrojniNalog.Api.Tests/StrojniNalog.Api.Tests.csproj --verify-no-changes`
  - [x] `dotnet test tests/StrojniNalog.Api.Tests`
  - [x] `dotnet build backend/StrojniNalog.Api.csproj`
  - [x] `cd frontend && npm run lint && npm test && npm run build`
  - [x] Ročno, ko aplikacija teče (`.env` pripravi uporabnik, v Keycloak se prijavi uporabnik): klici iz `backend/Requests/storitve.http` in `narocila.http` (oddaja z neaktivno storitvijo → 400, po ponovni aktivaciji → 201). S Playwright na http://localhost:5173 preveri SK1–SK5 in zahtevo 7 iz tabele pokritosti v `plan.md`.
  - Opomba: uporabniški vmesnik je preverjen s Playwright MCP (organizator B1–B5, naročnik C1–C3). Pravila API (403 za naročnika in izvajalca, 400 pri oddaji naročila z neaktivno storitvijo, SK4 → 201, SK5 z deaktivirano storitvijo, zahteva 7 po ponovnem zagonu) so namesto ročnih klicev iz `.http` preverjena z ločenim avtomatskim testom API na delujočem backendu s pravo bazo PostgreSQL in testnimi žetoni (26/26, 8. 12. 2026).
