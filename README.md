# DPmHK QRbus

**Neoficiální 1:1 rebuild desktopového a mobilního portálu QRbus Dopravního podniku města Hradce Králové.**

Projekt jsem sestavil pro vzdělávací účely. Obsahuje dvě samostatné webové aplikace podle [desktopového](https://dpmhk.qrbus.me/) a [mobilního](https://m.dpmhk.qrbus.me/) portálu. Každá má vlastní frontend, nastavení a PHP proxy. Obě umožňují vyhledat spoj, prohlížet odjezdy a pracovat s účtem cestujícího.

[Spuštění](#spuštění) · [Mobilní web](#mobilní-web) · [Platba na mobilu](#platba-na-mobilu) · [Jízdní řády](#jízdní-řády) · [Účet a karta](#účet-a-karta) · [Platba kartou](#platba-kartou) · [Přehled API](docs/api.md) · [English summary](#english-summary)

> [!IMPORTANT]
> **Obě aplikace komunikují s ostrým systémem QRbus.** Přihlášení, změny údajů a objednávky se odesílají skutečné službě. Pro běžný nákup jízdenek doporučuji [oficiální portál](https://dpmhk.qrbus.me/).

![Hradec Králové a trasa linky 27 s vozidlem u Adalbertina. Vpravo je schéma zastávek a přepínač směru.](docs/screenshots/mapa-hk.png)

Na snímcích účtu vystupuje fiktivní cestující Jan Novák. Údaje o kartě, jízdence a zůstatku jsou ukázkové. Platební bránu jsem při pořizování snímků simuloval.

## Spuštění

Potřebujete PHP s rozšířením cURL, připojení k internetu a moderní prohlížeč. Projekt jsem otestoval na PHP 8.5 a v Chromiu. Sestavení frontendu ani vlastní databáze nejsou potřeba.

### Lokální spuštění

Ve Windows spusťte [start.cmd](start.cmd). V terminálu v kořeni projektu můžete použít stejný [spouštěč](start.php) přímo.

```sh
php start.php
```

Spouštěč potřebuje `proc_open`. V každé složce vytvoří chybějící `config.php` z místního vzoru, existující soubory zachová a ověří vzájemné odkazy. Spustí dva samostatné PHP servery. Oba ukončíte pomocí **Ctrl+C**.

| Web | Výchozí adresa | Konfigurace |
| --- | --- | --- |
| Desktop | [127.0.0.1:8766](http://127.0.0.1:8766/) | [desktop/config.php.example](desktop/config.php.example) |
| Mobil | [127.0.0.1:8767](http://127.0.0.1:8767/) | [mobile/config.php.example](mobile/config.php.example) |

Otevřete kteroukoliv z adres. Každý web sám vyhodnotí typ zařízení. Telefony a tablety směruje na mobilní verzi, počítače na desktop. Rozhoduje identifikace prohlížeče a u iPadu s desktopovým režimem také podpora dotyku. Samotné zúžení okna nepřepne verzi. Na počítači můžete mobilní web vyzkoušet pomocí emulace telefonu v prohlížeči a obnovení stránky.

Přesměrování zachová odpovídající stránku přihlášení, registrace, obnovy hesla, účtu nebo košíku. Ostatní běžné stránky vedou na úvod druhého webu. Přihlašovací relace a obsah košíku se mezi weby nepřenášejí. Parametry dotazu se do cílové adresy nekopírují. API, odeslané formuláře, změna hesla s tokenem a dokončení platby zůstanou v původním systému.

### Nastavení prostředí a hostingu

Každá aplikace používá vlastní soukromý `config.php`. Git sleduje jen vzory. Při ručním nasazení zkopírujte v každé složce `config.php.example` do `config.php`. Starší společná konfigurace v kořeni se už nečte.

| Nastavení | Význam |
| --- | --- |
| `url` | Vlastní adresa webu včetně protokolu a případného portu, bez cesty |
| `mobileUrl` | Na desktopu adresa mobilního webu, shodná s jeho `url` |
| `desktopUrl` | Na mobilu adresa desktopového webu, shodná s jeho `url` |
| `autoRedirect` | `true` zapne přesměrování z tohoto webu. Hodnota `false` umožní testovat web na libovolném zařízení. |
| `environment` | `local` povoluje místní HTTP na `127.0.0.1` nebo `localhost`. Pro `production` použijte dvě různé adresy s HTTPS. |

**Na hostingu** nastavte kořen jedné domény na [desktop/](desktop/) a druhé na [mobile/](mobile/). Každou složku lze nahrát samostatně. Kořen repozitáře se nepublikuje. U obou webů směrujte všechny požadavky včetně existujících souborů přes jejich vlastní `index.php`. Apache 2.4 potřebuje `mod_rewrite` a povolený `.htaccess`. Pro PHP nastavte `enable_post_data_reading=0` kvůli předávání nahraných souborů a `display_errors=0`. Webový server musí předávat PHP informaci o HTTPS. [Příklad pro místní Nginx](nginx.config.example) používá stejné porty jako PHP spouštěč, spusťte vždy jen jeden z nich.

**Samostatné spuštění** po přípravě konfigurací funguje i bez společného spouštěče. Následující příkazy spusťte každý v jiném terminálu z kořene projektu.

```sh
cd desktop
php -d enable_post_data_reading=0 -d display_errors=0 -S 127.0.0.1:8766 index.php
```

```sh
cd mobile
php -d enable_post_data_reading=0 -d display_errors=0 -S 127.0.0.1:8767 index.php
```

Obě prostředí komunikují s ostrým QRbus. Při chybě **500** zkontrolujte konfiguraci příslušného webu pomocí `php -l config.php` a porovnejte ji se vzorem. Při chybě **403** zkontrolujte protokol, hostitele, port a původ požadavku. V prohlížeči použijte stejnou adresu jako v konfiguraci.

## Mobilní web

[Otevřít mobilní verzi](http://127.0.0.1:8767/) · [Mobilní API](docs/api.md#mobilní-api)

### První návštěva a mapa

Při první návštěvě se zobrazí upozornění na neoficiální aplikaci. Tlačítko **Pokračovat** uloží volbu do cookie na rok. Stejnou informaci najdete i na desktopu. Odkaz pod tlačítkem vede přímo na oficiální web.

| První návštěva | Nejbližší zastávky | Výběr nástupiště | Odjezdy |
| --- | --- | --- | --- |
| ![Upozornění s odkazem na oficiální portál](docs/screenshots/mobile-uvod.png) | ![Mapa Hradce Králové s panelem Co je nablízku](docs/screenshots/mobile-mapa.png) | ![Výběr nástupiště u Adalbertina](docs/screenshots/mobile-nastupiste.png) | ![Odjezdy z Adalbertina v mobilním rozhraní](docs/screenshots/mobile-odjezdy.png) |

V poli nahoře vyhledejte **Adalbertinum**. Po otevření zastávky klepněte na **Všechna nástupiště** a vyberte číslo nástupiště. Odjezdy i polohy vozidel se načítají z živého API. Časy na obrázcích odpovídají okamžiku pořízení snímků.

Při povolené poloze v oblasti MHD nabídne mapa nejbližší zastávky. Pro ukázku jsem v prohlížeči nastavil polohu v centru Hradce Králové. Bez přístupu k poloze se mapa otevře nad městem. Uložená místa najdete v záložce **Oblíbené**.

### Profil, karty a jízdenky na mobilu

| Přihlášení | Profil cestujícího | Karta a měsíční jízdenka |
| --- | --- | --- |
| ![Prázdný přihlašovací formulář](docs/screenshots/mobile-login.png) | ![Mobilní profil Jana Nováka](docs/screenshots/mobile-profil.png) | ![Ukázková virtuální karta a měsíční jízdenka pro Hradec Králové](docs/screenshots/mobile-karta.png) |

V dolní liště zvolte **Profil**. Po přihlášení zde najdete osobní údaje, karty a platby. V části **Karty a jízdenky** zkontrolujete kredit, přepnete mezi platnými, neplatnými a všemi jízdenkami nebo otevřete nabídku **Nový lístek**. Dostupné možnosti závisí na typu karty a účtu.

Mobil má vlastní přihlašovací relaci. Při otevření přímého odkazu, například na přihlášení, PHP načte stejnou cestu na mobilním QRbusu a převezme relační cookies. Stránku vykreslí místní frontend. První volání `getGlobalSettings` tak dostane od QRbusu údaje pro danou obrazovku.

### Platba na mobilu

U nákupu jízdenky na kartu i bez účtu se před odesláním objednávky zobrazí upozornění. Po pěti sekundách se odemkne **Zaplatit**. Tlačítko otevře novou kartu prohlížeče a teprve poté aplikace požádá QRbus o platební odkaz. Při zablokování okna nebo volbě **Zpět** se objednávka neodešle. Úhrada z kreditu má vlastní postup.

Po zaplacení nebo zrušení platby vás brána vrátí na oficiální portál. V původní kartě vyberte **Zaplaceno** nebo **Zrušeno**. Obě volby ovlivní jen místní zobrazení. Přijetí platby a platnost jízdenky ověřte v QRbusu. Pokud se brána po odeslání neotevřela, před dalším pokusem zkontrolujte stav objednávky.

| Před odesláním | Návrat z brány | Ruční označení |
| --- | --- | --- |
| ![Odpočet nad zamčeným tlačítkem](docs/screenshots/mobile-payment-lock.png) | ![Ruční výběr výsledku platby](docs/screenshots/mobile-payment-result.png) | ![Místní potvrzení volby](docs/screenshots/mobile-payment-marked.png) |

## Desktopový web

[Otevřít desktopovou verzi](http://127.0.0.1:8766/) · [Vyzkoušet dotaz na odjezdy bez účtu](docs/api.md#první-dotaz-bez-účtu)

### Jízdní řády

Mapu můžete vyzkoušet bez účtu. Postup od vyhledání zastávky až po zobrazení trasy na úvodním snímku vypadá takto.

1. Do vyhledávání napište **Adalbertinum** a zvolte zastávku z nabídky.
2. Vyberte **nástupiště 2**. V mapě se objeví nejbližší odjezdy a vpravo uvidíte také cílové zastávky. Přepínačem **Jízdní řády** přejdete na plánované spoje.
3. Vyberte některý odjezd. Na úvodním snímku je to linka **27** směrem na Slezské Předměstí. Na mapě se vykreslí trasa a vpravo pořadí zastávek. Tlačítkem **Změnit směr** zobrazíte opačný směr.

![Odjezdy ze zastávky Adalbertinum, nástupiště 2, na mapě centra Hradce Králové a v bočním panelu](docs/screenshots/adalbertinum.png)

Poloha vozidel se za běhu obnovuje z QRbus. Linku můžete otevřít také přímo z našeptávače.

### Účet a karta

Ikona uživatele otevře přihlášení. Po přihlášení se v horním panelu zobrazí jméno cestujícího, košík a odhlášení. Mezi mapou a účtem lze přecházet ikonami autobusu a uživatele.

| Profil cestujícího | Karta a jízdenka |
| --- | --- |
| ![Ukázkový profil Jana Nováka s iniciálami JN a fiktivní kontaktní adresou](docs/screenshots/profil.png) | ![Ukázková virtuální karta Jana Nováka s měsíční jízdenkou a kreditem 350 Kč](docs/screenshots/karta.png) |

- **Profil** obsahuje osobní a kontaktní údaje. Tlačítko **Žádost o změnu profilu** slouží k odeslání změn. Stav žádostí najdete na kartě **Žádosti**.
- **Karty** zobrazují vlastníka, číslo karty, kategorii cestujícího, kredit a platnost. Pod kartou jsou podle oprávnění dostupné identifikátory, historie a sdílení.
- **Jízdenky** ukazují tarif, zónu a dobu platnosti. U podporovaných jízdenek lze zvolit **Prodloužit**. Při výběru nové jízdenky klient načte nabídku tarifů, zón, platnost a cenu z QRbus.

## Platba kartou

### 1. Kontrola košíku

Před odesláním zkontrolujte cestujícího, číslo karty, položky a celkovou cenu. V ukázce má Jan Novák na kartě kredit 350 Kč a v košíku připravené dobití za 200 Kč. Částka v košíku se do zůstatku započítá teprve po zpracování platby v QRbus.

<img src="docs/screenshots/kosik.png" width="460" alt="Košík Jana Nováka s jednou položkou Dobití kreditu za 200 Kč">

První kliknutí na **Zaplatit** v košíku otevře informační okno. V tomto kroku se objednávka ještě neodesílá. Tlačítko **Zpět** vás vrátí do košíku.

### 2. Otevření platební brány

| Prvních pět sekund | Po odemčení |
| --- | --- |
| ![Zamčené tlačítko Zaplatit a pětisekundový odpočet nad ním](docs/screenshots/platba-odpocet.png) | ![Aktivní červené tlačítko Zaplatit po skončení odpočtu](docs/screenshots/platba.png) |

Tlačítko se zámečkem se odemkne po **pěti sekundách**. Při každém novém otevření okna začne odpočet znovu.

Po druhém kliknutí na **Zaplatit** se otevře nové okno nebo karta prohlížeče. Pokud to prohlížeč dovolí, aplikace odešle objednávku přes `POST /ticketapi/buyTicket`. Podle odpovědi QRbus otevře adresu ČSOB z pole `gatewayUrl`, případně odešle také formulář s poli `requestFields`. Údaje z platební karty zadáváte na bráně ČSOB.

**Původní kartu prohlížeče nechte otevřenou.** Po zaplacení nebo zrušení platby vás brána v druhém okně přesměruje na oficiální portál QRbus. Ten má vlastní přihlašovací relaci a může znovu vyžádat přihlášení. Popsaný postup se týká platby přes externí bránu. Úhrada jízdenky z kreditu má samostatný průběh.

### 3. Návrat do aplikace

Vraťte se do původní karty prohlížeče a vyberte, jak platba dopadla. Lokální klient nemůže číst adresu ani obsah okna na jiné doméně, takže z přesměrování automaticky nepozná výsledek.

| Volba | Co se stane v lokální aplikaci |
| --- | --- |
| **Zaplaceno** | Otevře se `/finalize?order=1`, zobrazí se fajfka a vyprázdní se místní košík. |
| **Zrušeno** | Okno se zavře a obsah košíku zůstane zachovaný. Už odeslanou platbu tím nestornujete. |

| Výběr výsledku | Po volbě Zaplaceno |
| --- | --- |
| ![Dialog s volbami Zrušeno a Zaplaceno a vysvětlením ručního dokončení](docs/screenshots/navrat.png) | ![Fajfka s upozorněním, že přijetí platby potvrzuje pouze QRbus](docs/screenshots/dokonceni.png) |

> [!WARNING]
> **Fajfka potvrzuje pouze vaši volbu.** Ani jedno tlačítko nemění stav platby na serveru. Po návratu obnovte účet a ověřte novou jízdenku, zůstatek nebo historii transakcí. Pokud si výsledkem nejste jistí, před dalším pokusem zkontrolujte objednávku na [oficiálním portálu](https://dpmhk.qrbus.me/).

### Když se brána neotevře

- **Prohlížeč zablokoval nové okno.** Aplikace v tomto případě objednávku neodeslala. Povolte vyskakovací okna pro místní adresu a znovu zvolte **Zaplatit**.
- **Okno se otevřelo, ale brána se nenačetla.** Objednávka už mohla odejít. Zkontrolujte její stav v QRbus. Proxy nákup sama neopakuje.
- **Okno jste zavřeli během platby.** Zavření okna samo o sobě nepotvrzuje úspěch ani zrušení. Stav ověřte stejně jako při výpadku spojení.

## Jak spolu části projektu komunikují

| Součást | Úloha |
| --- | --- |
| [Vstup desktopu](desktop/index.php) a [vstup mobilu](mobile/index.php) | Každá aplikace má vlastní adresu a rozpoznává zařízení. |
| [desktop](desktop/) | Desktopová mapa OpenLayers, jízdní řády a účtový modul Vue |
| [mobile](mobile/) | Samostatná mobilní aplikace s mapou, vyhledáváním, kartami a profilem |
| [Desktopový router](desktop/server.php) a [mobilní router](mobile/server.php) | Obsluhují soubory, navigaci a příslušné cesty API. |
| [Desktopová proxy](desktop/proxy.php) a [mobilní proxy](mobile/proxy.php) | Předávají požadavky na `https://dpmhk.qrbus.me` nebo `https://m.dpmhk.qrbus.me` podle klienta a vracejí odpovědi prohlížeči. |
| [Platba na desktopu](desktop/js/checkout.js) a [platba na mobilu](mobile/js/checkout.js) | Řídí odpočet, samostatné okno brány a ruční dokončení v místní aplikaci. |

Prohlížeč volá API na stejné lokální adrese jako frontend. PHP tak zprostředkuje komunikaci s QRbus bez potřeby měnit nastavení CORS vzdáleného serveru. Desktop používá cookie `SSID`. Mobilní cookies mají lokální předponu `qrm_`, aby se ani na stejném hostiteli nepředávaly druhému backendu. Projekt neukládá vlastní kopii účtu. Dopravní data se načítají ze sítě, stejně jako mapové dlaždice.

V [dokumentaci API](docs/api.md) najdete metody, cesty a parametry pro jízdní řády, účet, karty, tarify a doklady včetně spustitelného příkladu pro odjezdy bez přihlášení.

## Rozsah a omezení

Označení 1:1 vyjadřuje cíl zachovat vzhled a ovládání obou portálů. Projekt vychází z jejich HTML, stylů, grafiky a sestavených skriptů. Každá verze přesměruje návštěvníka přímo na druhou podle vlastní konfigurace. Obě verze při první návštěvě zobrazují upozornění na neoficiální projekt.

Otevření platebního okna, odpočet a obě ruční volby jsem otestoval se simulovanou odpovědí brány. Celý průběh skutečné platby až po připsání částky jsem neověřil. Dostupnost funkcí závisí na účtu a aktuálním rozhraní provozovatele.

Jde o nezávislý projekt. Dopravní podnik ani provozovatel QRbus jej nevydává jako svou oficiální aplikaci. Názvy, loga a převzaté součásti patří příslušným vlastníkům.

## English summary

An unofficial 1:1 rebuild of the QRbus desktop and mobile portals for Hradec Králové’s public transport operator. I built it for educational purposes to explore live transit maps, timetables, passenger accounts and ticket purchases. Run `start.cmd` on Windows or `php start.php` from the repository root. Open either the [desktop](http://127.0.0.1:8766/) or [mobile](http://127.0.0.1:8767/) site. Each runs independently and redirects devices directly to the other site using its own `config.php`.

The PHP proxy connects to the **live QRbus service**. The screenshots use a fictional passenger and a simulated checkout. During normal use, account changes and orders are real. On both sites, ticket purchases by bank card have a five-second confirmation delay and open the gateway in a separate tab or window. The gateway returns to the official portal. Choosing **Paid** displays a local acknowledgement and also clears the local cart on desktop. Only QRbus can confirm receipt of payment. Check your account before retrying an uncertain transaction.
