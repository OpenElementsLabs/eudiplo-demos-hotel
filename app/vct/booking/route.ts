import { bookingTypeMetadata, publicOrigin } from "@/lib/booking-type";

/** The type metadata of the booking credential, at the URL that is its `vct`. */
export function GET(request: Request) {
  return Response.json(bookingTypeMetadata(publicOrigin(request)), {
    headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-cache" },
  });
}
