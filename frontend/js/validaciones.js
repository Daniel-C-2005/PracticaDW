export const isEmailValid = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

export const isPasswordValid = (password) => typeof password === 'string' && password.length >= 8;

const toDateOnly = (date) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));

export const isDateWithin30Days = (isoDate) => {
  const d = toDateOnly(new Date(`${isoDate}T00:00:00Z`));
  const today = toDateOnly(new Date());
  const max = new Date(today);
  max.setUTCDate(max.getUTCDate() + 30);

  return d >= today && d <= max;
};

export const isRequiredFilled = (...values) => values.every((v) => String(v || '').trim().length > 0);
