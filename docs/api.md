# Rozhraní QRbus

[Zpět na README](../README.md)

Tento neoficiální přehled popisuje požadavky webového klienta. Rozhraní se může měnit spolu s portálem. [Mobilní API](#mobilní-api) má vlastní adresu. Desktopové cesty jsou relativní k adrese `http://127.0.0.1:8766`. PHP proxy zachovává cestu a směruje ji na `https://dpmhk.qrbus.me`.

## První dotaz bez účtu

Po [spuštění serveru](../README.md#spuštění) otevřete [seznam nástupišť](http://127.0.0.1:8766/index/getAllPlatforms). Následující příklad lze spustit v konzoli prohlížeče na lokální mapě. Vyhledá nástupiště podle jména a načte odjezdy pro první shodu.

```js
async function departures(name) {
  const response = await fetch('/index/getAllPlatforms');
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const { platforms } = await response.json();
  const platform = platforms.find(p => p.name === name);
  if (!platform) throw new Error('Nástupiště nenalezeno');

  const result = await fetch('/index/getDeparturesOnPlatformWeb', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
    body: JSON.stringify({ platformIds: [platform.id] })
  });
  if (!result.ok) throw new Error(`HTTP ${result.status}`);
  return result.json();
}

console.log(await departures('Adalbertinum'));
```

Jedna zastávka může mít několik nástupišť. Pole `id` označuje konkrétní nástupiště, zatímco `stopId` identifikuje zastávku. Klient u dopravních dotazů POST používá serializovaný JSON v těle požadavku s výchozí formulářovou hlavičkou jQuery.

## Mapa a jízdní řády

Všechny cesty v této části začínají `/index/`. Způsob sestavení požadavků je vidět v [mapovém klientovi](../desktop/js/index/main.js).

| Metoda a cesta | Obsah odpovědi |
| --- | --- |
| GET `getLinesWithRoutes` | Pole `lines` s linkami, směry a variantami tras |
| GET `getAllPlatforms` | Pole `platforms` s názvy, souřadnicemi a identifikátory nástupišť |
| GET `getAllRtdVehicles` | Pole `vehicles` a čas aktualizace `actualTimestamp` |
| GET `getAllStops` | Zastávky |
| GET `getAllPlaces` | Místa pro vyhledávání |
| GET `getAllVehicles` | Seznam vozidel |

| Cesta pro POST | Pole v těle požadavku |
| --- | --- |
| `getAllLines`, `getLineStops`, `getLineStopList` | `lineId` |
| `getRoute` | `lineId`, `routeId` |
| `getStopsOnRoute` | `routeId` |
| `getStopsOnTrip` | `lineNumberText`, `tripNumber` |
| `getPlatformsDataWithHistory` | `lineNumber`, `tripNumber`, `routeNumber`, `obuNumber` |
| `getStopRouteSchedule` | `stopId`, `routeId` |
| `getStopLineSchedule` | `stopId`, `lineId` |
| `getPlatformLineSchedule` | `platformId`, `lineId` |
| `getTripsOnStop`, `getDeparturesOnStopWeb` | Pole `stopIds` |
| `getTripsOnPlatform`, `getDeparturesOnPlatformWeb` | Pole `platformIds` |
| `getAnnouncementsRepeat` | `stopId` |
| `getGeoLocation` | `searchText` |

## Relace a účet

Prohlížeč udržuje relaci pomocí cookie `SSID` s příznakem `HttpOnly`. Přístup k údajům o účtu a kartách řídí backend. Příklady neobsahují přihlašovací údaje ani identifikátory cestujících.

| Metoda | Cesta | Účel |
| --- | --- | --- |
| GET | `/accountapi/getUId` | Ověření relace. Hodnota `success: false` je běžná u nepřihlášeného návštěvníka. |
| GET | `/accountapi/getLanguages`, `/accountapi/getCountries` | Dostupné jazyky a země |
| GET | `/accountapi/getCities/{countryId}` | Města pro vybranou zemi |
| POST | `/accountapi/getGlobalSettings` | Nastavení funkcí portálu |
| POST | `/accountapi/login` | Přihlášení přes formulář portálu |
| GET | `/userapi/getAccountDetail` | Profil přihlášeného uživatele a jeho karty |
| POST | `/accountapi/getImage` | Načtení obrázku |
| GET | `/accountapi/getCardIdentifiers/{snr}` | Identifikátory karty |
| GET | `/cardapi/getCardHistory/{snr}/{offset}/{limit}` | Stránkovaná historie jízdenek a transakcí |
| GET | `/accountapi/logout` | Ukončení relace |

## Tarify, jízdenky a doklady

Parametry ve složených závorkách zastupují hodnoty z vybrané karty, tarifu a zóny. Klient předává začátek platnosti jako čas Unix v sekundách.

| Metoda | Cesta | Účel |
| --- | --- | --- |
| GET | `/ticketapi/getTariffs/{snr}` | Dostupné tarify |
| GET | `/ticketapi/getZones/{tariffId}` | Zóny tarifu |
| GET | `/ticketapi/getTariffInformation/{tariffId}` | Vlastnosti tarifu |
| GET | `/ticketapi/getTariffTimeValidity/{tariffId}` | Časová omezení |
| GET | `/ticketapi/getValidity/{tariffId}/{zoneId}/{validFrom}` | Začátek a konec platnosti |
| GET | `/ticketapi/getPrice/{tariffId}/{zoneId}/{validFrom}/{paymentTypeId}` | Cena v poli `priceInCents` a měna v `currencySymbol` |
| POST | `/ticketapi/buyTicket`, `/ticketapi/buyTicketWithCard` | Zahájení skutečného nákupu |
| GET | `/taxapi/getTicketsByVariableSymbol/{symbol}` | Vyhledání podkladů k dokladu |
| GET | `/tax/invoice/{symbol}`, `/tax/receipt/{orderId}` | Doklady k platbě |

## Chyby spojení

Proxy při vybraných dočasných chybách jednou zopakuje čtení dopravních dat přes GET, ověření relace a vybrané dotazy na země, jazyky, nastavení, mapové prvky nebo detail účtu. Jeden pokus u těchto čtení má limit 20 sekund. Přihlášení, odhlášení, změny dat ani nákupy automaticky neopakuje.

Pokud spojení selže v cURL, lokální server vrátí HTTP 502 a číslo chyby v hlavičce `X-QRbus-Curl-Error`. Pokud odpověděl vzdálený server, proxy předá jeho HTTP stav. Před opakováním platby vždy ověřte stav objednávky.


## Mobilní API

Mobilní frontend posílá JSON na místní `http://127.0.0.1:8767/api/…`. Proxy zachová cestu, metodu, dotaz a tělo a předá je na `https://m.dpmhk.qrbus.me`. Mobilní požadavky se nepřevádějí na desktopové. Následující výběr vychází z požadavků webu a ze sestaveného mobilního klienta.

### Otevření stránky a relace

Při přímém otevření například `/account/login` načte PHP stejnou cestu na mobilním portálu. Z odpovědi převezme relační cookies a prohlížeči vydá místní HTML. Následné `POST /api/settings/getGlobalSettings` může obsahovat `currentViewData` pro danou obrazovku. Při běžném otevření `/` bez parametrů aplikace tento úvodní požadavek vynechá.

Prohlížeč sdílí cookies mezi porty stejného hostitele. Mobilní proxy proto ukládá jejich názvy s předponou `qrm_` a před odesláním do QRbusu je převádí zpět. Desktopová proxy používá pouze `SSID`. Přihlášení do jedné aplikace nepřihlásí uživatele do druhé.

### Vybrané mobilní požadavky

| Metoda | Cesta | Účel |
| --- | --- | --- |
| POST | `/api/settings/getGlobalSettings` | Nastavení aplikace, hranice mapy a výchozí střed |
| POST | `/api/rest/cards/getCountries` | Země pro formuláře |
| POST | `/api/rest/rtdwebglobal/getNearElements` | Nejbližší prvky k zadané poloze |
| POST | `/api/rest/rtdwebglobal/getElements` | Prvky v aktuálním výřezu mapy |
| POST | `/api/rest/rtdwebglobal/searchElements` | Vyhledání zastávky |
| POST | `/api/rest/rtdwebglobal/getVehicleStatus` | Stav vozidel v mapě |
| POST | `/api/rest/tablecommunication/getDeparturesOnPlatformWeb` | Odjezdy na nástupišti |
| POST | `/api/auth/signIn`, `/api/auth/signOut` | Přihlášení a odhlášení |
| POST | `/api/auth/getAccountDetail` | Detail účtu |
| POST | `/api/rest/publiccards/getCardHistory` | Historie karty |
| POST | `/api/rest/publiccards/getCardTariffs` | Nabídka tarifů |
| POST | `/api/rest/publiccards/computeTicketPrice` | Výpočet ceny |
| POST | `/api/sale/buyTickets` | Vytvoření skutečné objednávky |

Při platbě za jízdenku přes bránu čeká klient na potvrzení v [platebním okně](../README.md#platba-na-mobilu). Teprve po odemčení tlačítka a úspěšném otevření nové karty odešle `buyTickets`. Odkaz z `gatewayUrl` otevře beze změny. Volby **Zaplaceno** a **Zrušeno** neodesílají další objednávku. Místní `/finalize?order=1` není doklad o přijetí platby.

### Příklad bez přihlášení

Příklad načtení nastavení bez účtu z konzole na mobilním webu.

```js
const response = await fetch('/api/settings/getGlobalSettings', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' }
});
if (!response.ok) throw new Error(`HTTP ${response.status}`);
const { settings } = await response.json();
console.log(settings.areaData);
```
