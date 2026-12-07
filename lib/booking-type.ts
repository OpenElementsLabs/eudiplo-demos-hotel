import "server-only";

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";

/**
 * SD-JWT VC type metadata of the booking credential. The credential's `vct`
 * is the URL of this metadata, so a wallet can fetch it and draw the card
 * from the guest's own booking with the SVG template.
 */

export const TYPE_PATH = "/vct/booking";
export const TEMPLATE_PATH = `${TYPE_PATH}/card.svg`;

let template: Buffer | undefined;

/** The card template: wallets fill each `{{svg_id}}` with a claim value. */
export function cardTemplate(): Buffer {
  template ??= readFileSync(path.join(process.cwd(), "wallet", "card-template.svg"));
  return template;
}

/**
 * The scheme and host the wallet used to reach this app. The `vct` of the
 * metadata must match the credential's `vct` exactly, so it is built from
 * what the wallet asked for, not from the app's own address.
 */
export function publicOrigin(request: Request): string {
  const url = new URL(request.url);
  const first = (value: string | null) => value?.split(",")[0].trim() || undefined;
  const host = first(request.headers.get("x-forwarded-host")) ?? first(request.headers.get("host")) ?? url.host;
  const proto = first(request.headers.get("x-forwarded-proto")) ?? url.protocol.slice(0, -1);
  return `${proto}://${host}`;
}

type Label = { en: string; de: string };

const label = ({ en, de }: Label) => [
  { locale: "en-US", label: en },
  { locale: "de-DE", label: de },
];

/** Claims with labels, and the `svg_id` of each one the card shows. */
const claims: { path: string[]; label: Label; svgId?: string }[] = [
  { path: ["booking_id"], label: { en: "Booking number", de: "Buchungsnummer" }, svgId: "booking_id" },
  { path: ["hotel"], label: { en: "Hotel", de: "Hotel" } },
  { path: ["given_name"], label: { en: "Given name", de: "Vorname" }, svgId: "given_name" },
  { path: ["family_name"], label: { en: "Family name", de: "Nachname" }, svgId: "family_name" },
  { path: ["room_type"], label: { en: "Room type", de: "Zimmertyp" }, svgId: "room_type" },
  // The card can't format dates, so the stay comes ready to read.
  { path: ["stay"], label: { en: "Stay", de: "Aufenthalt" }, svgId: "stay" },
  { path: ["check_in"], label: { en: "Check-in", de: "Anreise" } },
  { path: ["check_out"], label: { en: "Check-out", de: "Abreise" } },
  { path: ["guests"], label: { en: "Guests", de: "Gäste" }, svgId: "guests" },
];

export function bookingTypeMetadata(origin: string) {
  const integrity = `sha256-${createHash("sha256").update(cardTemplate()).digest("base64")}`;
  const rendering = {
    // For wallets that can't draw the template.
    simple: { background_color: "#1f3b2f", text_color: "#f6f1e8" },
    svg_templates: [
      {
        uri: `${origin}${TEMPLATE_PATH}`,
        "uri#integrity": integrity,
        properties: { orientation: "landscape", contrast: "normal" },
      },
    ],
  };

  return {
    vct: `${origin}${TYPE_PATH}`,
    name: "The Pearls booking",
    description: "A hotel booking at The Pearls, a demo hotel. Not a real booking.",
    display: [
      { locale: "en-US", name: "The Pearls · Booking", description: "Your stay at The Pearls", rendering },
      { locale: "de-DE", name: "The Pearls · Buchung", description: "Ihr Aufenthalt im The Pearls", rendering },
    ],
    claims: claims.map((claim) => ({
      path: claim.path,
      display: label(claim.label),
      ...(claim.svgId && { svg_id: claim.svgId }),
    })),
  };
}
