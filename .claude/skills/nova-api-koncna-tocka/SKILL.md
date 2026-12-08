---
name: nova-api-koncna-tocka
description: Uporabi, ko v backendu StrojniNalog dodajaš ali spreminjaš končno točko API (controller, Bll, DTO). Opiše vzorec controller → Bll → rezultat → odgovor HTTP, pravice po vlogah, primer klica .http in test brez baze.
---

# Nova končna točka API

Vzorec v obstoječi kodi: `Controllers/NarociloController.cs`, `Bll/NarociloBll.cs`, `DTO/Narocila/`, `Requests/narocila.http`, `tests/StrojniNalog.Api.Tests/PoslovnaPravilaTests.cs`.

1. **Zahteve.** Preberi sprejemne kriterije (`docs/specs/.../spec.md` ali `docs/05`) in pravice vlog (`docs/02`).
2. **DTO** v `backend/DTO/<Področje>/`:
   - vhod: razred `XxxDto` z `[Required(ErrorMessage = "...")]` in slovenskimi sporočili
   - izhod: lastnosti `{ get; init; }`
3. **Bll** v `backend/Bll/<Področje>Bll.cs` (primarni konstruktor z `AppDbContext`):
   - najprej preveri pravila, ki ne rabijo baze (ki jih `[Required]` na DTO ne pokrije, npr. konec pred začetkom), in vrni vrednost enuma iz `Bll/Enums/` (npr. `NeveljavenTermin`)
   - branje z `AsNoTracking()` in `Select` v DTO
   - vsaka async metoda ima zadnji parameter `CancellationToken cancellationToken = default`
   - nov Bll registriraj v `Program.cs` z `AddScoped`
4. **Controller** v `backend/Controllers/`:
   - `[ApiController]`, `[Route("api/<ime-s-pomisljaji>")]`, `[Authorize(Roles = AppRoles.Organizator)]` (ali druga vloga iz `Security/AppRoles.cs`)
   - samo kliče Bll in preslika rezultat (vzorec `OdgovorObravnave`): uspeh → `Ok`, `NoContent` ali 201, ne obstaja → `Problem(..., 404)`, napačno stanje → `Problem(..., 409)`, napačen vnos → `ValidationProblem`
5. **Primer klica** dodaj v `backend/Requests/<področje>.http` (enaka oblika kot `narocila.http`).
6. **Test** v `tests/StrojniNalog.Api.Tests/`:
   - testi ne uporabljajo baze: kontekst naredi z `UstvariKontekst()` kot v `PoslovnaPravilaTests.cs` in testiraj pravilo, ki vrne rezultat pred dostopom do baze
   - validacijo DTO testiraj z `Validator.TryValidateObject` (vzorec `VarnostInValidacijaTests.cs`)
   - ime testa opiše pravilo v slovenščini, npr. `NalogSKoncemPredZacetkomJeZavrnjen`
7. **Brez migracije**, če se model ne spremeni. Če rabiš migracijo, se ustavi in vprašaj uporabnika.
8. **Preveri:**
   - `dotnet format backend/StrojniNalog.Api.csproj --verify-no-changes`
   - `dotnet format tests/StrojniNalog.Api.Tests/StrojniNalog.Api.Tests.csproj --verify-no-changes`
   - `dotnet test tests/StrojniNalog.Api.Tests`
