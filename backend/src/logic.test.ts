import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, isEvenDay, isIsoDate, isRoomAvailable, nightsBetween, overlaps, resolveMenuForDate, seatsLeft, todayVN } from "./logic.ts";
import type { RoomBooking, TableBooking, Settings } from "./types.ts";

const rb = (p: Partial<RoomBooking>): RoomBooking => ({
  id: "x", code: "c", roomId: "dong", checkIn: "2027-01-10", checkOut: "2027-01-12", nights: 2,
  guests: 2, name: "A", phone: "1", email: "", note: "", deposit: "", extraFee: 0, extraNote: "", completedAt: "",
  total: 0, status: "pending", createdAt: "", ...p,
});

test("date helpers", () => {
  assert.equal(isIsoDate("2027-02-30"), false);
  assert.equal(isIsoDate("2027-02-28"), true);
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(nightsBetween("2027-01-10", "2027-01-13"), 3);
  assert.equal(todayVN(new Date("2026-12-28T18:00:00Z")), "2026-12-29");
});

test("checkout day does not block next check-in", () => {
  assert.equal(overlaps("2027-01-12", "2027-01-14", "2027-01-10", "2027-01-12"), false);
  assert.equal(overlaps("2027-01-11", "2027-01-14", "2027-01-10", "2027-01-12"), true);
});

test("room availability ignores cancelled bookings and other rooms", () => {
  const db = { roomBookings: [rb({}), rb({ id: "y", roomId: "tay", status: "cancelled" })] };
  assert.equal(isRoomAvailable(db, "dong", "2027-01-11", "2027-01-13"), false);
  assert.equal(isRoomAvailable(db, "dong", "2027-01-12", "2027-01-13"), true);
  assert.equal(isRoomAvailable(db, "tay", "2027-01-10", "2027-01-12"), true);
  assert.equal(isRoomAvailable(db, "dong", "2027-01-11", "2027-01-13", "x"), true);
});

test("seats left per slot", () => {
  const tb = (guests: number, status: TableBooking["status"] = "confirmed"): TableBooking => ({
    id: "t", code: "c", date: "2027-01-10", time: "18:00", guests, name: "", phone: "", note: "", deposit: "",
    extraFee: 0, extraNote: "", completedAt: "", menuTitle: "", pricePerGuest: 0, total: 0, status, createdAt: "",
  });
  const db = { settings: { seatsPerSlot: 10 } as Settings, tableBookings: [tb(4), tb(3, "cancelled"), tb(2, "pending")] };
  assert.equal(seatsLeft(db, "2027-01-10", "18:00"), 4);
  assert.equal(seatsLeft(db, "2027-01-10", "11:00"), 10);
});

test("odd day uses Set 1, even day uses Set 2, override wins", () => {
  const db = {
    setMenus: {
      odd: { title: "Set menu 1", price: 250000, description: "", image: "" },
      even: { title: "Set menu 2", price: 280000, description: "", image: "" },
    },
    menus: [{ date: "2026-12-30", title: "Tiệc cuối năm", price: 350000, description: "", image: "" }],
  };
  assert.equal(isEvenDay("2026-12-28"), true);
  assert.equal(isEvenDay("2026-12-29"), false);
  assert.equal(resolveMenuForDate(db, "2026-12-29").title, "Set menu 1");
  assert.equal(resolveMenuForDate(db, "2026-12-28").title, "Set menu 2");
  assert.equal(resolveMenuForDate(db, "2026-12-30").title, "Tiệc cuối năm");
});
