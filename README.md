# The Pearls demo hotel

The Pearls is a Next.js app for a demo hotel that uses a European Digital
Identity (EUDI) wallet in both directions. The guest registers by sharing
their person identification data (PID), the hotel issues the booking into the
wallet, and reception checks that booking at arrival. The app uses the
`the-pearls` tenant of EUDIPLO. To learn more about EUDIPLO, see
[open-elements.com/eudiplo](https://open-elements.com/eudiplo).

The intro page links to the demo overview and to Demo Government, where you
get a test PID.

Live: https://pearls.eudi.solutions (EUDIPLO backend: https://service.eudi.solutions)

![The Pearls intro page, with a Step inside button and the test PID to use: a guest aged 16 or over to pass, under 16 to fail.](docs/images/intro.png)

> **Note:** The Pearls isn't a real hotel. It takes no real bookings or
payments.

## Before you begin

To run the app, you need the following:

- Node.js 20.9 or later.
- The client secret of the `the-pearls-app` client in EUDIPLO.
- An EUDI wallet app on your phone, such as Paradym.
- A test PID from Demo Government in that wallet.

## Run the app locally

1.  Copy the example environment file:

    ```bash
    cp .env.example .env.local
    ```

1.  In `.env.local`, set `EUDIPLO_CLIENT_SECRET` to your client secret.

1.  Install the dependencies:

    ```bash
    npm install
    ```

1.  Start the development server:

    ```bash
    npm run dev
    ```

1.  In your browser, open `http://localhost:3002`.

## Configure the app

The app reads the following environment variables when it handles a request,
not when it builds. You can run `npm run build` without setting them.

| Variable | Required | Description |
|---|---|---|
| `EUDIPLO_URL` | Yes | The base URL of EUDIPLO, without a trailing slash. |
| `EUDIPLO_CLIENT_ID` | Yes | The ID of the app client. The client needs the `presentation:request` and `issuance:offer` scopes. |
| `EUDIPLO_CLIENT_SECRET` | Yes | The secret of the app client. |
| `GUEST_PRESENTATION_ID` | No | The presentation for the guest registration. The default is `guest-pid`. |
| `BOOKING_PRESENTATION_ID` | No | The presentation for the check-in at reception. The default is `booking-check`. |
| `BOOKING_CREDENTIAL_ID` | No | The credential configuration to issue for a booking. The default is `booking`. |
| `APP_URL` | No | The public URL of the app. If it starts with `https://`, the cookies are secure. |
| `HOTEL_TIMEZONE` | No | The time zone for arrival, departure, and today. The default is `Europe/Rome`. |
| `DEMO_HUB_URL` | No | The URL of the **Back to overview** link on the intro page. |
| `DEMO_GOV_URL` | No | The URL of the Demo Government link on the intro page. |

## Book a stay and check in

1.  Open `http://localhost:3002` and click **Step inside**.
1.  Choose the arrival date, the departure date, and the number of guests, and
    then click a room. Every choice leads to a booking: arrival is today or
    within a year, a stay is 1 to 30 nights, and every room takes up to 4
    guests. Values outside these limits are moved into them.
1.  Scan the QR code with your wallet app, and then share the requested data:
    name, date of birth, nationality, and address.
1.  Check the details on the page, and then click **Confirm booking**.
1.  Scan the second QR code, and then accept the booking credential in your
    wallet.
1.  Open `http://localhost:3002/reception`, scan the QR code, and then present
    the booking credential.

After you share your PID, the registration page looks like this:

![The registration page with the details of Erika Mustermann, each marked as verified, next to a summary of the stay in the Riva Junior Suite.](docs/images/registration.png)

When the booking is valid, reception shows the room and the stay:

![The reception page with Welcome, Erika, the room Riva Junior Suite 320, a stay of 7 to 9 December, and 2 adults.](docs/images/reception.png)

> **Caution:** Don't open, preview, or fetch an offer URI yourself. The first
request consumes the offer, and the wallet can't use it after that.

## How the booking works

The app uses EUDIPLO three times:

1.  **Registration (`/book`):** the server starts the `guest-pid`
    presentation. When the wallet completes it, the server checks that the
    guest is 16 or older on the day of arrival and saves the details to the
    booking.
1.  **Booking credential (`/booking`):** the server creates a single-use offer
    for the `booking` credential with the pre-authorized code flow. The offer
    expires after 10 minutes. The credential contains `booking_id`, `hotel`,
    `given_name`, `family_name`, `room_type`, `stay`, `check_in`, `check_out`,
    and `guests`. The names are written as in `Erika Mustermann`, not in
    capitals as in the PID, and `stay` is the stay ready to read, such as
    `Fri 14 – Mon 17 May 2027`.
1.  **Check-in (`/reception`):** the server starts the `booking-check`
    presentation, which accepts only bookings that The Pearls signed. The
    server then checks that the dates match its own record of the booking.
    Reception checks a booking in on any day, so a booking for later dates
    can be tried right away.

The browser polls the server every 2 seconds until EUDIPLO reports a result.
The total price of a stay includes a city tax of €3.50 per guest and night.

The client secret and the EUDIPLO session IDs never reach the browser. Only
`lib/eudiplo.ts` uses the secret, and that module is marked `server-only`.

> **Note:** The app keeps bookings in memory. It loses them when it restarts,
so run only one instance.

## How wallets show the booking

A wallet that supports SD-JWT VC SVG templates, such as Paradym, draws the
booking card itself, with the guest's name, the room, the stay, and the
booking number on it. The app serves what the wallet needs:

| Route | Content |
|---|---|
| `/vct/booking` | The type metadata: the card name, the claim labels in English and German, and the SVG template with the claim that fills each placeholder. |
| `/vct/booking/card.svg` | The SVG template, `wallet/card-template.svg`. |

A wallet fetches the type metadata only when the credential type, `vct`, is
an `https` URL, so the `vct` of the booking is
`https://pearls.eudi.solutions/vct/booking`. The app builds the `vct` in the
metadata from the host that the wallet requested, so the two values match.
Behind a proxy, the proxy must pass the `X-Forwarded-Host` and
`X-Forwarded-Proto` headers.

> **Caution:** EUDIPLO verifiers compare `vct_values` exactly. The
`booking-check` presentation must list both
`https://pearls.eudi.solutions/vct/booking` and
`urn:demo:the-pearls:booking:1`, the type of the bookings that were issued
before.

When you edit the template, keep the following in mind:

- Each placeholder, such as `{{family_name}}`, must name an `svg_id` in
  `lib/booking-type.ts`. This also applies to placeholders in comments.
  Otherwise, the wallet doesn't draw the card.
- The wallet inserts claim values as they are. It can't change their case or
  format, which is why the credential has the `stay` claim.
- Fixed text is converted to outlines, so the card looks the same without the
  design fonts. The guest's data is text in Baskerville and Avenir Next, which
  iPhones have. The wallet's renderer uses only the first font in
  `font-family`; Android shows its own serif and sans-serif fonts instead.
- Keep the template self-contained, without scripts, external fonts, or
  external images, at 856 × 540, the size of an ID card.
- Restart the app after an edit. The app reads the template once and computes
  its integrity hash from it.

## Project structure

The following table describes the main files:

| File | Description |
|---|---|
| `app/page.tsx` | The intro page, served at `/`. |
| `app/hotel/page.tsx` | The hotel page with the rooms, served at `/hotel`. |
| `app/book/page.tsx` | The registration page, served at `/book`. |
| `app/booking/page.tsx` | The confirmation page with the booking credential offer, served at `/booking`. |
| `app/reception/page.tsx` | The reception page for a lobby tablet, served at `/reception`. |
| `app/api/guest-check/route.ts` | Starts the `guest-pid` presentation and applies the age rule. |
| `app/api/booking-credential/route.ts` | Creates the booking credential offer and returns its status. |
| `app/api/reception/route.ts` | Starts the `booking-check` presentation and checks the dates. |
| `app/vct/booking/route.ts` | The type metadata of the booking credential, served at `/vct/booking`. |
| `app/vct/booking/card.svg/route.ts` | The card template, served at `/vct/booking/card.svg`. |
| `lib/booking-type.ts` | Builds the type metadata: labels, the template, and its integrity hash. |
| `wallet/card-template.svg` | The SVG template that wallets draw the booking card with. |
| `lib/hotel.ts` | The rooms, prices, dates, and the minimum guest age. |
| `lib/store.ts` | The in-memory store for bookings and reception checks. |
| `lib/eudiplo.ts` | The EUDIPLO API client. Runs only on the server. |
