# 001 – Upravljanje ponudbe storitev: tehnični načrt

Zahteve: `spec.md`, zgodba US-08 v `docs/05-uporabniske-zgodbe.md`. Stanje: potrjen.

## Pristop

Model `VrstaStoritve` že ima `Naziv`, `Opis` in `Aktivna`. Oddaja naročila aktivnost že upošteva (`/aktivne` in `OddajAsync`). Dodamo samo urejanje za organizatorja: tri končne točke, eno stran in popravek v `DatabaseSeeder`. Model in baza ostaneta enaka.

## Backend

### Končne točke (`Controllers/VrsteStoritevController.cs`, pot `api/vrste-storitev`)

| Akcija | Metoda in pot | Vloga | Vhod | Odgovori |
| --- | --- | --- | --- | --- |
| `Seznam` (nova) | `GET /api/vrste-storitev` | organizator | – | 200 `VrstaStoritveDto[]` (vse storitve, po nazivu), 401, 403 |
| `Ustvari` (nova) | `POST /api/vrste-storitev` | organizator | `ShraniVrstoStoritveDto` | 201 `VrstaStoritveDto` (`aktivna: true`), 400 `ValidationProblem`, 401, 403 |
| `Posodobi` (nova) | `PUT /api/vrste-storitev/{id:int}` | organizator | `ShraniVrstoStoritveDto` | 204, 400 `ValidationProblem`, 404 `Problem` (»Storitev ne obstaja.«), 401, 403 |
| `Aktivne` (obstoječa) | `GET /api/vrste-storitev/aktivne` | vsak prijavljen | – | 200, pot, pravice in filter ostanejo; odgovor dobi polje `aktivna` |

- `[Authorize]` na razredu ostane (za `Aktivne`), nove akcije imajo `[Authorize(Roles = AppRoles.Organizator)]`.
- Controller dobi v konstruktorju še `VrstaStoritveBll`. Rezultat samo preslika v odgovor: `null`/`false` iz Bll → 404.
- Končne točke DELETE ni. Storitev se deaktivira s `PUT` in `aktivna: false`.

### DTO (`DTO/Storitve/`)

- `VrstaStoritveDto` (obstoječ) dobi `public bool Aktivna { get; init; }`. `NarociloBll.PridobiAktivneStoritveAsync` doda `Aktivna = x.Aktivna`.
- `ShraniVrstoStoritveDto` (nov, isti za POST in PUT):
  - `[Required(ErrorMessage = "Vnesite naziv storitve.")] public string Naziv { get; set; } = string.Empty;` `[Required]` zavrne tudi niz iz samih presledkov (`AllowEmptyStrings = false`), kar potrdi test.
  - `public string? Opis { get; set; }`
  - `public bool Aktivna { get; set; }`, ki ga `POST` ne upošteva, ker je nova storitev vedno aktivna.

### Bll (`Bll/VrstaStoritveBll.cs`, nov, `AddScoped` v `Program.cs`)

Primarni konstruktor z `AppDbContext`, zadnji parameter vsake metode je `CancellationToken cancellationToken = default`.

- `PridobiVseAsync` → `List<VrstaStoritveDto>`, `AsNoTracking()`, `OrderBy(x => x.Naziv)`, `Select` v DTO.
- `UstvariAsync(ShraniVrstoStoritveDto dto)` → `VrstaStoritveDto`: `Naziv.Trim()`, opis iz praznega niza ali presledkov postane `null`, sicer `Trim()`, `Aktivna = true`.
- `PosodobiAsync(int id, ShraniVrstoStoritveDto dto)` → `bool`: `ExecuteUpdateAsync` (vzorec `NarociloBll.ObravnavaAsync`) nastavi naziv, opis in aktivnost. Ko storitev ne obstaja (0 vrstic), vrne `false`.

Brez novega enuma v `Bll/Enums/`. Edini neuspeh v Bll je »ne obstaja«, napačen naziv zavrne že validacija DTO, preden se Bll pokliče.

### Začetni podatki (`Data/DatabaseSeeder.cs`)

Storitve se dodajo samo v prazno tabelo (zahteva 7):

```cs
if (!context.VrsteStoritev.Any())
    context.VrsteStoritev.AddRange(storitve);
```

Del za stroje ostane nespremenjen.

### Primer klica (`Requests/storitve.http`, nov)

Seznam, ustvarjanje, ustvarjanje z `"naziv": "   "` (400), posodobitev (deaktivacija in ponovna aktivacija), posodobitev neobstoječega `id` (404), seznam z žetonom naročnika (403). Oddajo naročila z neaktivno storitvijo preveri obstoječi klic v `narocila.http`, kjer `@vrstaStoritveId` nastaviš na deaktivirano storitev.

### Testi (`tests/StrojniNalog.Api.Tests/VarnostInValidacijaTests.cs`, brez baze)

- `StoritevBrezNazivaNiVeljavna` – `[Theory]` z `""` in `"   "`. `Validator.TryValidateObject` vrne `false` in sporočilo »Vnesite naziv storitve.«
- `StoritevBrezOpisaJeVeljavna` – samo naziv, brez napak.
- `UrejanjeStoritevJeDovoljenoSamoOrganizatorju` – `[Theory]` po akcijah `Seznam`, `Ustvari`, `Posodobi`. Z refleksijo prebere `AuthorizeAttribute` in preveri `Roles == AppRoles.Organizator`.

## Frontend

### Mapa `features/storitve/`

| Datoteka | Vsebina |
| --- | --- |
| `api/storitveApi.ts` | `pridobiStoritve(signal?)`, `ustvariStoritev(podatki, signal?)`, `posodobiStoritev(id, podatki, signal?)` z `apiFetch` in `readApiError` |
| `models/storitevForm.ts` | `StoritevFormValues { naziv: string; opis: string; aktivna: boolean }` in `StoritevFormErrors { naziv?: string }` (vzorec `narociloForm.ts`). Obrezane vrednosti so hkrati telo zahteve. |
| `hooks/useStoritve.ts` | `{ storitve, loading, error, osvezi }` z `AbortController` (vzorec `useAktivneStoritve.ts`), `osvezi` ponovno naloži seznam |
| `validation/storitevValidation.ts` | `validirajStoritev(values)`: naziv prazen ali iz presledkov → `{ naziv: 'Vnesite naziv storitve.' }` |
| `validation/storitevValidation.test.ts` | Vitest, glej Testi |
| `components/StoritevForm.tsx` | Obrazec za novo ali izbrano storitev: `InputField` (naziv, obvezen), `TextareaField` (opis), `SelectField` »Stanje« (Aktivna/Neaktivna, samo pri urejanju), `Button` »Shrani« in pri urejanju »Prekliči«. Validira, pokliče API in ob uspehu `onShranjeno()`. Napake API: 400 → prvo sporočilo iz `error.errors` pri nazivu, 403 → »Za urejanje storitev nimate dovoljenja.«, 404 → »Storitev ne obstaja. Osvežite seznam.«, drugo → `error.message`. Za razmike uporabi razrede `narocilo-form`, `narocilo-fields`, `narocilo-submit-error` in `narocilo-form-actions` z izrecnim uvozom `import '../../narocila/components/NarociloForm.css'` (odločitev uporabnika med implementacijo). |
| `pages/StoritvePage.tsx` | Naslov »Storitve«, `StoritevForm` in tabela (naziv, opis, `StatusBadge` Aktivna `success` / Neaktivna `neutral`, gumb »Uredi«). `LoadingState`, `EmptyState`, napaka nalaganja. `key` na obrazcu ga ponastavi ob izbiri druge storitve. Tabela uporabi razrede `narocila-table`. CSS uvozi izrecno z `import '../../narocila/components/NarocilaSeznam.css'`, da je odvisnost vidna. Nove datoteke CSS ni. |

Tip `VrstaStoritve` (`features/narocila/models/vrstaStoritve.ts`) dobi `aktivna: boolean`. Tip uporablja tudi `storitve` (uvoz med področji že obstaja, npr. `PripravaNalogaPage`).

### Pot in meni

- `app/AppRoutes.tsx`: `<Route path="/storitve" element={<StoritvePage />} />` v obstoječi blok `ProtectedRoute allowedRoles={['organizator']}`.
- `components/layout/AppNavigation.tsx`: nova spremenljivka `isOrganizator = user?.roles.includes('organizator')` in `{isOrganizator && <NavLink to="/storitve">Storitve</NavLink>}`. Drugim vlogam se povezava ne prikaže.

### Testi (`storitevValidation.test.ts`)

- `označi manjkajoč naziv`: `''` in `'   '` vrneta napako pri nazivu.
- `sprejme storitev brez opisa`: veljaven naziv, prazen opis → `{}`.

## Sprejemni kriteriji → pokritost

Sprejemni kriteriji 3–5 rabijo bazo, zato zanje ni avtomatskega testa (testi backenda ne uporabljajo baze). Preverijo se ročno z `.http` in s Playwright.

| Kriterij | Kje | Kako preverjeno |
| --- | --- | --- |
| SK1 Samo organizator ustvari in ureja storitev | `[Authorize(Roles = AppRoles.Organizator)]` na `Seznam`, `Ustvari`, `Posodobi`. Pot `/storitve` in povezava v meniju samo za organizatorja. | Test `UrejanjeStoritevJeDovoljenoSamoOrganizatorju`; `storitve.http` z žetonom naročnika → 403; Playwright: naročnik in izvajalec nimata povezave »Storitve« |
| SK2 Manjkajoč naziv je zavrnjen, prikaže se zahteva za vnos | `ShraniVrstoStoritveDto` `[Required]`; `storitevValidation.ts`; `StoritevForm` pokaže napako pri polju | Test `StoritevBrezNazivaNiVeljavna`; `storitevValidation.test.ts`; `storitve.http` z nazivom `"   "` → 400 |
| SK3 Neaktivna storitev ni na voljo, neposredna zahteva je zavrnjena | **Obstoječe:** `PridobiAktivneStoritveAsync` filtrira `Aktivna`; `OddajAsync` preveri `Aktivna`, controller vrne 400 »Izbrana storitev ne obstaja ali ni aktivna.« | `.http`: po deaktivaciji je `/aktivne` ne vrne, `POST /api/narocila` → 400; Playwright: storitve ni v izbiri na strani novega naročila |
| SK4 Po ponovni aktivaciji je storitev spet na voljo | **Obstoječe** filtre sproži `PUT` z `aktivna: true` | `.http`: po aktivaciji jo `/aktivne` vrne, oddaja naročila → 201 |
| SK5 Deaktivacija ohrani povezavo in prikaz pri naročilih | Brisanja ni; FK `Narocilo → VrstaStoritve` ima `Restrict`; **obstoječe:** seznam in podrobnosti naročil berejo `VrstaStoritve.Naziv` brez filtra aktivnosti | `.http` ali Playwright: obstoječe naročilo po deaktivaciji še kaže naziv storitve |
| Zahteva 1: seznam vseh storitev z oznako aktivnosti | `GET /api/vrste-storitev`, tabela na `StoritvePage` | `storitve.http`; Playwright |
| Zahteva 2: nova storitev je aktivna | `UstvariAsync` nastavi `Aktivna = true` | `storitve.http`: odgovor 201 ima `aktivna: true` |
| Zahteva 7: začetni podatki samo v prazno tabelo | `DatabaseSeeder` | Ročno: preimenuj »Izkop«, znova zaženi backend, »Izkop« se ne vrne |

## Kaj se ne spreminja

- Model `VrstaStoritve`, `VrstaStoritveConfiguration`, `AppDbContext`.
- `backend/Data/Migrations/`: brez nove migracije.
- `GET /api/vrste-storitev/aktivne`: pot, pravice in filter. Odgovor dobi le dodatno polje `aktivna`.
- `POST /api/narocila`, `NarociloBll.OddajAsync`, seznam in podrobnosti naročil.
- Strani v `features/narocila/`, obrazec naročila še vedno kliče `/aktivne`.
- Začetni podatki strojev.
- Brez novih knjižnic in brez sprememb zaščitenih datotek iz `AGENTS.md`.

## Skilla

- `nova-api-koncna-tocka`: DTO, Bll, controller, `Requests/storitve.http`, testi brez baze in ukazi za preverjanje backenda. Odstopanje od koraka 3: v Bll ni preverjanja naziva in ni enuma `NeveljavenNaziv`, ker naziv že zavrne `[Required]` (`[ApiController]` vrne 400, preden se Bll pokliče). Test je zato validacija DTO (korak 6, druga alineja).
- `nova-stran`: mapa `features/storitve/`, API, hook, validacija s testom, stran, pot, meni in preverjanje s Playwright.

## Preverjanje

- `dotnet format backend/StrojniNalog.Api.csproj --verify-no-changes`
- `dotnet format tests/StrojniNalog.Api.Tests/StrojniNalog.Api.Tests.csproj --verify-no-changes`
- `dotnet test tests/StrojniNalog.Api.Tests`
- `dotnet build backend/StrojniNalog.Api.csproj`
- `cd frontend && npm run lint && npm test && npm run build`
- Ročno, ko aplikacija teče (`.env` pripravi uporabnik): `storitve.http` in Playwright na http://localhost:5173. V Keycloak se kot organizator in naročnik prijavi uporabnik.

## Predpostavke

- Podvojeni nazivi so dovoljeni (`spec.md` jih ne omejuje, potrdil uporabnik).
- Naziv in opis nimata omejitve dolžine (stolpec `Naziv` je `text`, model se ne spreminja).
