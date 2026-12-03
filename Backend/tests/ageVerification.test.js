import {
  calculateAge,
  getMinimumUserAge,
  parseDateOfBirth,
} from "../utils/ageVerification.js";

describe("age verification helpers", () => {
  test("accepts only real ISO calendar dates", () => {
    expect(parseDateOfBirth("2000-02-29")).toEqual(
      new Date("2000-02-29T00:00:00.000Z"),
    );
    expect(parseDateOfBirth("2001-02-29")).toBeNull();
    expect(parseDateOfBirth("02/29/2000")).toBeNull();
  });

  test("calculates age based on whether the birthday has passed", () => {
    const dateOfBirth = new Date("2000-06-15T00:00:00.000Z");
    expect(calculateAge(dateOfBirth, new Date("2025-06-14T23:59:59.000Z"))).toBe(
      24,
    );
    expect(calculateAge(dateOfBirth, new Date("2025-06-15T00:00:00.000Z"))).toBe(
      25,
    );
  });

  test("uses the configured minimum age and defaults to 18", () => {
    const previousMinimumAge = process.env.MINIMUM_USER_AGE;

    try {
      delete process.env.MINIMUM_USER_AGE;
      expect(getMinimumUserAge()).toBe(18);

      process.env.MINIMUM_USER_AGE = "21";
      expect(getMinimumUserAge()).toBe(21);
    } finally {
      if (previousMinimumAge === undefined) {
        delete process.env.MINIMUM_USER_AGE;
      } else {
        process.env.MINIMUM_USER_AGE = previousMinimumAge;
      }
    }
  });
});
