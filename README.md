# Korzenie

Aplikacja mobilna (React Native + Expo SDK 58, TypeScript) do tworzenia drzewa genealogicznego rodziny.
Styl: „rodzinne archiwum / kartoteka” — jasny, papierowy, płaski.

## Uruchomienie

```bash
npm install
npx expo start          # Expo Go / emulator (a = Android, i = iOS)
npx expo start --web    # podgląd w przeglądarce
```

Jeśli Expo Go zgłosi brak modułu natywnego, zbuduj wersję deweloperską: `npx expo run:android`.

## Funkcje

- **Drzewo** — 3 pokolenia wokół wybranej osoby, przesuwanie i przybliżanie (pan + pinch),
  dotknięcie zaznacza, podwójne dotknięcie ustawia osobę w centrum. Panel z profilem i „Dodaj krewnego”.
- **Karta osoby** — najbliżsi (wyliczani z relacji), oś życia, archiwum zdjęć i dokumentów, notatki,
  „Ustaw jako Ty”.
- **Dodaj krewnego** — rodzic / rodzeństwo / partner / dziecko, zdjęcie z aparatu lub galerii.
- **Osoby** — wyszukiwarka (bez polskich znaków też działa), import pliku `.ftz`, „Zacznij od nowa”.
- **Rozwijane drzewo** — przy każdej osobie „+” pokazuje rodziców (w górę) i dzieci (w dół), na zaznaczonej „−” je chowa. Można rozwijać dowolnie głęboko i na każdej osobie; pary stoją obok siebie, a dotknięta osoba zostaje w miejscu. Podwójne dotknięcie ustawia osobę w środku.
- **Import i eksport** — `.ftz` (kopia z aplikacji Quick Family Tree, ze zdjęciami; eksport zapisuje ten sam format, ale otwarcia go w samej Quick Family Tree jeszcze nie sprawdzono) i GEDCOM `.ged` (MyHeritage, Ancestry, FamilySearch, Gramps). Import zastępuje obecne drzewo.
- **Dopasowanie do plików Quick Family Tree** — krótka notatka trafia do pola „Dopisek” (widać ją w profilu i w panelu, działa w wyszukiwarce, wraca do eksportu .ftz); z dopisku czytany jest ślub („Ślub 21.09.1936”) i miejsce urodzenia („ur. Żerniki”). Osoby bez imienia i nazwiska pokazują się jako „Nieznany / Nieznana”, na końcu listy. Linki w notatkach są klikalne.
- **Wachlarz** — przodkowie z obu stron naraz (5 pokoleń). **Lista** — pokolenia w górę i w dół.
- **Pokrewieństwo** — „Dla Ciebie: stryj / kuzynka / teść…” na karcie osoby i w panelu, ze wspólnym przodkiem.
- **Historia** — najbliższe rocznice (60 dni) i kronika całego rodu. **Archiwum** — wszystkie portrety, zdjęcia i dokumenty.
- Pierwsze uruchomienie wczytuje przykładową rodzinę Kowalskich i Wiśniewskich (tylko raz).

## Struktura i zasady

Architektura warstwowa i zasady clean code: [docs/CLEAN_CODE.md](docs/CLEAN_CODE.md).

```bash
npm run typecheck && npm run lint && npm test
```
