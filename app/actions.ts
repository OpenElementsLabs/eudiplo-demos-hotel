"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { addDays, hotelToday, isRoomId, MAX_DAYS_AHEAD, MAX_GUESTS, MAX_NIGHTS, nights, price } from "@/lib/hotel";
import { BOOKING_COOKIE, bookings, newBookingId } from "@/lib/store";

const secure = (process.env.APP_URL ?? "").startsWith("https://");
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Step 1: the guest picks room and dates. Creates a draft booking.
 *
 * This is a demo: every choice in the stay bar leads to a booking. Dates and
 * guests outside the range are moved into it instead of being refused.
 */
export async function startBooking(formData: FormData) {
  const roomType = formData.get("roomType");
  if (!isRoomId(roomType)) redirect("/hotel?error=room");

  const today = hotelToday();
  const lastArrival = addDays(today, MAX_DAYS_AHEAD);
  const arrival = String(formData.get("checkIn") ?? "");
  const checkIn = !DATE.test(arrival) || arrival < today ? today : arrival > lastArrival ? lastArrival : arrival;
  const departure = String(formData.get("checkOut") ?? "");
  const stay = DATE.test(departure) ? nights(checkIn, departure) : 0;
  const checkOut = addDays(checkIn, Math.min(Math.max(stay, 1), MAX_NIGHTS));
  const guests = Math.min(Math.max(Math.trunc(Number(formData.get("guests"))) || 1, 1), MAX_GUESTS);

  const id = newBookingId();
  bookings.save({
    id,
    status: "draft",
    roomType,
    checkIn,
    checkOut,
    guests,
    total: price(roomType, checkIn, checkOut, guests).total,
  });
  (await cookies()).set(BOOKING_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: 7 * 24 * 3600,
  });
  redirect("/book");
}

async function currentDraft() {
  const booking = bookings.get((await cookies()).get(BOOKING_COOKIE)?.value);
  return booking?.status === "draft" ? booking : undefined;
}

/** Step 2b: the guest has checked the details from their wallet and confirms. */
export async function confirmBooking() {
  const booking = await currentDraft();
  if (!booking) redirect("/hotel");
  if (!booking.guest) redirect("/book");
  booking.status = "confirmed";
  bookings.save(booking);
  redirect("/booking");
}

/** Drops the details from the wallet, so the guest can scan again. */
export async function scanAgain() {
  const booking = await currentDraft();
  if (!booking) redirect("/hotel");
  booking.guest = undefined;
  booking.registeredAt = undefined;
  bookings.save(booking);
  redirect("/book");
}

/** Forgets this browser's booking and starts over. */
export async function startOver() {
  (await cookies()).delete(BOOKING_COOKIE);
  redirect("/hotel");
}
