# Rozhraní QRbus

[Zpět na README](../README.md)

Tento neoficiální přehled popisuje požadavky webového klienta. Rozhraní se může měnit spolu s portálem. Cesty jsou relativní k adrese `http://127.0.0.1:8766`. PHP proxy zachovává cestu a směruje ji na `https://dpmhk.qrbus.me`.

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

Všechny cesty v této části začínají `/index/`. Způsob sestavení požadavků je vidět v [mapovém klientovi](../js/index/main.js).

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

Proxy při vybraných dočasných chybách jednou zopakuje čtení dopravních dat přes GET, ověření relace, načtení zemí, jazyků, nastavení nebo detailu účtu. Přihlášení, odhlášení, změny dat ani nákupy automaticky neopakuje.

Pokud spojení selže v cURL, lokální server vrátí HTTP 502 a číslo chyby v hlavičce `X-QRbus-Curl-Error`. Pokud odpověděl vzdálený server, proxy předá jeho HTTP stav. Před opakováním platby vždy ověřte stav objednávky.
