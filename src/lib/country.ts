export function countryKey(country: unknown) {
  return typeof country === 'string' ? country.trim().replace(/\s+/g, ' ').toLowerCase() : '';
}
