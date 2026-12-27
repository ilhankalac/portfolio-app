/**
 * Countries and cities I've visited, compiled from the locations of my photos.
 * Transit-only stops (airports, drives through a country) are left out.
 */

export interface Country {
  name: string
  /** ISO 3166-1 alpha-2; used for photo paths. */
  code: string
  continent: 'Europe' | 'Asia'
  /** Year of the first visit, from the earliest photo taken there. */
  since: number
  cities: string[]
  /**
   * Number of photos in /public/images/travel/<code>/ (1.webp … n.webp).
   * 0 when there are none.
   */
  photos: number
}

/** In the order I first went, most recent first. */
export const countries: Country[] = [
  { name: 'Netherlands', code: 'NL', continent: 'Europe', since: 2026, photos: 4, cities: ['Amsterdam'] },
  { name: 'Estonia', code: 'EE', continent: 'Europe', since: 2026, photos: 4, cities: ['Tallinn'] },
  { name: 'Finland', code: 'FI', continent: 'Europe', since: 2026, photos: 3, cities: ['Helsinki'] },
  { name: 'Spain', code: 'ES', continent: 'Europe', since: 2026, photos: 4, cities: ['Barcelona'] },
  { name: 'Sweden', code: 'SE', continent: 'Europe', since: 2025, photos: 2, cities: ['Malmö'] },
  { name: 'Denmark', code: 'DK', continent: 'Europe', since: 2025, photos: 4, cities: ['Copenhagen', 'Helsingør'] },
  { name: 'Albania', code: 'AL', continent: 'Europe', since: 2024, photos: 0, cities: ['Tirana'] },
  { name: 'Croatia', code: 'HR', continent: 'Europe', since: 2024, photos: 2, cities: ['Dubrovnik'] },
  { name: 'Austria', code: 'AT', continent: 'Europe', since: 2024, photos: 4, cities: ['Graz', 'Vienna'] },
  { name: 'Japan', code: 'JP', continent: 'Asia', since: 2023, photos: 4, cities: ['Tokyo', 'Kyoto', 'Osaka', 'Hiroshima'] },
  { name: 'Qatar', code: 'QA', continent: 'Asia', since: 2023, photos: 3, cities: ['Doha'] },
  { name: 'Germany', code: 'DE', continent: 'Europe', since: 2022, photos: 3, cities: ['Giessen', 'Marburg', 'Frankfurt', 'Berlin', 'Hamburg', 'Bremen', 'Oldenburg', 'Hannover', 'Stuttgart', 'Dortmund', 'Mainz', 'Rostock'] },
  { name: 'North Macedonia', code: 'MK', continent: 'Europe', since: 2022, photos: 0, cities: ['Skopje'] },
  { name: 'Bosnia and Herzegovina', code: 'BA', continent: 'Europe', since: 2021, photos: 4, cities: ['Sarajevo'] },
  { name: 'Serbia', code: 'RS', continent: 'Europe', since: 2018, photos: 3, cities: ['Belgrade', 'Novi Sad', 'Sremski Karlovci', 'Novi Pazar', 'Zlatibor', 'Nova Varoš'] },
]

export const continents = [...new Set(countries.map(country => country.continent))]

/**
 * Full-size photo URLs for a country. Hosting caches images as immutable for a
 * year, so bump `v` whenever an existing photo file is replaced.
 */
export const photoUrls = (country: Country) =>
  Array.from({ length: country.photos }, (_, i) => `/images/travel/${country.code.toLowerCase()}/${i + 1}.webp?v=2`)
