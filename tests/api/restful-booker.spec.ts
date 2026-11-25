import { expect, test } from "@playwright/test";

const baseURL =
  process.env.BOOKER_API_URL ?? "https://restful-booker.herokuapp.com";
const headers = {
  Accept: "application/json",
  "Content-Type": "application/json",
};

type Booking = {
  firstname: string;
  lastname: string;
  totalprice: number;
  depositpaid: boolean;
  bookingdates: { checkin: string; checkout: string };
  additionalneeds: string;
};

const booking: Booking = {
  firstname: "Playwright",
  lastname: `Run${Date.now()}`,
  totalprice: 150,
  depositpaid: true,
  bookingdates: { checkin: "2027-01-10", checkout: "2027-01-12" },
  additionalneeds: "Breakfast",
};

test.describe("Restful Booker API", () => {
  test("should complete the booking lifecycle", async ({ request }) => {
    const authResponse = await request.post(`${baseURL}/auth`, {
      headers,
      data: {
        username: process.env.BOOKER_USERNAME ?? "admin",
        password: process.env.BOOKER_PASSWORD ?? "password123",
      },
    });
    expect(authResponse.status()).toBe(200);
    const { token } = (await authResponse.json()) as { token: string };
    expect(token).toBeTruthy();
    const authHeaders = { ...headers, Cookie: `token=${token}` };

    const createResponse = await request.post(`${baseURL}/booking`, {
      headers,
      data: booking,
    });
    expect(createResponse.status()).toBe(200);
    const { bookingid } = (await createResponse.json()) as {
      bookingid: number;
    };
    expect(bookingid).toBeGreaterThan(0);

    const getCreated = await request.get(`${baseURL}/booking/${bookingid}`, {
      headers,
    });
    expect(getCreated.status()).toBe(200);
    expect(await getCreated.json()).toMatchObject(booking);

    const updated = { ...booking, firstname: "Updated", totalprice: 225 };
    const updateResponse = await request.put(
      `${baseURL}/booking/${bookingid}`,
      { headers: authHeaders, data: updated },
    );
    expect(updateResponse.status()).toBe(200);
    expect(await updateResponse.json()).toMatchObject(updated);

    const deleteResponse = await request.delete(
      `${baseURL}/booking/${bookingid}`,
      { headers: authHeaders },
    );
    expect([200, 201]).toContain(deleteResponse.status());
    const getDeleted = await request.get(`${baseURL}/booking/${bookingid}`, {
      headers,
    });
    expect(getDeleted.status()).toBe(404);
  });

  test("rejects authentication with an incorrect password", async ({
    request,
  }) => {
    const response = await request.post(`${baseURL}/auth`, {
      headers,
      data: { username: "admin", password: "definitely-wrong" },
    });
    expect(response.status()).toBe(200);
    expect(await response.json()).toMatchObject({ reason: "Bad credentials" });
  });

  test("rejects creating a booking with an invalid payload", async ({
    request,
  }) => {
    const response = await request.post(`${baseURL}/booking`, {
      headers,
      data: { firstname: "Missing required fields" },
    });
    expect([400, 500]).toContain(response.status());
  });

  test("rejects a booking update without an auth token", async ({
    request,
  }) => {
    const createResponse = await request.post(`${baseURL}/booking`, {
      headers,
      data: booking,
    });
    expect(createResponse.status()).toBe(200);
    const { bookingid } = (await createResponse.json()) as {
      bookingid: number;
    };
    const response = await request.put(`${baseURL}/booking/${bookingid}`, {
      headers,
      data: booking,
    });
    expect(response.status()).toBe(403);
    const authResponse = await request.post(`${baseURL}/auth`, {
      headers,
      data: {
        username: process.env.BOOKER_USERNAME ?? "admin",
        password: process.env.BOOKER_PASSWORD ?? "password123",
      },
    });
    expect(authResponse.status()).toBe(200);
    const { token } = (await authResponse.json()) as { token: string };
    const cleanup = await request.delete(`${baseURL}/booking/${bookingid}`, {
      headers: { ...headers, Cookie: `token=${token}` },
    });
    expect([200, 201]).toContain(cleanup.status());
  });
});
