import { test } from "node:test";
import assert from "node:assert/strict";
import { bookingSchema, contactSchema, generateReference, nightsBetween, todayInAlgeria, toFieldErrors } from "../../src/lib/validation.ts";

const limits = { maxGuests: 10, maxRooms: 5, maxNights: 30 };
const base = { checkIn: "2027-01-10", checkOut: "2027-01-12", roomId: "r1", guests: "2", roomsCount: "1", fullName: "Amina B.", phone: "+213 555 12 34 56", email: "a@b.dz", special: "" };
const errs = (v: object, today = "2027-01-01") => {
  const r = bookingSchema(limits, today).safeParse(v);
  return r.success ? {} : toFieldErrors(r.error);
};

test("valid booking passes", () => assert.deepEqual(errs(base), {}));
test("check-out must follow check-in", () => assert.equal(errs({ ...base, checkOut: "2027-01-10" }).checkOut, "checkoutAfter"));
test("past check-in rejected", () => assert.equal(errs(base, "2027-01-11").checkIn, "datePast"));
test("impossible date rejected", () => assert.equal(errs({ ...base, checkIn: "2027-02-30" }).checkIn, "date"));
test("stay length limit", () => assert.equal(errs({ ...base, checkOut: "2027-03-01" }).checkOut, "maxNights"));
test("guest and room limits", () => {
  assert.equal(errs({ ...base, guests: "0" }).guests, "guests");
  assert.equal(errs({ ...base, guests: "11" }).guests, "guests");
  assert.equal(errs({ ...base, roomsCount: "6" }).roomsCount, "rooms");
});
test("contact fields", () => {
  assert.equal(errs({ ...base, email: "x@y" }).email, "email");
  assert.equal(errs({ ...base, phone: "abc" }).phone, "phone");
  assert.equal(errs({ ...base, fullName: "" }).fullName, "required");
});
test("nights", () => assert.equal(nightsBetween("2027-03-28", "2027-04-02"), 5));
test("Algeria date format", () => assert.match(todayInAlgeria(), /^\d{4}-\d{2}-\d{2}$/));
test("reference format matches the database constraint", () => {
  const seen = new Set<string>();
  for (let i = 0; i < 2000; i++) {
    const r = generateReference(new Date("2026-12-08T10:00:00Z"));
    assert.match(r, /^ES-261208-[A-Z0-9]{5}$/);
    assert.doesNotMatch(r.slice(10), /[01IO]/); // no ambiguous characters
    seen.add(r);
  }
  assert.ok(seen.size > 1990);
});
test("contact schema", () => {
  assert.equal(contactSchema.safeParse({ fullName: "Ali K", email: "a@b.dz", message: "Bonjour, une question." }).success, true);
  assert.equal(contactSchema.safeParse({ fullName: "Ali K", email: "a@b.dz", message: "court" }).success, false);
});
