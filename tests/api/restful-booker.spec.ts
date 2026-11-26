import { expect, test, type APIRequestContext } from "@playwright/test";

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

type AuthHeaders = typeof headers & { Cookie: string };
type CreatedBooking = { id: number; authHeaders: AuthHeaders; deleted: boolean };
const createdBookings = new Map<string, CreatedBooking>();

async function authenticate(request: APIRequestContext) {
  const response = await request.post(`${baseURL}/auth`, {
    headers,
    data: {
      username: process.env.BOOKER_USERNAME ?? "admin",
      password: process.env.BOOKER_PASSWORD ?? "password123",
    },
  });
  expect(response.status()).toBe(200);
  const { token } = (await response.json()) as { token: string };
  expect(token).toBeTruthy();
  return { ...headers, Cookie: `token=${token}` };
}

async function registerBooking(
  request: APIRequestContext,
  testId: string,
  authHeaders: CreatedBooking["authHeaders"],
) {
  const response = await request.post(`${baseURL}/booking`, {
    headers,
    data: booking,
  });
  const { bookingid } = (await response.json()) as { bookingid: number };
  if (bookingid > 0) {
    createdBookings.set(testId, { id: bookingid, authHeaders, deleted: false });
  }
  expect(response.status()).toBe(200);
  expect(bookingid).toBeGreaterThan(0);
  return bookingid;
}

test.describe("Restful Booker API", () => {
  test.afterEach(async ({ request }, testInfo) => {
    const created = createdBookings.get(testInfo.testId);
    createdBookings.delete(testInfo.testId);
    if (created && !created.deleted) {
      const response = await request.delete(`${baseURL}/booking/${created.id}`, {
        headers: created.authHeaders,
      });
      expect([200, 201, 404]).toContain(response.status());
    }
  });

  test("should complete the booking lifecycle", async ({ request }, testInfo) => {
    const authHeaders = await authenticate(request);
    const bookingid = await registerBooking(request, testInfo.testId, authHeaders);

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
    createdBookings.get(testInfo.testId)!.deleted = true;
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

  test("rejects a booking update without an auth token", async ({ request }, testInfo) => {
    const authHeaders = await authenticate(request);
    const bookingid = await registerBooking(request, testInfo.testId, authHeaders);
    const response = await request.put(`${baseURL}/booking/${bookingid}`, {
      headers,
      data: booking,
    });
    expect(response.status()).toBe(403);
  });
});
