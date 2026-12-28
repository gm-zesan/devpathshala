const BANGLA_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBanglaDigits(value: number | string): string {
    return String(value).replace(/\d/g, (d) => BANGLA_DIGITS[Number(d)] ?? d);
}
