// Calendar arithmetic for the filter engine. It reads no clock, no Date and no ambient zone or locale:
// every instant and zone comes from the caller (P38).

const DAY = 86400000;
const instantPattern = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?(Z|[+-]\d{2}:\d{2}))?$/;

/** Days since 1970-01-01 in the proleptic Gregorian calendar. `month` is 1-12. */
function daysFromCivil(year, month, day) {
  const y = month <= 2 ? year - 1 : year;
  const era = Math.floor(y / 400);
  const yearOfEra = y - era * 400;
  const dayOfYear = Math.floor((153 * (month + (month > 2 ? -3 : 9)) + 2) / 5) + day - 1;
  return era * 146097 + yearOfEra * 365 + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100) + dayOfYear - 719468;
}

const daysInMonth = (year, month) => daysFromCivil(month === 12 ? year + 1 : year, month === 12 ? 1 : month + 1, 1) - daysFromCivil(year, month, 1);
const timeOfDay = ({ hour, minute, second, ms }) => ((hour * 60 + minute) * 60 + second) * 1000 + ms;

/** Milliseconds since the epoch for an ISO date (midnight UTC) or an ISO instant with offset, else undefined. */
export function parseInstant(value) {
  const match = typeof value === "string" ? instantPattern.exec(value) : null;
  if (!match) return undefined;
  const [year, month, day, hour, minute, second] = [match[1], match[2], match[3], match[4] ?? 0, match[5] ?? 0, match[6] ?? 0].map(Number);
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month) || hour > 23 || minute > 59 || second > 59) return undefined;
  const ms = Number((match[7] ?? "").slice(0, 3).padEnd(3, "0"));
  let offset = 0;
  if (match[8] !== undefined && match[8] !== "Z") {
    const [hours, minutes] = match[8].slice(1).split(":").map(Number);
    if (hours > 23 || minutes > 59) return undefined;
    offset = (match[8][0] === "-" ? -1 : 1) * (hours * 60 + minutes) * 60000;
  }
  return daysFromCivil(year, month, day) * DAY + timeOfDay({ hour, minute, second, ms }) - offset;
}

/** The wall-clock reading of an instant in a named zone. */
function civilIn(instant, timeZone) {
  const parts = {};
  const format = new Intl.DateTimeFormat("en-US", { timeZone, calendar: "gregory", numberingSystem: "latn", hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" });
  for (const { type, value } of format.formatToParts(instant)) parts[type] = Number(value);
  return { year: parts.year, month: parts.month, day: parts.day, hour: parts.hour, minute: parts.minute, second: parts.second, ms: ((instant % 1000) + 1000) % 1000 };
}

function instantOf(wall, timeZone) {
  const offsetAt = (instant) => {
    const civil = civilIn(instant, timeZone);
    return daysFromCivil(civil.year, civil.month, civil.day) * DAY + timeOfDay(civil) - instant;
  };
  const first = wall - offsetAt(wall);
  const second = wall - offsetAt(first);
  // A wall time skipped by a clock change belongs to the moment after the change, as in JavaScript.
  return offsetAt(second) === wall - second ? second : Math.max(first, second);
}

/** Calendar months before `now` in its zone, at midnight or at the same time of day. A day past the month's end overflows forward. */
export function monthsBefore(now, timeZone, months, { midnight }) {
  const civil = civilIn(now, timeZone);
  const index = civil.year * 12 + civil.month - 1 - months;
  const days = daysFromCivil(Math.floor(index / 12), (index % 12) + 1, 1) + civil.day - 1;
  return instantOf(days * DAY + (midnight ? 0 : timeOfDay(civil)), timeZone);
}

export { DAY };
