# Bułki w markecie

Przeglądarkowa gra 3D na podstawie wiersza o starszej pani w berecie, która maca bułki w markecie. Kajzerka broni półki z pieczywem od 07:00 do 21:00: baby w beretach nieśmiało macają bułki, dotknięte łapią bakterię starobabu i zarażają sąsiadki.

## Jak uruchomić

Otwórz `index.html` w przeglądarce (działa prosto z dysku) albo z lokalnego serwera:

```sh
python -m http.server 8000   # potem http://localhost:8000/
```

Przy pierwszym „Otwórz sklep” leci zwiastun (pomijasz spacją). Zmiana trwa ok. 5 minut.

## Sterowanie

WASD ruch, Spacja skok, Shift unik, LPM/J cios, PPM/K parowanie, Q Gorąca Para, R Obłok Mąki. Na telefonie przełącz tryb na DOTYK na ekranie tytułowym.

## Pliki

- `gra.js` – cała gra (Three.js r160, bez modułów, żeby działała z `file://`).
- `index.html` – HUD, ekrany i style.
- `img/` – malowane portrety bab i części łapy; `obrazy.js` to te same obrazki spakowane przez `pakuj_img.py`.
- Trudność stroi się w blokach `TUNING` i `HOUR_TUNING` na górze `gra.js`.
