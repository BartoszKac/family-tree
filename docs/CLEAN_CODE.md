# Zasady clean code — Korzenie

Te zasady obowiązują w całym projekcie. Nowy kod i zmiany mają ich przestrzegać.

## 1. Warstwy i kierunek zależności

```
src/app        trasy Expo Router — tylko cienkie pliki eksportujące ekran
src/features   ekrany i logika konkretnych funkcji (drzewo, profil, formularze)
src/components komponenty UI wielokrotnego użytku (ui/, tree/, profile/…)
src/state      stan aplikacji (FamilyProvider)
src/services   przypadki użycia (dodaj krewnego, import .ftz)
src/data       repozytoria (interfejsy) + implementacja SQLite, seed, pliki
src/domain     czysta logika: model, daty, pokrewieństwo, układ drzewa, parser
src/theme      jedyne źródło kolorów, fontów, rozmiarów i odstępów
```

- Zależności idą tylko w dół: `app → features → components/services/state → data → domain`.
- `domain/` nie importuje React, React Native ani Expo. Jest w pełni testowalny w Node.
- Ekrany nie wykonują SQL. Korzystają z usług (`services/`) i interfejsów z `data/repositories.ts`.
- Backend podpina się, pisząc nową implementację `Repositories` — reszta kodu się nie zmienia.

## 2. Dane

- Zapisujemy tylko fakty bezpośrednie: osoby, relacje `parent`/`partner`, wydarzenia, media.
- Rodzeństwo, dzieci, dziadkowie i pokolenia są wyliczane (`domain/kinship.ts`). Nigdy ich nie zapisuj.
- Daty to `FuzzyDate`: `"1997"`, `"1997-03"` albo `"1997-03-14"`. Parsowanie i formatowanie tylko przez `domain/dates.ts`.
- Zmiany schematu bazy: dopisz nową migrację na końcu `MIGRATIONS` w `data/sqlite/schema.ts`. Nie edytuj istniejących.
- Zapisy wieloetapowe (osoba + relacje + załącznik) zawsze w `repos.transaction`.

## 3. Styl wizualny

- Żadnych wartości kolorów, fontów ani rozmiarów „na sztywno” w komponentach — tylko tokeny z `theme/theme.ts`.
- Zakazane: gradienty, cienie, poświaty, emoji jako ikony, kolory płci.
- Akcent (`colors.accent`) tylko dla: przycisku „+”, aktywnej zakładki, znacznika „To Ty”, przycisków tekstowych, błędów.
- Ikony wyłącznie przez komponent `Icon` (lucide, grubość 1.8).
- Tekst przez `SerifText` / `MonoLabel` / `MonoText` / `BodyText`, nie przez surowy `Text` z własnym fontem.
- Każdy element dotykowy: min. 44×44, `accessibilityRole` i `accessibilityLabel` po polsku.

## 4. Kod

- Nazwy mówią, co robią: `buildTreeLayout`, `planRelationships`, `seedSampleFamilyOnce`. Bez skrótów typu `cfg`, `tmp`, `res`.
- Funkcja robi jedną rzecz. Komponent powyżej ~150 linii dziel na mniejsze.
- Brak magicznych liczb — nazwane stałe (`DOUBLE_TAP_MS`, `TREE_METRICS`).
- Komentarz wyjaśnia „dlaczego”, nie „co”. Publiczne funkcje domenowe mają krótki opis JSDoc.
- `strict` TypeScript, bez `any`. Typy domenowe z `domain/models.ts`.
- Błędy pokazujemy użytkownikowi po polsku, w miejscu, którego dotyczą (pod polem, w kolorze akcentu).
- Kod (nazwy, komentarze) po angielsku; wszystko, co widzi użytkownik, po polsku.

## 5. Testy i kontrola przed zakończeniem pracy

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # expo lint
npm test            # jest — testy logiki domenowej
```

- Każda nowa reguła w `domain/` dostaje test w `src/domain/__tests__/`.
- Zmiana jest gotowa dopiero, gdy wszystkie trzy polecenia przechodzą bez błędów.
