
export function asyncHandler(fn) {
  return function (req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function makeOrderNumber() {
  const now = new Date();

  const manilaParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const manilaDate = Object.fromEntries(
    manilaParts.map(({ type, value }) => [type, value])
  );

  const date = `${manilaDate.year}${manilaDate.month}${manilaDate.day}`;
  const random = Math.floor(1000 + Math.random() * 9000);

  return `POS-${date}-${random}`;
}

export function roundMoney(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export function getDayRange(dateString) {
  const manilaParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const manilaDate = Object.fromEntries(
    manilaParts.map(({ type, value }) => [type, value])
  );

  const businessDate =
    dateString ||
    `${manilaDate.year}-${manilaDate.month}-${manilaDate.day}`;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(businessDate)) {
    throw new Error("Invalid date. Use YYYY-MM-DD.");
  }

  const calendarDate = new Date(`${businessDate}T00:00:00.000Z`);

  if (
    Number.isNaN(calendarDate.getTime()) ||
    calendarDate.toISOString().slice(0, 10) !== businessDate
  ) {
    throw new Error("Invalid date. Use YYYY-MM-DD.");
  }

  // Philippines business day starts at midnight UTC+8.
  const start = new Date(calendarDate.getTime() - 8 * 60 * 60 * 1000);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);

  return {
    start,
    end,
    date: businessDate,
  };
}