/** Number formatting that keeps small amounts readable instead of rounding them to 0. */

export function makeFormatters(locale?: string) {
  const whole = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const oneDecimal = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const scaled = (value: number) => (value < 10 ? oneDecimal : whole).format(value);

  return {
    count: (value: number) => whole.format(value),
    perWeek: (value: number) => oneDecimal.format(value),
    litres: (value: number) => `${scaled(value)} L`,
    caffeine: (grams: number) =>
      grams > 0 && grams < 1 ? `${whole.format(grams * 1000)} mg` : `${scaled(grams)} g`,
    height: (metres: number) =>
      metres > 0 && metres < 1 ? `${whole.format(metres * 100)} cm` : `${scaled(metres)} m`,
  };
}
