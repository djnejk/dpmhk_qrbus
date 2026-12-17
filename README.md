# DPmHK QRbus

**Neoficiální 1:1 rebuild webového portálu QRbus Dopravního podniku města Hradce Králové.**

Projekt jsem sestavil pro vzdělávací účely. Na jednom místě ukazuje, jak se z dat o linkách a vozidlech skládá mapa, jak se ke kartě cestujícího přiřazují jízdenky a jak e-shop předává objednávku platební bráně.

[Spuštění](#spuštění) · [Jízdní řády](#jízdní-řády) · [Účet a karta](#účet-a-karta) · [Platba kartou](#platba-kartou) · [Přehled API](docs/api.md) · [English summary](#english-summary)

![Hradec Králové a trasa linky 27 s vozidlem u Adalbertina. Vpravo je schéma zastávek a přepínač směru.](docs/screenshots/mapa-hk.png)



> [!IMPORTANT]
> **Lokální web komunikuje s ostrým systémem QRbus.** Přihlášení, změny údajů a objednávky se odesílají skutečné službě. Pro běžný nákup jízdenek doporučuji [oficiální portál](https://dpmhk.qrbus.me/). Jan Novák, jeho karta, jízdenka i částky níže jsou smyšlené údaje použité pouze při pořizování snímků. Platební brána byla pro ukázku simulovaná.

## Spuštění

Potřebujete PHP s rozšířením cURL, připojení k internetu a moderní prohlížeč. Projekt jsem otestoval na PHP 8.5 a v Chromiu. Sestavení frontendu ani vlastní databáze nejsou potřeba.

### Lokální spuštění

Ve Windows spusťte [start.cmd](start.cmd) v kořeni projektu. Při prvním spuštění vytvoří lokální `config.php` podle [config.php.example](config.php.example). Existující nastavení zachová. Pokud je port 8766 obsazený, druhý server nespustí.

Při ručním spuštění nejprve vytvořte konfiguraci. Tento krok stačí udělat jednou.

```sh
# Linux a macOS
test -f config.php || cp config.php.example config.php
```

```powershell
# Windows PowerShell
if (!(Test-Path config.php)) { Copy-Item config.php.example config.php }
```

Potom v kořeni projektu spusťte server.

```sh
php -d enable_post_data_reading=0 -d display_errors=0 -S 127.0.0.1:8766 server.php
```

Otevřete [mapu](http://127.0.0.1:8766/) nebo [přihlášení](http://127.0.0.1:8766/account/login). Použijte adresu `127.0.0.1`. Samostatné otevření `index.html` nespustí PHP proxy. Server ukončíte pomocí **Ctrl+C**.

### Nastavení prostředí

V každé instalaci upravujte pouze `config.php` v kořeni projektu. Git tento soubor ignoruje. V repozitáři je pouze [vzor](config.php.example). Do pole `host` patří název hostitele bez protokolu, portu a cesty.

| `environment` | `host` | Přístup |
| --- | --- | --- |
| `local` | `127.0.0.1` | HTTP pouze z místního počítače. Port určuje webový server. |
| `production` | Vlastní doména | HTTPS na výchozím portu 443. Server kontroluje doménu a původ požadavku. |

**Obě prostředí komunikují s ostrým QRbus.** Volba prostředí nastavuje přístup k webu a zabezpečení cookies. Nepřepíná platební bránu do testovacího režimu.

Pro místní Nginx je k dispozici [nginx.config.example](nginx.config.example). Při nasazení na vlastní doméně použijte platný certifikát, přesměrování HTTP na HTTPS a omezení přístupu pro oprávněné uživatele. Nginx musí předat PHP-FPM informaci o HTTPS (`fastcgi_param HTTPS $https if_not_empty;`). Aplikační požadavky směrujte do `server.php`. Zabraňte přímému stahování konfiguračních souborů i jejich záloh.

Při chybě **500** zkontrolujte přítomnost, čitelnost a syntaxi `config.php` příkazem `php -l config.php`. Při chybě **403** porovnejte adresu v prohlížeči s nastavením prostředí, domény a HTTPS.

## Jízdní řády

Mapu můžete vyzkoušet bez účtu. Postup od vyhledání zastávky až po zobrazení trasy na úvodním snímku vypadá takto.

1. Do vyhledávání napište **Adalbertinum** a zvolte zastávku z nabídky.
2. Vyberte **nástupiště 2**. V mapě se objeví nejbližší odjezdy a vpravo uvidíte také cílové zastávky. Přepínačem **Jízdní řády** přejdete na plánované spoje.
3. Vyberte některý odjezd. Na úvodním snímku je to linka **27** směrem na Slezské Předměstí. Na mapě se vykreslí trasa a vpravo pořadí zastávek. Tlačítkem **Změnit směr** zobrazíte opačný směr.

![Odjezdy ze zastávky Adalbertinum, nástupiště 2, na mapě centra Hradce Králové a v bočním panelu](docs/screenshots/adalbertinum.png)

Poloha vozidel se za běhu obnovuje z QRbus. Pokud po výběru čísla linky přímo z našeptávače zůstane schéma prázdné, otevřete linku přes konkrétní odjezd ze zastávky.

## Účet a karta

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
| [index.html](index.html), [js](js/) a [css](css/) | Lokální frontend s mapou OpenLayers, jízdními řády a účtovým modulem Vue. |
| [server.php](server.php) | Obsluhuje lokální soubory a navigaci, vybírá jazyk a připravuje relaci QRbus. |
| [proxy.php](proxy.php) | Předává požadavky na pevně nastavený backend `https://dpmhk.qrbus.me` a vrací odpovědi prohlížeči. |
| [js/checkout.js](js/checkout.js) a [css/checkout.css](css/checkout.css) | Řídí odpočet, samostatné okno brány a ruční dokončení v místní aplikaci. |

Prohlížeč volá API na stejné lokální adrese jako frontend. PHP tak zprostředkuje komunikaci s QRbus bez potřeby měnit nastavení CORS vzdáleného serveru. Relaci udržuje cookie `SSID` s příznakem `HttpOnly`. Projekt neukládá vlastní kopii účtu. Dopravní data se načítají ze sítě, stejně jako mapové dlaždice.

V [dokumentaci API](docs/api.md) najdete metody, cesty a parametry pro jízdní řády, účet, karty, tarify a doklady včetně spustitelného příkladu pro odjezdy bez přihlášení.

## Rozsah a omezení

Označení 1:1 vyjadřuje cíl zachovat vzhled a ovládání desktopového portálu. Projekt vychází z jeho HTML, stylů, grafiky a sestavených skriptů. Na úzkých displejích zůstává otevřený lokální klient. Přesměrování na samostatnou mobilní službu a analytika jsou vypnuté. Oproti originálu přibyl také popsaný postup platby v samostatném okně.

Otevření platebního okna, odpočet a obě ruční volby jsem otestoval se simulovanou odpovědí brány. Celý průběh skutečné platby až po připsání částky jsem neověřil. Dostupnost funkcí závisí na účtu a aktuálním rozhraní provozovatele.

Jde o nezávislý projekt. Dopravní podnik ani provozovatel QRbus jej nevydává jako svou oficiální aplikaci. Názvy, loga a převzaté součásti patří příslušným vlastníkům.

## English summary

An unofficial 1:1 rebuild of the QRbus desktop portal for Hradec Králové’s public transport operator. I built it for educational purposes to explore live transit maps, timetables, passenger accounts and ticket purchases. Run `start.cmd` on Windows, or copy `config.php.example` to `config.php` and use the PHP command [above](#spuštění), then open the [local map](http://127.0.0.1:8766/).

The PHP proxy connects to the **live QRbus service**. The screenshots use a fictional passenger and a simulated checkout. During normal use, account changes and orders are real. Card payments open in a separate window. The gateway returns to the official portal. Choosing **Paid** in the local tab clears the local cart and displays a check mark. Only QRbus can confirm receipt of payment. Check your account before retrying an uncertain transaction.
