---
name: nova-stran
description: Uporabi, ko v frontendu StrojniNalog (React + TypeScript) dodajaš novo stran ali komponento. Opiše mapo features/<področje>, klic API prek apiFetch, hook za nalaganje, validacijo obrazca s testom, pot v AppRoutes in povezavo v meniju.
---

# Nova stran ali komponenta

Vzorec v obstoječi kodi: `frontend/src/features/narocila/`.

1. **Mapa** `features/<področje>/` (imena map s pomišljaji). Podmape samo po potrebi: `api/`, `models/`, `hooks/`, `components/`, `pages/`, `validation/`.
2. **Modeli** v `models/`: en tip na datoteko, imena polj enaka JSON iz backenda (camelCase).
3. **API** v `api/<področje>Api.ts`: funkcije `pridobiXxx`, `shraniXxx` z `apiFetch` in `readApiError` (vzorec `narocilaApi.ts`). Vsaka sprejme `signal?: AbortSignal`.
4. **Hook** v `hooks/useXxx.ts`: stanje `{ podatki, loading, error }` in `AbortController` v `useEffect` (vzorec `useAktivneStoritve.ts`).
5. **Obrazec:**
   - validacija v `validation/xxxValidation.ts` vrne objekt napak (vzorec `narociloValidation.ts`)
   - test v `validation/xxxValidation.test.ts` (Vitest, `describe` in `it` s slovenskimi opisi)
   - napake API preslikaj kot v `mapNarociloApiErrors.ts`
6. **Komponente** iz `components/ui/` (`Button`, `Card`, `InputField`, `TextareaField`, `SelectField`, `LoadingState`, `EmptyState`, `StatusBadge`). CSS je v datoteki z istim imenom kot komponenta. Če ima druga funkcionalnost že enak videz (tabela, obrazec), njen CSS uvozi izrecno (npr. `import '../../narocila/components/NarociloForm.css'`) namesto nove datoteke.
7. **Stran** v `pages/XxxPage.tsx`:
   - pot dodaj v `app/AppRoutes.tsx` znotraj `ProtectedRoute` z ustreznimi `allowedRoles`
   - povezavo dodaj v `components/layout/AppNavigation.tsx`, vidno samo tem vlogam
8. Besedila za uporabnika so v slovenščini.
9. **Preveri:**
   - `cd frontend && npm run lint && npm test && npm run build`
   - če aplikacija teče, stran odpri s Playwright MCP na http://localhost:5173 in preveri sprejemne kriterije (prijavo naredi uporabnik)
