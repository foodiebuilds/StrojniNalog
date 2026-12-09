# 002 – Vodenje razpoložljivosti strojev

Povezana zgodba: US-09 v `docs/05-uporabniske-zgodbe.md`.

## Uporabniška zgodba

Kot organizator želim voditi podatke o strojih in označiti nedostopne stroje, da za nova dela ne razporedim stroja, ki ga ni mogoče uporabljati.

## Zahteve

1. Organizator vidi seznam vseh strojev (razpoložljivih in nerazpoložljivih) z oznako, nazivom, opisom in razpoložljivostjo.
2. Organizator ustvari nov stroj. Oznaka in naziv sta obvezna, opis ni. Vrednost iz samih presledkov šteje kot manjkajoča. Nov stroj je razpoložljiv.
3. Organizator spremeni oznako, naziv, opis in razpoložljivost obstoječega stroja.
4. Oznaka je enolična. Če oznako že uporablja drug stroj, sistem shranjevanje zavrne s sporočilom »Stroj s to oznako že obstaja.« Oznaka se primerja brez presledkov na začetku in koncu.
5. Druge vloge strojev ne morejo urejati. API jim vrne 403, v meniju ni povezave.
6. Stroj se ne briše. Namesto brisanja se označi kot nerazpoložljiv.
7. Priprava novega naloga še naprej ponuja samo razpoložljive stroje in zavrne nerazpoložljivega (obstoječa koda).
8. Podatkovni model ostane enak, migracija ni potrebna.
9. Začetni podatki (`DatabaseSeeder`) dodajo stroje samo v prazno tabelo. Tako se stroj s spremenjeno oznako ob ponovnem zagonu backenda ne vrne kot nov stroj s staro oznako.

## Sprejemni kriteriji

1. Samo organizator lahko ustvari stroj ter ureja njegovo oznako, naziv, opis in razpoložljivost.
2. Manjkajoča oznaka ali naziv oziroma oznaka, ki jo že uporablja drug stroj, prepreči shranjevanje in sproži sporočilo o napaki.
3. Stroj z oznako `Razpolozljiv = false` ni na voljo za dodelitev novemu nalogu. Neposredna zahteva za tako dodelitev je zavrnjena.
4. Po spremembi na `Razpolozljiv = true` je stroj znova mogoče dodeliti, če je prost v izbranem terminu.
5. Označitev stroja kot nedostopnega ne izbriše obstoječih nalogov ali njihove povezave s strojem.

## Izven obsega

- Brisanje strojev, iskanje in razvrščanje po izbiri uporabnika.
- Zamenjava stroja na že pripravljenem nalogu.
