export function getMinimumUserAge() {
  const minimumAge = Number(process.env.MINIMUM_USER_AGE || 18);

  if (!Number.isInteger(minimumAge) || minimumAge < 1 || minimumAge > 120) {
    throw new Error("MINIMUM_USER_AGE must be an integer between 1 and 120.");
  }

  return minimumAge;
}

export function parseDateOfBirth(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const dateOfBirth = new Date(`${value}T00:00:00.000Z`);
  if (
    Number.isNaN(dateOfBirth.getTime()) ||
    dateOfBirth.toISOString().slice(0, 10) !== value
  ) {
    return null;
  }

  return dateOfBirth;
}

export function calculateAge(dateOfBirth, today = new Date()) {
  if (!(dateOfBirth instanceof Date) || Number.isNaN(dateOfBirth.getTime())) {
    return null;
  }

  let age = today.getUTCFullYear() - dateOfBirth.getUTCFullYear();
  const birthdayHasPassed =
    today.getUTCMonth() > dateOfBirth.getUTCMonth() ||
    (today.getUTCMonth() === dateOfBirth.getUTCMonth() &&
      today.getUTCDate() >= dateOfBirth.getUTCDate());

  if (!birthdayHasPassed) age -= 1;
  return age;
}
