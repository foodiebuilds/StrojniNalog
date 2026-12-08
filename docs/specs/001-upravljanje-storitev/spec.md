# 001 – Upravljanje ponudbe storitev

Povezana zgodba: US-08 v `docs/05-uporabniske-zgodbe.md`.

## Uporabniška zgodba

Kot organizator želim urejati vrste storitev in določati, katere so aktivne, da naročniki lahko naročajo samo storitve, ki jih podjetje trenutno ponuja.

## Zahteve

1. Organizator vidi seznam vseh vrst storitev (aktivnih in neaktivnih) z nazivom, opisom in oznako aktivnosti.
2. Organizator ustvari novo vrsto storitve. Naziv je obvezen, opis ni. Naziv iz samih presledkov šteje kot manjkajoč. Nova storitev je aktivna.
3. Organizator spremeni naziv, opis in aktivnost obstoječe storitve.
4. Druge vloge storitev ne morejo urejati. API jim vrne 403, v meniju ni povezave.
5. Storitev se ne briše. Namesto brisanja se deaktivira.
6. Podatkovni model ostane enak, migracija ni potrebna.
7. Začetni podatki (`DatabaseSeeder`) dodajo storitve samo v prazno tabelo. Tako se preimenovana storitev ob ponovnem zagonu backenda ne vrne kot nova storitev s starim nazivom.

## Sprejemni kriteriji

1. Samo organizator lahko ustvari vrsto storitve ter spremeni njen naziv, opis in oznako aktivnosti.
2. Če naziv storitve manjka, sistem spremembe zavrne in prikaže zahtevo za vnos naziva.
3. Neaktivna storitev ni na voljo pri oddaji novega naročila. Tudi neposredna zahteva za novo naročilo z neaktivno storitvijo je zavrnjena.
4. Po ponovni aktivaciji je storitev znova na voljo za nova naročila.
5. Deaktiviranje storitve ohrani njeno povezavo z obstoječimi naročili in omogoča prikaz storitve pri teh naročilih.

## Izven obsega

- Brisanje storitev, iskanje in razvrščanje po izbiri uporabnika.
