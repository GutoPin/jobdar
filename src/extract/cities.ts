/**
 * Cities and US states that posts name in place of a country. Left out on
 * purpose: names that are also words or technologies (Phoenix, Nice, Reading,
 * Mobile) and Georgia, which is a state and a country.
 */
export const CITIES: Record<string, string> = {
  US: "New York(?: City)?|NYC|San Francisco(?: Bay Area)?|SF|Bay Area|Silicon Valley|Los Angeles|San Diego|San Jose|Palo Alto|Mountain View|Menlo Park|Sunnyvale|Santa Clara|Oakland|Berkeley|Seattle|Bellevue|Portland|Boston|Chicago|Austin|Dallas|Houston|Denver|Boulder|Atlanta|Miami|Philadelphia|Pittsburgh|Washington|Salt Lake City|Minneapolis|Detroit|Nashville|Raleigh|Brooklyn|Manhattan|Alabama|Alaska|Arizona|Arkansas|California|Colorado|Connecticut|Delaware|Florida|Hawaii|Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maine|Maryland|Massachusetts|Michigan|Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New Hampshire|New Jersey|New Mexico|North Carolina|North Dakota|Ohio|Oklahoma|Oregon|Pennsylvania|Rhode Island|South Carolina|South Dakota|Tennessee|Texas|Utah|Vermont|Virginia|West Virginia|Wisconsin|Wyoming",
  Canada:
    "Toronto|Vancouver|Montr[eé]al|Ottawa|Calgary|Waterloo|Ontario|British Columbia|Qu[eé]bec|Alberta",
  UK: "London|Manchester|Edinburgh|Bristol|Cambridge|Oxford|Glasgow",
  Germany:
    "Berlin|Munich|M[uü]nchen|Hamburg|Cologne|Frankfurt|Stuttgart|D[uü]sseldorf",
  France: "Paris|Lyon|Toulouse",
  Spain: "Madrid|Barcelona|Valencia|M[aá]laga",
  Portugal: "Lisbon|Lisboa|Porto",
  Netherlands: "Amsterdam|Rotterdam|Utrecht|Eindhoven|The Hague",
  Belgium: "Brussels|Ghent|Antwerp",
  Ireland: "Dublin",
  Poland: "Warsaw|Krak[oó]w|Wroc[lł]aw",
  Sweden: "Stockholm|Gothenburg",
  Norway: "Oslo",
  Denmark: "Copenhagen",
  Finland: "Helsinki",
  Switzerland: "Zurich|Z[uü]rich|Geneva|Lausanne|Basel",
  Austria: "Vienna",
  Italy: "Milan|Rome|Turin",
  Greece: "Athens",
  "Czech Republic": "Prague|Brno",
  Romania: "Bucharest|Cluj",
  Estonia: "Tallinn",
  Ukraine: "Kyiv|Kiev|Lviv",
  Turkey: "Istanbul",
  Israel: "Tel Aviv|Jerusalem|Haifa",
  India:
    "Bangalore|Bengaluru|Mumbai|New Delhi|Delhi|Hyderabad|Pune|Chennai|Gurgaon|Gurugram|Noida",
  Pakistan: "Karachi|Lahore|Islamabad",
  Philippines: "Manila|Cebu",
  Japan: "Tokyo|Osaka",
  Australia: "Sydney|Melbourne|Brisbane|Perth",
  "New Zealand": "Auckland|Wellington",
  "South Africa": "Cape Town|Johannesburg",
  Mexico: "Mexico City|Ciudad de M[eé]xico|CDMX|Guadalajara|Monterrey",
  Brazil:
    "S[aã]o Paulo|Rio de Janeiro|Belo Horizonte|Florian[oó]polis|Curitiba|Bras[ií]lia",
  Argentina: "Buenos Aires",
  Colombia: "Bogot[aá]|Medell[ií]n",
  Chile: "Santiago(?: de Chile)?",
  Peru: "Lima",
  Uruguay: "Montevideo",
  Ecuador: "Quito|Guayaquil",
  Bolivia: "La Paz",
  Venezuela: "Caracas",
  Panama: "Panama City",
};

/**
 * The end of "Jersey City, NJ", for a city that is not in the list. Only the
 * codes that are not also a country's or a word: "Tel Aviv, IL" is in Israel.
 */
export const US_STATE =
  "(?<=[a-z]),? (?:AZ|CT|FL|MI|MN|NC|NJ|NV|NY|OH|TN|TX|UT|VA|WA|WI)\\b";
