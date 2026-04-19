export const CITY_COLORS = [
  '#4B87C5',
  '#E07B5C',
  '#5F9E74',
  '#8B6FBE',
  '#C9963A',
  '#C2607A',
  '#4AADA5',
  '#6B7FA8',
]

export function assignCityColors(cities: string[]): Record<string, string> {
  const map: Record<string, string> = {}
  cities.forEach((city, i) => {
    map[city] = CITY_COLORS[i % CITY_COLORS.length]
  })
  return map
}

export function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}
