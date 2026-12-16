# Placówka 07 • wersja testowa 0.2

Otwórz `dist/index.html` w przeglądarce z WebGL 2 na komputerze. Gra działa offline. Użyj klawiatury i myszy. Wybierz **Rozpocznij rajd**. W razie ograniczeń blokady kursora możesz obracać kamerę strzałkami.

Masz 8 minut. Pierwszą złotą skrzynię znajdziesz po prawej. Kliknij „Zabierz wszystko”, zamknij okno i dotrzyj do zielonego znacznika. Zostań na lądowisku przez 4 sekundy. Możesz wyjść bez łupu. Ewakuacja wymienia kosztowności na kredyty zapisywane lokalnie, jeśli przeglądarka zezwala na zapis. Po porażce tracisz łup z rajdu. Na początku kolejnego rajdu wyposażenie wraca do stanu początkowego.

| Klawisz | Działanie |
| --- | --- |
| WASD, Shift, Spacja lub Q | Ruch, sprint, skok |
| Mysz, LPM, PPM | Kamera, strzał, przybliżenie |
| 1, 2, R | Wybór broni i przeładowanie |
| E, Tab | Pojemnik, ekwipunek |
| 3, 4 | Apteczka, ogniwo tarczy |
| Esc | Pauza |

## Wyposażenie

Każdy rajd zaczynasz z sześcioma miejscami w kieszeniach. Hełm, kamizelka i plecak mają własne pola. Plecak zwiększa pojemność do 12. Hełm i kamizelka zmniejszają w grze utratę zdrowia po wyczerpaniu tarczy. Aby zdjąć plecak, zostaw miejsce na jego zawartość.

Kliknij wyposażenie, aby je założyć, lub przeciągnij je na pasujące pole. Ponowne kliknięcie zdejmuje sprzęt. Prawy przycisk przenosi przedmiot między otwartym pojemnikiem i kieszeniami. „Zabierz wszystko” automatycznie uzupełnia wolne pola wybranego zestawu. Oba modele 3D możesz obracać, przytrzymując lewy przycisk myszy. Dwuklik przywraca widok. Wybierz zakładkę broni przed zmianą dodatków. Najedź na dodatek, żeby zobaczyć zmianę statystyk gry.

Gdy blokada myszy jest niedostępna w osadzonym oknie, przytrzymaj kursor przy krawędzi lub otwórz grę w osobnej karcie. Spacja i Q działają także podczas sprintu.

## Uruchamianie projektu

Do edycji wystarczy Node.js 22 lub 24 z npm. Po pobraniu kodu wykonaj `npm ci`, potem `npm run dev`. Otwórz http://localhost:3000 i odśwież po zmianie źródeł. Serwer deweloperski udostępnia diagnostykę w `window.debugGame` wyłącznie na potrzeby testów. Korzystaj z niego w zaufanej sieci. Testy reguł uruchom przez `npm test`.

Przed wdrożeniem wykonaj `npm run build` i umieść zawartość `dist/` na dowolnym hostingu statycznym. W panelu hostingu obsługującym Git ustaw tę samą komendę kompilacji i katalog wyjściowy `dist`. Gotowy plik zawiera Three.js, lokalne fonty Barlow, kod i licencje. Nie wymaga usług zewnętrznych. Plikiem źródłowym strony jest `src/index.html`. Kompilacja nadpisuje `dist/index.html`.

## Stan projektu i plan

Wersja 0.2 jest prototypem dla jednego gracza. Mapa ma pięć budynków, 12 skrzyń, 10 szafek, ośmiu botów i jedno lądowisko. Boty patrolują okolice punktów startowych i reagują na widocznego gracza. Nie planują rozbudowanych tras wokół budynków. Ekwipunek zatrzymuje symulację. Dostępne są dwa modele broni i pięć dodatków. Gra nie ma serwera, kont, sklepu ani sterowania dotykowego.

1. **Test użytkownika przed kontynuacją.** Sprawdź kamerę przy ścianach i w drzwiach, tempo ruchu, przybliżenie, czytelność trafień i różnicę między Iskrą a Pulsem. W ustawieniach włącz licznik FPS. Zapisz rozdzielczość, sprzęt i miejsce ewentualnych spadków płynności.
2. **Sterowanie i wydajność.** Dostosuj parametry po testach. Cel do zweryfikowania to 60 FPS na uzgodnionym komputerze przy 1080p i stabilne 30 FPS na słabszym profilu. Zmierz powtarzalną trasę w bazie oraz walkę przy wielu botach. Porównaj czasy klatek przed zmianami i po nich.
3. **Przebieg rajdu.** Dodaj wartościowsze znaleziska w budynkach, popraw nawigację botów i porównaj ryzyko bezpośredniej ewakuacji z wyprawą po łup. Zachowaj możliwość szybkiego testowania.
4. **Wyposażenie.** Rozbuduj katalog modułów i reguły zgodności. Rozbuduj porównywanie statystyk przed instalacją i dodaj magazyn między rajdami. Testuj wymianę, pełny plecak i brak duplikacji przedmiotów.
5. **Dalszy zakres po decyzji o trybie gry.** Jeśli pojawi się multiplayer, wydziel symulację i przenieś rozliczanie łupu, czasu, obrażeń i ruchu na serwer. Zmień zachowanie pauzy w plecaku. Lokalny zapis wystarcza do testów solo.

## Organizacja kodu

- `src/game.js` — pętla gry, kamera, kolizje, boty, sterowanie i przejścia stanów.
- `src/movement.js` — bufor skoku i tryb zastępczy kamery.
- `src/inventory.js`, `src/inspect.js`, `src/models.js` — obsługa sprzętu i podglądy 3D.
- `src/rules.js` — parametry, definicje łupu, moduły, zdrowie i ewakuacja.
- `src/world.js`, `src/hero.js`, `src/art.js` — geometria mapy i postaci, oświetlenie i łączenie statycznych siatek.
- `src/hud.js`, `src/index.html`, `src/style.css` — interfejs i minimapa.
- `test/rules.test.js` — testy reguł niezależne od silnika 3D.
