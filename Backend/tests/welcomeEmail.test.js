import { jest } from "@jest/globals";

const { sendWelcomeEmail } = await import("../utils/sendWelcomeEmail.js");

describe("signup welcome email", () => {
  const originalFetch = globalThis.fetch;
  const originalEnvironment = {
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    SENDER_EMAIL: process.env.SENDER_EMAIL,
    APP_URL: process.env.APP_URL,
  };

  beforeEach(() => {
    process.env.RESEND_API_KEY = "test-api-key";
    process.env.SENDER_EMAIL = "Intervyo <welcome@example.com>";
    process.env.APP_URL = "https://intervyo.example";
    globalThis.fetch = jest.fn();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  afterAll(() => {
    for (const [key, value] of Object.entries(originalEnvironment)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  });

  it("sends the welcome template with the configured Resend sender", async () => {
    globalThis.fetch.mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers(),
      json: async () => ({ id: "email-1" }),
    });

    await expect(
      sendWelcomeEmail({ email: "new@example.com", name: "New User" }),
    ).resolves.toBe("email-1");

    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    const [url, options] = globalThis.fetch.mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails");
    const message = JSON.parse(options.body);
    expect(message).toMatchObject({
      from: "Intervyo <welcome@example.com>",
      to: ["new@example.com"],
      html: expect.stringContaining("Hi New User,"),
      text: expect.stringContaining("Hi New User,"),
    });
  });

  it("reports missing Resend configuration", async () => {
    delete process.env.RESEND_API_KEY;

    await expect(
      sendWelcomeEmail({ email: "new@example.com", name: "New User" }),
    ).rejects.toThrow("RESEND_API_KEY and SENDER_EMAIL must be configured.");
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it("propagates delivery errors from Resend", async () => {
    globalThis.fetch.mockResolvedValue({
      ok: false,
      status: 400,
      statusText: "Bad Request",
      headers: new Headers(),
      text: async () => JSON.stringify({ message: "Rejected sender" }),
    });

    await expect(
      sendWelcomeEmail({ email: "new@example.com", name: "New User" }),
    ).rejects.toThrow("Resend could not deliver the welcome email: Rejected sender");
  });
});
