# DPmHK QRbus

**Neoficiální 1:1 rebuild webového portálu QRbus Dopravního podniku města Hradce Králové.**

Projekt jsem sestavil pro vzdělávací účely. Chtěl jsem zachovat vzhled a ovládání [původního portálu](https://dpmhk.qrbus.me/) a ukázat, jak web propojuje jízdní řády, polohy vozidel a správu účtu s rozhraním QRbus.

## English summary

An unofficial 1:1 rebuild of the QRbus desktop portal for Hradec Králové’s public transport operator. I built it for educational purposes to study how the map, timetables and passenger account interact with the QRbus API. The frontend runs locally and uses a small PHP proxy to reach the live service. Account changes and purchases are real. This is an independent project. For regular travel and ticket purchases, use the [official portal](https://dpmhk.qrbus.me/).

## Spuštění

Potřebujete PHP s rozšířením cURL a připojení k internetu. Projekt byl otestován na PHP 8.5. Ve Windows spusťte `start.cmd`. Na ostatních systémech nebo při ručním spuštění použijte v kořeni repozitáře tento příkaz.

```sh
php -d enable_post_data_reading=0 -d display_errors=0 -S 127.0.0.1:8766 server.php
```

Otevřete [mapu a jízdní řády](http://127.0.0.1:8766/) nebo [přihlášení](http://127.0.0.1:8766/account/login). Pro první vyzkoušení stačí vyhledat zastávku a zobrazit odjezdy. Přihlášení k tomu nepotřebujete. Server ukončíte pomocí Ctrl+C.

**Projekt používá ostrý backend.** Změny údajů, objednávky a platby se odesílají skutečné službě QRbus. Pro běžnou správu účtu a nákup jízdenek doporučuji [oficiální portál](https://dpmhk.qrbus.me/).

## Jak to funguje

1. [server.php](server.php) obsluhuje lokální HTML, skripty, styly a navigaci. Samotné otevření souboru `index.html` nestačí.
2. Prohlížeč volá API na stejné lokální adrese jako frontend. [proxy.php](proxy.php) předává požadavky přes HTTPS na `dpmhk.qrbus.me` a vrací odpovědi klientovi.
3. Přihlášení udržuje relační cookie. Projekt nemá vlastní databázi účtů. Mapové dlaždice se načítají ze sítě.

Podrobnosti včetně příkladů bez přihlášení najdete v [přehledu endpointů](docs/api.md).

## Rozsah projektu

Označení 1:1 vyjadřuje cíl projektu pro desktopovou verzi. Vycházím z HTML, stylů, grafiky a sestavených skriptů původního portálu. Na úzkém displeji zůstává otevřený lokální klient. Přesměrování na samostatnou mobilní službu a analytika jsou vypnuté. Návrat z externí platební brány nebyl ověřen.

Projekt je nezávislý a není oficiálním produktem dopravního podniku ani provozovatele QRbus. Názvy, loga a převzaté součásti patří jejich příslušným vlastníkům.
