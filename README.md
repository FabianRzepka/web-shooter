# Placówka 07 • wersja testowa 0.3

Otwórz `dist/index.html` w przeglądarce z WebGL 2 na komputerze. Gra działa offline. Użyj klawiatury i myszy. Wybierz **Rozpocznij rajd**. W razie ograniczeń blokady kursora możesz obracać kamerę strzałkami.

Masz 8 minut. Pierwszą złotą skrzynię znajdziesz po prawej. Kliknij „Zabierz wszystko”, zamknij okno i dotrzyj do zielonego znacznika. Zostań na lądowisku przez 4 sekundy. Możesz wyjść bez łupu. Ewakuacja wymienia kosztowności na kredyty zapisywane lokalnie, jeśli przeglądarka zezwala na zapis. Po porażce tracisz łup z rajdu. Na początku kolejnego rajdu wyposażenie wraca do stanu początkowego.

| Klawisz | Działanie |
| --- | --- |
| WASD, Shift, Spacja lub Q | Ruch, sprint, skok |
| C | Kucanie lub wstanie. Skok i rozpoczęcie sprintu podnoszą postać. |
| V | Zmiana ramienia kamery |
| Mysz, LPM, PPM | Kamera, strzał, przybliżenie |
| 1, 2, R | Wybór broni i przeładowanie |
| E, Tab | Pojemnik, ekwipunek |
| 3, 4 | Apteczka, ogniwo tarczy |
| Esc | Pauza |

## Debug

Wybierz **Debug** w menu głównym. Zmiany w tym widoku nie przechodzą do rajdu.

- **Postać** pokazuje model, ubiór, obie bronie i dziewięć animacji. Włączaj hełm, kamizelkę i plecak niezależnie. Użyj przycisku „Zatrzymaj”, aby obejrzeć wybraną pozę.
- **Broń** pokazuje sam model. Zmień dodatki i użyj „Odsłuchaj strzał”, żeby porównać brzmienia z gry. Dźwięki są generowane w przeglądarce. Głośność zmienisz w ustawieniach.
- Przeciągnij lewym przyciskiem, aby obracać model. Kółko przybliża i oddala. Przeciąganie prawym przyciskiem przesuwa model w pionie. „Reset widoku” przywraca kamerę. Esc wraca do menu.
- Liczniki pod panelem pokazują trójkąty oraz wywołania rysowania całej sceny podglądu.

## Wyposażenie

Każdy rajd zaczynasz z sześcioma miejscami w kieszeniach. Hełm, kamizelka i plecak mają własne pola. Plecak odblokowuje sześć kolejnych pól w drugim rzędzie. Układ okna pozostaje stały. Hełm i kamizelka zmniejszają w grze utratę zdrowia po wyczerpaniu tarczy. Aby zdjąć plecak, zostaw miejsce na jego zawartość.

Kliknij wyposażenie, aby je założyć, lub przeciągnij je na pasujące pole. Ponowne kliknięcie zdejmuje sprzęt. Prawy przycisk przenosi przedmiot między otwartym pojemnikiem i kieszeniami. „Zabierz wszystko” automatycznie uzupełnia wolne pola wybranego zestawu. Oba modele 3D możesz obracać, przytrzymując lewy przycisk myszy. Dwuklik przywraca widok. Wybierz zakładkę broni przed zmianą dodatków. Najedź na dodatek, żeby zobaczyć zmianę statystyk gry.

Gdy blokada myszy jest niedostępna w osadzonym oknie, przytrzymaj kursor przy krawędzi lub otwórz grę w osobnej karcie. Spacja i Q działają także podczas sprintu.

## Uruchamianie projektu

Do edycji wystarczy Node.js 22 lub 24 z npm. Po pobraniu kodu wykonaj `npm ci`, potem `npm run dev`. Otwórz http://localhost:3000 i odśwież po zmianie źródeł. Serwer deweloperski udostępnia diagnostykę w `window.debugGame` wyłącznie na potrzeby testów. Korzystaj z niego w zaufanej sieci. Testy reguł uruchom przez `npm test`.

Przed wdrożeniem wykonaj `npm run build` i umieść zawartość `dist/` na dowolnym hostingu statycznym. W panelu hostingu obsługującym Git ustaw tę samą komendę kompilacji i katalog wyjściowy `dist`. Gotowy plik zawiera Three.js, lokalne fonty Barlow, kod i licencje. Nie wymaga usług zewnętrznych. Plikiem źródłowym strony jest `src/index.html`. Kompilacja nadpisuje `dist/index.html`.

## Stan projektu i plan

Wersja 0.3 jest prototypem dla jednego gracza. Mapa ma pięć budynków, 12 skrzyń, 10 szafek, ośmiu botów i jedno lądowisko. Boty patrolują okolice punktów startowych i reagują na widocznego gracza. Nie planują rozbudowanych tras wokół budynków. Ekwipunek zatrzymuje symulację. Dostępne są dwa modele broni i pięć dodatków. Gra nie ma serwera, kont, sklepu ani sterowania dotykowego.

Proponowana kolejność prac po testach wersji 0.3

1. **0.4 • Sterowanie i płynność.** Dostosować kamerę przy ścianach i w drzwiach, tempo ruchu i reakcję na strzał na podstawie opinii graczy. Dodać zmianę przypisania klawiszy i zapisywanie ustawień. Zmierzyć czasy klatek na powtarzalnej trasie oraz w starciu z kilkoma botami.
2. **0.5 • Magazyn między rajdami.** Zachować wyniesione przedmioty, umożliwić wybór wyposażenia przed startem i zapisać zestawy dodatków. Przetestować pełny magazyn, porażkę i ponowne wczytanie gry pod kątem utraty lub powielania przedmiotów.
3. **0.6 • Mapa i boty.** Poprawić poruszanie się botów w budynkach. Dodać drugą drogę ewakuacji oraz zróżnicować łup między lokacjami, żeby dłuższa trasa mogła się opłacić.
4. **Dalszy rozwój.** Po sprawdzeniu trybu solo zdecydować o grze sieciowej. Multiplayer wymagałby serwera kontrolującego stan rajdu oraz zmiany zachowania pauzy w ekwipunku.

## Organizacja kodu

- `src/game.js` — pętla gry, kamera, kolizje, boty, sterowanie i przejścia stanów.
- `src/movement.js` — skok, kucanie, przejścia kamery i animacja odrzutu.
- `src/lobby.js` — scena menu, podgląd modeli oraz animacji w zakładce Debug.
- `src/sound.js` — generowanie dźwięków i mikser Web Audio.
- `src/inventory.js`, `src/inspect.js`, `src/models.js` — obsługa sprzętu i podglądy 3D.
- `src/rules.js` — parametry, definicje łupu, moduły, zdrowie i ewakuacja.
- `src/world.js`, `src/hero.js`, `src/art.js` — geometria mapy i postaci, oświetlenie i łączenie statycznych siatek.
- `src/hud.js`, `src/index.html`, `src/style.css` — interfejs i minimapa.
- `test/` — testy reguł, ruchu, animacji kamery i efektów dźwiękowych.
