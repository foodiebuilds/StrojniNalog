# 002 – Vodenje razpoložljivosti strojev: tehnični načrt

Zahteve: `spec.md`, zgodba US-09 v `docs/05-uporabniske-zgodbe.md`. Stanje: potrjen.

## Pristop

Model `Stroj` že ima `Oznaka` (indeks UNIQUE `IX_Stroji_Oznaka`), `Naziv`, `Opis` in `Razpolozljiv`. Priprava naloga razpoložljivost že upošteva (`GET /api/stroji/razpolozljivi` in `DelovniNalogBll.PripraviAsync`). `StrojiController` je že v celoti omejen na organizatorja. Urejanje dodamo po vzorcu US-08: tri akcije v obstoječem controllerju, tri metode v obstoječem `StrojBll`, en vhodni DTO, en enum, eno stran in popravek v `DatabaseSeeder`. Glede na US-08 je novo samo preverjanje enolične oznake. Model in baza ostaneta enaka.

## Backend

### Končne točke (`Controllers/StrojiController.cs`, pot `api/stroji`)

Atribut `[Authorize(Roles = AppRoles.Organizator)]` je že na razredu in velja za vse nove akcije. Akcije ne dobijo svojega `[Authorize]`.

| Akcija | Metoda in pot | Vloga | Vhod | Odgovori |
| --- | --- | --- | --- | --- |
| `Seznam` (nova) | `GET /api/stroji` | organizator | – | 200 `StrojDto[]` (vsi stroji, po oznaki), 401, 403 |
| `Ustvari` (nova) | `POST /api/stroji` | organizator | `ShraniStrojDto` | 201 `StrojDto` (`razpolozljiv: true`), 400 `ValidationProblem`, 401, 403 |
| `Posodobi` (nova) | `PUT /api/stroji/{id:int}` | organizator | `ShraniStrojDto` | 204, 400 `ValidationProblem`, 404 `Problem` (»Stroj ne obstaja.«), 401, 403 |
| `Razpolozljivi` (obstoječa) | `GET /api/stroji/razpolozljivi` | organizator | – | 200; pot, pravice in filter ostanejo, odgovor dobi polji `opis` in `razpolozljiv` |

- 400 pri `Ustvari` in `Posodobi`: manjkajoča oznaka ali naziv (samodejno iz `[Required]`) ali zasedena oznaka. Zasedena oznaka je napaka v polju, zato `ValidationProblem` s ključem `Oznaka` in sporočilom »Stroj s to oznako že obstaja.« (vzorec `NapakaPolja` v `DelovniNalogiController`), ne 409.
- Zasebna metoda `OznakaZeObstaja()` v controllerju (`ModelState.AddModelError` + `ValidationProblem`), ker jo kličeta obe akciji.
- Končne točke DELETE ni. Stroj se označi kot nerazpoložljiv s `PUT` in `razpolozljiv: false`.

### DTO (`DTO/Stroji/`)

- `StrojDto` (obstoječ) dobi `public string? Opis { get; init; }` in `public bool Razpolozljiv { get; init; }`. `PridobiRazpolozljiveAsync` ju doda v `Select`. En izhodni DTO za seznam in razpoložljive stroje, kot `VrstaStoritveDto` v US-08.
- `ShraniStrojDto` (nov, isti za POST in PUT):
  - `[Required(ErrorMessage = "Vnesite oznako stroja.")] public string Oznaka { get; set; } = string.Empty;`
  - `[Required(ErrorMessage = "Vnesite naziv stroja.")] public string Naziv { get; set; } = string.Empty;`
  - `public string? Opis { get; set; }`
  - `public bool Razpolozljiv { get; set; }`, ki ga `POST` ne upošteva, ker je nov stroj vedno razpoložljiv.
  - `[Required]` zavrne tudi niz iz samih presledkov (potrjeno s testom v US-08).

### Bll

`Bll/Enums/ShranjevanjeStrojaRezultat.cs` (nov): `Uspeh`, `NeObstaja`, `OznakaZeObstaja`.

`Bll/StrojBll.cs` (obstoječ, že registriran v `Program.cs`) dobi tri metode. Zadnji parameter je `CancellationToken cancellationToken = default`.

- `PridobiVseAsync` → `List<StrojDto>`: `AsNoTracking()`, `OrderBy(x => x.Oznaka)`, `Select` v DTO.
- `UstvariAsync(ShraniStrojDto dto)` → `StrojDto?`: oznaka in naziv `Trim()`, opis iz praznega niza ali presledkov postane `null`, sicer `Trim()` (kot `PocistiOpis` v `VrstaStoritveBll`). Če `AnyAsync(x => x.Oznaka == oznaka)`, vrne `null` (oznaka zasedena). Sicer doda stroj z `Razpolozljiv = true` in vrne DTO.
- `PosodobiAsync(int id, ShraniStrojDto dto)` → `ShranjevanjeStrojaRezultat`: `FindAsync(id)` je `null` → `NeObstaja`; `AnyAsync(x => x.Oznaka == oznaka && x.Id != id)` → `OznakaZeObstaja`; sicer nastavi štiri polja in `SaveChangesAsync` → `Uspeh`. Stroj lahko shrani svojo nespremenjeno oznako.
  - Namesto `ExecuteUpdateAsync` (US-08) sledena entiteta, da neobstoječ stroj vrne 404 tudi, ko je oznaka zasedena.
- Oznaka se primerja po `Trim()` natančno, z razlikovanjem velikih in malih črk, enako kot indeks UNIQUE v PostgreSQL.
- Komentar v kodi: `shortcut: sočasni shranjevanji z isto oznako → drugo pade na IX_Stroji_Oznaka (500, podvojitve ni); ulov UniqueViolation kot v DelovniNalogBll, če se pojavi v praksi.`

### Začetni podatki (`Data/DatabaseSeeder.cs`)

Zanko `foreach` za stroje zamenja vzorec storitev (zahteva 9):

```cs
// Samo v prazno tabelo, da se stroj s spremenjeno oznako ne vrne s staro oznako.
if (!context.Stroji.Any())
    context.Stroji.AddRange(stroji);
```

### Primer klica (`Requests/stroji.http`, obstoječ, dopolnjen)

Obstoječi klic ostane. Dodamo: seznam, nov stroj, nov stroj z `"oznaka": "   "` (400), nov stroj z oznako `" BAG-01 "` (400, preveri tudi primerjavo brez presledkov), označitev nerazpoložljivosti in vrnitev (`PUT`), posodobitev neobstoječega `id` (404), seznam z žetonom naročnika (403). Zavrnitev naloga z nerazpoložljivim strojem preveri obstoječi klic »Priprava delovnega naloga« v `delovniNalogi.http`, kjer `strojId` nastaviš na nerazpoložljiv stroj.

### Testi (`tests/StrojniNalog.Api.Tests/VarnostInValidacijaTests.cs`, brez baze)

- `StrojBrezOznakeAliNazivaNiVeljaven` – `[Theory]`: (`""`, `"Bager"`), (`"   "`, `"Bager"`) → »Vnesite oznako stroja.«; (`"BAG-02"`, `""`), (`"BAG-02"`, `"   "`) → »Vnesite naziv stroja.« `Validator.TryValidateObject` vrne `false` in pričakovano sporočilo.
- `StrojBrezOpisaJeVeljaven` – oznaka in naziv, brez napak.
- `UrejanjeStrojevJeDovoljenoSamoOrganizatorju` – `[Fact]`: `AuthorizeAttribute` na razredu `StrojiController` ima `Roles == AppRoles.Organizator` in nobena javna metoda nima `[AllowAnonymous]`.

Enolična oznaka rabi bazo, zato zanjo ni avtomatskega testa (testi backenda ne uporabljajo baze). Preveri se z `stroji.http` in s Playwright.

## Frontend

### Mapa `features/stroji/` (nova)

| Datoteka | Vsebina |
| --- | --- |
| `api/strojiApi.ts` | `pridobiStroje(signal?)`, `ustvariStroj(podatki, signal?)`, `posodobiStroj(id, podatki, signal?)` z `apiFetch` in `readApiError` (vzorec `storitveApi.ts`) |
| `models/strojForm.ts` | `StrojFormValues { oznaka: string; naziv: string; opis: string; razpolozljiv: boolean }`, `StrojFormErrors { oznaka?: string; naziv?: string }`. Obrezane vrednosti so hkrati telo zahteve. |
| `hooks/useStroji.ts` | `{ stroji, loading, error, osvezi }` z `AbortController` (vzorec `useStoritve.ts`) |
| `validation/strojValidation.ts` | `validirajStroj(values)`: oznaka prazna ali iz presledkov → `oznaka: 'Vnesite oznako stroja.'`, enako naziv → `naziv: 'Vnesite naziv stroja.'` |
| `validation/strojValidation.test.ts` | Vitest, glej Testi |
| `components/StrojForm.tsx` | Kot `StoritevForm`: `InputField` Oznaka in Naziv (obvezna), `TextareaField` Opis, `SelectField` »Razpoložljivost« (Razpoložljiv/Nerazpoložljiv, samo pri urejanju, namig »Nerazpoložljivega stroja ni mogoče izbrati pri pripravi novega naloga.«), `Button` »Shrani« in pri urejanju »Prekliči«. Napake API: 400 → sporočila iz `error.errors` po ključu (`oznaka`, `naziv`, brez razlikovanja velikih črk) k poljema, če ključa ni, prvo sporočilo kot napaka obrazca; 403 → »Za urejanje strojev nimate dovoljenja.«; 404 → »Stroj ne obstaja. Osvežite seznam.«; drugo → `error.message`. CSS: `import '../../narocila/components/NarociloForm.css'` (kot US-08). |
| `pages/StrojiPage.tsx` | Naslov »Stroji«, `StrojForm` v `Card` s `key` za ponastavitev, tabela (oznaka, naziv, opis, `StatusBadge` Razpoložljiv `success` / Nerazpoložljiv `warning`, gumb »Uredi«). `LoadingState`, `EmptyState`, napaka nalaganja z »Poskusi ponovno«. CSS: `import '../../narocila/components/NarocilaSeznam.css'`. Nove datoteke CSS ni. |

Tip `Stroj` (`features/delovni-nalogi/models/stroj.ts`) dobi `opis: string | null` in `razpolozljiv: boolean`. Uporabljata ga `delovni-nalogi` in `stroji` (uvoz med področji, kot `storitve` uvaža `VrstaStoritve` iz `narocila`).

### Pot in meni

- `app/AppRoutes.tsx`: `<Route path="/stroji" element={<StrojiPage />} />` v obstoječi blok `ProtectedRoute allowedRoles={['organizator']}`.
- `components/layout/AppNavigation.tsx`: `{isOrganizator && <NavLink to="/stroji">Stroji</NavLink>}`. Spremenljivka `isOrganizator` že obstaja.

### Testi (`strojValidation.test.ts`)

- `označi manjkajočo oznako`: `''` in `'   '` vrneta napako pri oznaki.
- `označi manjkajoč naziv`: `''` in `'   '` vrneta napako pri nazivu.
- `sprejme stroj brez opisa`: veljavna oznaka in naziv, prazen opis → `{}`.

## Sprejemni kriteriji → pokritost

SK3–SK5 in enolična oznaka rabijo bazo, zato zanje ni avtomatskega testa. Preverijo se ročno z `.http` in s Playwright.

| Kriterij | Kje | Kako preverjeno |
| --- | --- | --- |
| SK1 Samo organizator ustvari stroj in ureja oznako, naziv, opis in razpoložljivost | **Obstoječe:** `[Authorize(Roles = AppRoles.Organizator)]` na `StrojiController`. Novo: `Ustvari`, `Posodobi` (vsa štiri polja v `ShraniStrojDto`), pot `/stroji` in povezava samo za organizatorja | Test `UrejanjeStrojevJeDovoljenoSamoOrganizatorju`; `stroji.http` z žetonom naročnika → 403; Playwright: naročnik in izvajalec nimata povezave »Stroji« |
| SK2 Manjkajoča oznaka ali naziv oziroma zasedena oznaka prepreči shranjevanje in sproži sporočilo | `[Required]` v `ShraniStrojDto`; `StrojBll` (`null` / `OznakaZeObstaja`) → 400 pri `Oznaka`; `strojValidation.ts`; `StrojForm` pokaže napako pri polju | Test `StrojBrezOznakeAliNazivaNiVeljaven`; `strojValidation.test.ts`; `stroji.http` (oznaka `"   "`, oznaka `" BAG-01 "`) → 400; Playwright: zasedena oznaka pokaže »Stroj s to oznako že obstaja.« |
| SK3 Nerazpoložljiv stroj ni na voljo za nov nalog, neposredna zahteva je zavrnjena | **Obstoječe:** `PridobiRazpolozljiveAsync` filtrira `Razpolozljiv`; `DelovniNalogBll.PripraviAsync` vrne `NeveljavenStroj` → 400 »Izberite obstoječ in razpoložljiv stroj.« | `.http`: po označitvi ga `/razpolozljivi` ne vrne, `POST /api/delovni-nalogi` z njegovim `strojId` → 400; Playwright: stroja ni v izbiri pri pripravi naloga |
| SK4 Po `Razpolozljiv = true` je stroj znova dodeljiv, če je prost v terminu | **Obstoječe:** isti filter in `ZasedenostBll`; novo je samo `PUT` z `razpolozljiv: true` | `.http`: `/razpolozljivi` ga vrne, priprava naloga v prostem terminu → 201 |
| SK5 Označitev ne izbriše nalogov ali povezave s strojem | `PUT` spremeni samo vrstico v `Stroji`; DELETE ni; FK `DelovniNalog → Stroj` ima `Restrict`; **obstoječe:** seznam in podrobnosti nalogov berejo `Stroj.Oznaka – Naziv` brez filtra razpoložljivosti | Playwright ali `.http`: obstoječi nalog po označitvi še kaže stroj |
| Zahteva 1: seznam vseh strojev z razpoložljivostjo | `GET /api/stroji`, tabela na `StrojiPage` | `stroji.http`; Playwright |
| Zahteva 2: nov stroj je razpoložljiv | `UstvariAsync` nastavi `Razpolozljiv = true` | `stroji.http`: odgovor 201 ima `razpolozljiv: true` |
| Zahteva 4: oznaka se primerja brez presledkov na začetku in koncu | `Trim()` v `StrojBll` pred preverjanjem in shranjevanjem | `stroji.http` z `" BAG-01 "` → 400 |
| Zahteva 9: začetni podatki samo v prazno tabelo | `DatabaseSeeder` | Ročno: `BAG-01` preimenuj v `BAG-02`, znova zaženi backend, `BAG-01` se ne vrne |

## Kaj se ne spreminja

- Model `Stroj`, `StrojConfiguration`, `AppDbContext`, model `DelovniNalog`.
- `backend/Data/Migrations/`: brez nove migracije.
- `GET /api/stroji/razpolozljivi`: pot, pravice in filter. Odgovor dobi le polji `opis` in `razpolozljiv`.
- `DelovniNalogBll`, `ZasedenostBll`, `DelovniNalogiController`, `PripravaNalogaForm` in ostale strani v `features/delovni-nalogi/`.
- Začetni podatki storitev.
- Brez novih knjižnic in brez sprememb zaščitenih datotek iz `AGENTS.md`.

## Skilla

- `nova-api-koncna-tocka`: DTO, Bll z enumom, controller, `Requests/stroji.http`, testi brez baze in ukazi za preverjanje backenda. Odstopanji: Bll nima pravila pred dostopom do baze (manjkajoče vrednosti zavrne `[Required]`, enolična oznaka rabi bazo), zato ni testa v `PoslovnaPravilaTests.cs`. Akcije nimajo svojega `[Authorize]`, ker ga ima razred.
- `nova-stran`: mapa `features/stroji/`, API, hook, validacija s testom, obrazec, stran, pot, meni in preverjanje s Playwright. Odstopanje: brez `mapXxxApiErrors.ts`, dve polji preslika `StrojForm` sam (kot `StoritevForm` v US-08).

## Preverjanje

- `dotnet format backend/StrojniNalog.Api.csproj --verify-no-changes`
- `dotnet format tests/StrojniNalog.Api.Tests/StrojniNalog.Api.Tests.csproj --verify-no-changes`
- `dotnet test tests/StrojniNalog.Api.Tests`
- `dotnet build backend/StrojniNalog.Api.csproj`
- `cd frontend && npm run lint && npm test && npm run build`
- Ročno, ko aplikacija teče (`.env` pripravi uporabnik): `stroji.http` in Playwright na http://localhost:5173. V Keycloak se kot organizator in naročnik prijavi uporabnik.

## Predpostavke (potrdil uporabnik)

- Oznaka razlikuje velike in male črke (`BAG-01` in `bag-01` sta različni), enako kot indeks UNIQUE. `spec.md` zahteva samo primerjavo brez presledkov.
- Zasedena oznaka vrne 400 `ValidationProblem` pri polju `Oznaka`, ne 409.
- Sočasno shranjevanje iste oznake ni ujeto (redek 500, indeks prepreči podvojitev).
- Sprememba oznake ali naziva se pokaže tudi na obstoječih nalogih, ker ti berejo trenutne podatke stroja (model ne hrani kopije).
- Oznaka, naziv in opis nimajo omejitve dolžine (stolpci `text`, model se ne spreminja).
