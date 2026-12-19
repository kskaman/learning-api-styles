export interface Forecast {
  /** For example 2026-12-19 */
  date: string
  /** In degrees Celsius */
  temperature: number
  /** In percent */
  rainProbability: number
}
