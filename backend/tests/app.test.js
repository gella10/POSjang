import test from "node:test";
import assert from "node:assert/strict";
import app from "../src/app.js";
import {
  makeOrderNumber,
  roundMoney,
  getDayRange
} from "../src/utils/helpers.js";

async function withServer(callback) {
  const server = app.listen(0);

  try {
    const address = server.address();
    const baseUrl = `http://127.0.0.1:${address.port}`;
    await callback(baseUrl);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => {
        if (error) reject(error);
        else resolve();
      });
    });
  }
}

// B-T1: Health endpoint
test("B-T1: GET /api/health returns API status", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/health`);

    assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), {
        status: "ok",
        service: "pojangmacha-api-BROKEN"
      });
  });
});

// B-T2: Unknown routes
test("B-T2: Unknown route returns 404 JSON", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/not-a-route`);

    assert.equal(response.status, 404);

    const body = await response.json();
    assert.match(body.message, /Route not found/i);
  });
});

// B-T3: Money rounding
test("B-T3: roundMoney rounds values to two decimal places", () => {
  assert.equal(roundMoney(85.456), 85.46);
  assert.equal(roundMoney(85.454), 85.45);
  assert.equal(roundMoney(100), 100);
});

// B-T4: Order number format
test("B-T4: makeOrderNumber generates a valid POS order number", () => {
  const orderNumber = makeOrderNumber();

  assert.match(orderNumber, /^POS-\d{8}-\d{4}$/);
});

// B-T5: Manila business date range
test("B-T5: getDayRange returns the correct Manila business-day range", () => {
  const result = getDayRange("2026-12-01");

  assert.equal(result.date, "2026-12-01");
  assert.equal(result.start.toISOString(), "2026-11-30T16:00:00.000Z");
  assert.equal(result.end.toISOString(), "2026-12-01T16:00:00.000Z");
});

// Additional validation test
test("Additional: getDayRange rejects an invalid calendar date", () => {
  assert.throws(
    () => getDayRange("2026-02-30"),
    /Invalid date/
  );
});
