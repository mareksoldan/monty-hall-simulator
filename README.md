# Monty Hall

**Česky** · [English](README.en.md)

Interaktivní web o [Monty Hallově problému](https://cs.wikipedia.org/wiki/Monty_Hall%C5%AFv_probl%C3%A9m):
máš troje dveře, za jedněmi auto, za dvěma koza. Vybereš si, moderátor otevře jiné dveře s kozou
a nabídne ti změnu. Vyplatí se změnit? Ano, ve 2 ze 3 případů.

**Vyzkoušej: <https://mareksoldan.github.io/monty-hall-simulator/>**

Na stránce:

- **Jak to funguje**: pravidla ve třech obrázcích a vysvětlení, proč změna vyhrává (i se 100 dveřmi).
- **Zahraj si**: ruční hra se třemi dveřmi a počítadlem výher pro „zůstat“ a „změnit“.
- **Simulace**: dva počítačoví hráči (jeden vždy zůstane, druhý vždy změní), 100 až 10 000 000 her,
  3 až 100 dveří. Délka simulace jde nastavit (např. 1 000 her za 10 s), průběh se animuje.
- **Historie běhů**: tabulka všech běhů se souhrnem a exportem do CSV. Každý běh jde rozkliknout
  a projít všechny jeho hry, i u milionu her.

Web je česky a anglicky (přepínač CS/EN nahoře). Výchozí jazyk se bere z prohlížeče, volba se
zapamatuje a jde vynutit i odkazem `?lang=cs` nebo `?lang=en`.

Všechno se počítá jen v prohlížeči. Žádný backend, žádné knihovny ani externí zdroje, žádné sledování.

## Technologie

Čisté HTML, CSS a JavaScript bez frameworku a bez sestavování:

```
html/
  index.html   struktura stránky
  style.css    vzhled, světlý i tmavý režim
  app.js       hra, simulace, graf (canvas), historie, překlady
nginx.conf          statický server s bezpečnostními hlavičkami (CSP default-src 'self')
docker-compose.yml  nginx:alpine, jen pro čtení, bez zbytečných oprávnění
```

## Spuštění

Stačí otevřít `html/index.html` v prohlížeči.

Přes Docker (nginx s bezpečnostními hlavičkami):

```sh
docker compose up -d
```

Web pak běží na `http://localhost:5200/` (port jde změnit v `docker-compose.yml`).
Složka `html/` je připojená, změny se projeví po obnovení stránky.

Protože jde o statické soubory, dá se web hostovat na libovolném webhostingu: stačí nahrát obsah
složky `html/`. Tento repozitář ho po každém pushi do `main` nasadí na GitHub Pages
(`.github/workflows/pages.yml`).

## Jak funguje simulace

- **Náhoda.** Každý běh dostane náhodné semínko (2 × 32 bitů z `crypto.getRandomValues`).
  Náhodná čísla hry č. *i* se odvozují míchací (hashovací) funkcí ze dvojice (semínko, *i*).
  Díky tomu jde kteroukoli hru kteréhokoli běhu kdykoli znovu přehrát: detail běhu ukáže
  všechny hry, aniž by se musely ukládat, a funguje i po obnovení stránky.
- **Pravidla.** Při *n* dveřích moderátor otevře *n* − 2 dveří s kozou a nechá zavřené jedny další.
  Pokud hráč auto napoprvé netrefil, jsou to dveře s autem, jinak náhodné jiné dveře.
  Teorie: zůstat vyhraje s pravděpodobností 1/*n*, změnit (*n* − 1)/*n*.
- **Délka.** Při každém snímku obrazovky se dohraje tolik her, kolik odpovídá uplynulému času
  (počet her × uplynulý čas / nastavená délka). Volba „co nejrychleji“ hraje bez brzdy
  (zhruba milion her za půl sekundy) a po dávkách, aby stránka nezamrzla.
- **Úložiště.** Historie běhů, počítadlo ruční hry a volba jazyka se ukládají do `localStorage` daného prohlížeče.

## Ověření

Kontrolní výsledky (1 000 000 her): 3 dveře 33,27 % / 66,62 %, 10 dveří 10,03 / 90,01,
100 dveří 1,01 / 99,00 (teorie 33,33 / 66,67, 10 / 90, 1 / 99).

## Licence

[MIT](LICENSE)
