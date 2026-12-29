# Trip content and source workflow

## Folder ownership

Keep each trip's authored material together under `itineraries/<slug>/`.
The folder name and the trip's `slug` must match. Keep the slug stable when
dates change, a placeholder becomes an itinerary, or a trip is completed.

```text
itineraries/
  japan-2026/
    trip.ts
    history.md
    inputs/
      2026-10-14-01-itinerary.md
public/images/
  trips/<slug>/
    cover.svg or cover.webp
    credits.json
  shared/
    atlas-world.svg
    credits.json
  brands/
    official-logo.svg
    README.md
templates/trip/
  trip.ts.example
  history.md
  inputs/
src/data/
  types.ts
  trips.ts
```

- `trip.ts` is the current structured plan used to build the trip page,
  homepage previews, and visited atlas. Export its object as the default and
  check it with `satisfies Trip` or `satisfies TripPlaceholder` from
  `../../src/data/types`. Keep public trip content in its chosen language.
  Optional `coverIntroduction` holds user-requested cover wording and
  language-tagged `translations`. It is displayed above the trip details;
  `summary` remains the factual overview used for page metadata. Preserve
  the user's primary wording and keep translations together with it.
  Optional `days[].poem` keeps each requested daily epigraph with its exact
  `text` and `language`, an optional language-tagged `translation`, `author`,
  primary `work`, and `excerpt` flag. Secondary `attributionNote`, original
  location or matching `context`, and local literary `sources` remain with
  the poem, outside the official-source catalog. Preserve submitted spelling,
  punctuation, spaces and line breaks, and identify borrowed imagery honestly.
  Show the poem immediately after the daily map or guide, before the description,
  accommodation and daily reminders. Keep its interpretation and credit visible.
  Detailed references start collapsed and open for printing with their previous
  states restored.
  Epigraph styling may use warm paper tones and a quiet local illustration
  suited to the trip; Japan currently uses sakura. Preserve reading width and contrast, keep decoration
  noninteractive, and remove decorative backgrounds for print and forced colors.
  A missing poem renders nothing; no epigraph changes the accepted schedule.
  Optional flights, ticket options, booking windows, and separate day
  alternatives keep detailed logistics in that same plan. Flight endpoints
  use airport-local dates and times; booking openings use explicit offsets
  and seller timezones. Ticket prices and estimates are per person, with an
  ISO currency and any conditions stated in their notes.
  Optional `brandId` points to the shared airline or property identity.
  For codeshares, the actual `operatedByBrandId` and operating flight number
  remain distinct from the marketing carrier and flight number.
  Ticket strategies are mutually exclusive alternatives. `addOnTickets`
  itemizes extra tickets already counted in `estimatedTotal`; `estimateNote`
  provides a concise condition in the comparison. Only an explicit choice
  records `selectedTicketOptionId`, which does not establish purchase.
  Compare multiple current strategies; a sole selected strategy shows its
  per-person and traveler prices without superseded comparisons.
  An explicit `purchaseStatus: "purchased"` and independent `paymentStatus`
  may record later evidence; selection never supplies these automatically.
  Optional `transport` keeps dated coverage, additional fares, payment notes
  and a referenced budget in the same trip. Follow the
  [transport data contract](#transport-fares-and-budgets) to derive totals
  without duplicating pass prices or fare amounts. Preparations displays its
  journey/payment list; Costs displays transport separately from lodging.
  Pending checklist items follow Daily itinerary on trip pages. Use `kind: "todo"`
  for choosing, booking, buying, or preparing, and `kind: "check"` for
  missing details and confirmations. An omitted kind defaults to `todo`.
  Keep general guidance in practical notes and remove resolved checklist
  items when a new submission explicitly confirms their completion.
  Optional `timing` is `asap`, `reservation-opens` with `bookingWindowIds`,
  or `deadline` / `trip-date` with a calendar `date`. Each checklist group
  sorts immediate actions first, then opening timestamps or calendar dates,
  and undated items last, preserving source order for ties. Opening records
  remain the single source of timestamps. Label relevant trip dates clearly
  and arrange reservations beforehand; do not invent hard deadlines.
  `priority: "high"` and a concise `priorityReason` identify important
  dependencies without moving them out of chronological order.
  Optional `stays[].checkIns[].cost` records the total for that booking
  segment, its ISO currency, included fees, and estimated additional charges.
  The accommodation cards and Costs section use the same record.
  Missing prices remain absent and are excluded from partial totals. Sum
  currencies separately and never infer payment from a confirmed booking.
  Optional `paymentStatus` records `paid`, `pay-on-arrival` or `unknown`.
  Omission remains unknown; it does not establish an unpaid amount.
  Estimated extras can use `kind: "accommodation-tax"` and a supplied
  `quantity` with `perPersonPerNight`, `people`, and `nights`. Preserve the
  submitted rate and calculation; keep already included fees out of extras.
  Booking progress derives from recorded flight statuses and stay nights.
  A main schedule row can record `activityBooking` for an explicitly confirmed
  activity. Record payment status independently and put any whole-party price
  on that row. Mark a provisional price with `estimated: true` when the receipt
  is missing. It contributes to estimated expenses in Costs. Known-price activity
  orders contribute to the booked subtotal, and only explicitly paid, known
  amounts count toward known payments. Do not repeat these amounts in allowances
  or on alternative schedules.
  Optional `diningOptions` records trip-owned restaurants or meal alternatives,
  reservation policies, public booking contacts and sources. Daily `dining`
  groups reference their IDs by meal; a notes-only group can include public
  `sourceIds` for food preparation or opening-day constraints. Suggestions stay outside
  the existing timetable; recommendations do not imply selection or booking.
  The day footer and separate chronological dining-reservation section share
  these records. Keep a route-dependent alternative visible with
  `requiresItineraryChange`, but exclude it from current-route reservation
  reminders. Record dining confirmation only for the explicit date and meal.
  A confirmed choice may have `cost` with an ISO currency, whole-party order
  `amount`, independent `paymentStatus` and public `notes`. Daily dining and
  Costs reuse this record; keep unbooked menu estimates in budget allowances.
  Optional daily `stamps` holds ordered collection stops, official numbers,
  and any route conditions. `stampGuide` holds shared collection and
  eligibility instructions. Planned stamps do not establish collection or
  qualification; preserve uncertainty about each traveler's eligibility.
  Research references use disclosures that start closed throughout trip
  pages. They open for printing and restore afterward; map and image
  attribution remains visible beside its content.
  Daily navigation focuses one day at a time while preserving a full-trip
  view and native disclosures. In one-day view, an intentional left swipe on
  the selected day's content opens the next date; a right swipe opens the
  previous date. Stop at the first and last dates without wrapping. Preserve
  native vertical scrolling, scrolling in the date strip and other horizontally
  scrollable widgets, and link/control activation. Full-trip view uses normal
  scrolling; date links, arrows and keyboard controls remain available.
  Its sticky date bar is flush with the viewport top at all screen widths.
  Navigation and page content share this order:
  Route, Daily itinerary, To do and confirmations, Dining reservations,
  Preparations, Accommodation, Flights, Costs, Official sources. Omit absent
  sections. Accommodation, Costs and Official sources start collapsed;
  Flights starts expanded. Shared `TripSection.astro` keeps the accommodation
  date range and night count, or scoped cost totals, visible in its summary.
  Section and detail fragment links reveal their containing disclosures.
  Printing includes every day, alternatives, section details, ticket details,
  and references, then restores the previous screen state.
  Optional `gallery` stores the trip's top photo sequence and related day or
  alternative links. `sights` stores concise factual introductions, source
  references, and photo IDs. Each day's or alternative's `sightIds` selects
  its introduction cards. A photo does not establish a planned or completed
  visit; preserve optional-route labels and existing schedules.
  Optional `localName: { text, language }` on destinations, daily-map places,
  sights, and gallery photos records an accurate name in its local script with
  a BCP 47 language tag. For a photo, name the depicted place. Keep the
  trip-language label primary, show the local name quietly beside it, and suppress identical
  repeated text. Native labels also appear in map details. Destination labels
  propagate to the visited atlas only when a trip is explicitly completed. Reuse
  `LocalPlaceName.astro` and native font fallbacks; do not concatenate
  translations into names or rewrite the agreed timetable for this styling.
- `inputs/` contains the publishable source submissions. Store each separately
  as `YYYY-MM-DD-NN-topic.md` or `.txt`; use the archive date and a two-digit
  sequence within that day. Preserve original wording, links, formatting,
  language, and typos. Do not rewrite an old submission to match a new plan.
- `history.md` is an English source index and decision record. Record each
  input's origin, archive date, scope, applied changes, unresolved questions,
  and any explicit superseding decision. The history is not a second editable
  copy of the full itinerary.
- `public/images/trips/<slug>/` contains that trip's published images and
  attribution metadata. Keep unused retained images in its `archive/` folder.
  Metadata filenames are relative to their own `credits.json`; the shared
  resolver converts them to full public paths to avoid filename collisions.
  Use real photos of the named sights, record author, source, license,
  dimensions and any changes, and keep required credit links visible in the
  gallery. Optimize local images rather than introducing paid image APIs.
- Shared illustrations and font attribution belong in
  `public/images/shared/credits.json`. Font files remain in `public/fonts/`.
- Reusable official brand assets belong in `public/images/brands/`, with
  English records of their official source, changes, and trademark/copyright
  status. `src/lib/brands.ts` and `BrandMark.astro` provide identity and
  rendering across trips. Brand records remain separate from photo licenses;
  use a full name or initials when an official mark is unavailable.
- `src/data/types.ts` defines shared content types. `src/data/trips.ts` is a
  small registry that discovers `itineraries/*/trip.ts` automatically. Pages
  and helpers import the registry or its re-exported types; trip modules must
  import types directly from `types.ts` to avoid registry cycles.

The archived text and history are not emitted as website pages. They remain
publicly readable in the GitHub repository.

## Transport fares and budgets

Optional `Trip.transport` records one ISO `currency`, dated `legs`,
`budgetItems`, `budgetNotes`, optional `paymentNotes` and `sourceIds`.
Each leg has a stable `id`, trip `date`, `route`, `service` and `coverage`
of `pass`, `additional` or `mixed`. Optional `time` and
`reservationRequired: true` describe the supplied plan; they do not confirm
a reservation. A leg's `sourceIds` references the trip's official-source catalog.
Only explicit reservation confirmation records `reservationStatus: "booked"`
and a public `reservationNote`. Optional `reservationKind` uses `seat` by default or
`time-slot` for a reserved boarding window, with distinct confirmation labels.
Coverage and reservation confirmation do not establish fare purchase or payment.
Pass purchase does not supply reservation status.
Temporary reservation receipts remain unresolved until completion is established;
confirm the existing attempt before prompting another booking.

`fare` is a known additional amount per adult in the plan's currency. Omit
unknown fares. A mixed leg's `fareNote` explains which part is covered and
which is extra, or which service choice has the stated fare. A supplied
alternative price belongs in `regularFare`, with payment or purchase-date
conditions in `fareNote`. A discount remains conditional until the traveler
meets its terms; a supplied lower-price cutoff is not a seat-sale deadline.
Keep operational guidance and source references in `paymentNotes` records
with `title`, `detail` and optional `sourceIds`.

Each budget item has `id` and `label`, plus either `ticketOptionId` or `legIds`.
Use the pass's per-person price or sum the referenced additional fares; do not
store copied numeric amounts or grand totals on budget rows. Calculate traveler
totals from `travelers`. Validate every reference, the matching currency,
known referenced fares and overlap between entries. A covered journey has no
additional fare to count, and an extra included in another record must not
appear twice. When the referenced pass has an older comparison estimate,
do not add that estimate or its already included extras to the new budget.

`budgetNotes` states the calculation's assumptions and excluded or unknown
expenses. Keep the transport estimate distinct from accommodation booking
amounts and estimated taxes, including the collapsed Costs summary. Neither
selection nor a calculated budget records purchase, payment or a complete trip
cost. Preserve each fare's supplied provenance; the presence of an official link
does not claim independent page-body verification.

## Payment and spending budgets

Booking, purchase and payment are separate facts. Optional `paymentStatus` on
stay costs, ticket options and dated dining costs uses `paid`, `pay-on-arrival`
or `unknown`. Set it only from explicit evidence. Ticket `purchaseStatus` and
meal/transport `reservationStatus` do not imply payment. Keep private receipts,
exact seat records and private management links in ignored storage.

Optional `Trip.budget` has an ISO `currency`, party-total `allowances`, optional
`suggestedReserve` and `notes` defining its scope. Each allowance has `id`,
`label`, `minimum`, optional `maximum` and `note`. A missing maximum means a
fixed estimate. Optional `date` and `optionId` associate an allowance with an
unbooked daily meal choice; they do not confirm a booking. Check these references
and ensure ranges are ordered and amounts are not included elsewhere.

Calculate the scoped spending range from existing accommodation costs and extras,
the referenced transport budget, dated booked-meal order amounts and allowances.
Do not store copied subtotals or grand totals. Pass prices are per person; meal
order amounts and allowances already cover the traveling party. Keep alternative
airport tickets, included hotel meals, booked meals and other overlapping
expenses out of duplicate totals. State omitted flights, shopping or other
categories when the supplied estimate excludes them.

`suggestedReserve: { minimum, maximum }` is a supplied preparation range,
separate from calculated spending. Known paid amounts sum only records explicitly
marked paid and must show that limited scope. Unknown payment neither equals
zero nor proves an order remains unpaid; subtracting an incomplete known-paid
sum from a budget must not be presented as a remaining unpaid balance.

## Daily route comparisons

Optional `TripDay.routeOptions` compares existing schedules:

- `title` and `mainLabel` name the comparison and accepted main plan.
- `alternativeIds` lists existing alternatives in the comparison order.
  IDs must be valid and unique; the comparison creates no extra schedule
  or selected-route state.
- Optional `notes` states shared distance scope, decision conditions,
  connection assumptions or other supplied limits.
  Its first entry remains visible as short guidance; remaining entries use
  an initially closed native "Scope and travel notes" disclosure with a
  count, manual toggle and preserved print state.

`TripDay.busCount` and `TripDayAlternative.busCount` are nonnegative integer
counts of planned bus rides across the whole day, including travel to a trailhead.
They are neither stop counts nor counts only after walking begins.
An omitted count is unknown, not zero.

The main walking distance comes from the existing `TripDay.hike`.
An alternative's optional `walking` has `distanceKm`, an optional additional
`optionalDistanceKm` and optional `note`. Calculate the displayed upper
distance by adding the extension to the base; never store the full extended
distance in `optionalDistanceKm`. Keep approximate source estimates and
excluded access walks clear in the note. Use optional `walkingNote` for a
qualitative walking scope without inventing a numerical distance.

An alternative can own `stamps: TripStampCollection` just like the main day.
Its stops can have `optional: true` for a conditional extra stamp point.
Derive the comparison's minimum from required stops and its maximum from all
stops; do not store copied stamp counts. These are planned stops, not evidence
of collection or pilgrimage completion. Keep qualification conditions explicit.

Each variant retains its own complete labeled schedule. Its map uses
`scope: "alternative"` and references that existing `alternativeId`.
Optional detours remain labeled and separate from core travel-order connections;
an optional landmark can use `connect: false` without establishing a precise
trail. Unknown coordinates remain unmapped. Fragment links, comparison controls
and forecasts do not change the accepted itinerary or establish reservations,
purchases or payment. Keep alternative-only fares outside main transport budget
rows until an explicit route decision replaces the accepted journey.

### Linked alternatives across dates

Optional `Trip.linkedPlans` is an array of `TripLinkedPlan` records:

- `id`, `title` and `description` identify the shared alternative.
- `days: [{ date, alternativeId }]` references complete existing alternatives
  on at least two distinct trip dates, in ascending order. Each date must be
  an existing day in the dated trip, and its alternative must exist on that
  same day. Validate unique linked-plan IDs and reference integrity.
- `notes` states the cross-date dependencies, completion requirements and
  supplied limits; optional `sourceIds` references the official catalog.

Keep each complete schedule and map under its own day. The shared record
does not duplicate schedules, store aggregate walking/stamp/budget totals,
or create a selected-route state. State dependencies such as an earlier
complete walk required before treating a later short day as compatible with
the same overall eligibility plan. Navigation and a proposed combination do
not establish that any prerequisite was actually completed.

Render the full native, initially closed panel only on the last referenced
date, with ID `day-${lastDate}-linked-plan-${id}`. Earlier dates offer compact
links to this complete panel and their own referenced alternative. Direct
fragment navigation reveals the containing day and disclosures before
scrolling. Printing includes the shared panel once alongside the full daily
alternatives, then restores selected-day and disclosure state.

Compact local jump links can follow the weather card and precede the map to
reach route comparisons and linked plans. Keep the daily map/guide followed
immediately by any supplied epigraph. A later-departure variation with its
own timetable remains a separate full alternative and map, linked from the
related route rather than interleaved into its timeline. Existing accepted
transport/budget records remain unchanged until a route is explicitly chosen
and any replacement fares are known.

Optional `TripDayAlternative.relatedAlternativeIds` links to other existing
alternatives on the same day. Validate unique IDs, their same-day ownership
and the absence of self references. Ordinary fragment links use the existing
day/disclosure reveal path and accessible touch targets. Related departures
retain their complete schedules and maps; these links create no route state.

## Road guides

Set `roadTrip.timeZone` to an IANA zone shared by the trip. Supply ordered
`chapters` with `startDate`, `title`, `description` and `route`. Start the
first chapter on the trip's first day. Use actual itinerary dates for links.
Use `TripLocalName` for an optional `roadTrip.countryLocalName` and each
chapter's `localName`. Preserve the spelling used by the relevant community.
An optional `day.languageNote` supplies `text` in its original `language`
(BCP 47), a short `meaning` and `context` in the trip language, and
`sourceIds` for the daily references. Distinguish traditional accounts and
regional names from literal translations.

Each optional `day.roadGuide` contains a planned `driving` allowance, a
`daylight` record with a sourced `placeId` and local `sunrise` and `sunset`
in HH:MM, plus `legs`, `notes` and optional `sourceIds`. Each leg names
`from` and `to` with optional `distanceKm`, `minutes` and `note`. Document
routing assumptions, solar calculation and the scope of conditional detours
in the trip history. Keep these estimates independent of budget and forecast
data. Add `quickLabel` to important main schedule rows with stable IDs.
Use sourced map kinds `parking` and `meeting` for direct access links.

Each optional `roadGuide.photoWindows` entry has a `title`, `time`,
`location` with a `name` and optional HTTPS `mapUrl`, and a short `note`.
Include the actual local date in `time` and the date of moonset in `moon`
when it could be ambiguous. Keep after-midnight outings on the day that
plans the evening. Use `recommended: true` to link from Preparations to
that day's viewing guidance. Keep optional outings out of scheduled stops,
route lines and driving totals.

Standalone sheets reuse the day, schedule, map stops, overnight stay, meals,
alternatives, language note, photo windows and field guide sections marked
`offline: true`. Build with
inline CSS and system fonts. Test the saved HTML with networking disabled,
including narrow screens and print. Geographic map tiles and weather require
a connection on the main site.

## Daily weather data

Optional `TripDay.weather` keeps only forecast configuration in the trip's
structured plan:

```ts
weather: {
  timeZone: "Asia/Tokyo",
  locations: [
    { placeId: "existing-sourced-place-id", label: "Forecast area" },
  ],
  note: "Optional location or terrain scope note.",
}
```

`timeZone` must be a valid IANA timezone. Each location references an existing
trip-owned `places` record with sourced coordinates. An optional `label` names
the forecast area without changing the referenced place's actual identity.
The first location is primary; additional locations remain separate rather
than averaging their forecasts. Validate references, nonempty labels and notes,
and duplicate locations. Weather references do not add visits to the itinerary
or atlas. Omit locations whose coordinates are unknown.

Alternative forecast links derive from the intersection of that day's
configured weather locations and its alternative geographic-view stops.
Link to the existing hourly disclosure for the same local date rather than
copying configuration or values. Fragment navigation follows the existing
day/disclosure reveal behavior without selecting a route.

The browser fetches Open-Meteo's free noncommercial forecast endpoint with
explicit units and timezone. Request daily weather code, minimum/maximum
temperature in °C, maximum precipitation probability in %, total precipitation
in mm and maximum wind speed in m/s. Match `day.date` against the provider's
destination-local daily dates. Its forecast range extends up to 16 days including
local today; dates outside the returned range stay unavailable. Past dates do
not become forecasts for today. Do not commit forecast snapshots or credentials
to `trip.ts`, use runtime geocoding, or request the visitor's location.

Display the primary forecast compactly above the map and place additional
locations, precipitation totals and scope notes in a native disclosure.
Keep adjacent Open-Meteo attribution and a
[CC BY 4.0 link](https://creativecommons.org/licenses/by/4.0/) visible, separately
from the itinerary's official transport or sightseeing sources. A retrieval
timestamp records when the browser received the data, not when a weather model
issued it. Identify localized descriptions and rounded values as presentation
changes. Cache for 30 minutes,
refresh visible open days on restore, return to visibility, reconnect and
destination-local midnight, and recheck expiry while the page remains visible.
Previously retrieved values can remain visible while a refresh is in progress,
explicitly labeled updating. After a failed refresh, cached values up to 24
hours old can remain with an explicit stale label. Keep loading, out-of-range,
past, missing-data and network-failure
states explicit. Reading without JavaScript
and printing retain the named location, date, source and an honest data state.
Print existing forecasts with their retrieval time and restore disclosures.
Load the primary point only after focused-day/history initialization and while
its day is open and visible; request secondary points only when the forecast
disclosure is open. Suspend weather rendering during print snapshots, including
responses from requests that started before printing.

Hourly detail is runtime presentation for the same configured locations; it
does not add forecast values or a route decision to `TripDay.weather`.
Every existing weather configuration offers hourly detail without an additional
content field. The primary hourly disclosure sits alongside the compact card;
secondary locations' hourly disclosures stay inside the additional-location
disclosure. Each starts closed. Request hourly
weather code, temperature in °C, precipitation probability in %, precipitation
in mm and wind speed in m/s only when that disclosure and its location are open
and the day is visible. Request `start_date = end_date = day.date` with Unix
timestamps and match each hourly instant to that exact trip date in the supplied
IANA timezone. Omit `forecast_days` from these exact-date requests: Open-Meteo
treats it as mutually exclusive with `start_date` and `end_date`.
Retain the same destination-local 16-day horizon eligibility check.
Display its GMT offset so repeated daylight-saving times remain
distinct; do not assume the visitor's timezone or a fixed 24-row day.
Precipitation is the preceding hour's amount; wind is speed at 10 m, not gusts.
Validate units, physical ranges, timestamp order and missing values. Keep missing
readings, partial hourly coverage and unavailable days explicit.

Daily and hourly requests use separate cache entries with the same 30-minute
expiry, 24-hour failed-refresh fallback and visibility-based refresh rules.
Apply the same source/license credit, localized/rounded presentation note and
actual retrieval timestamp to hourly data. Contain phone table scrolling within
the weather card and exclude that gesture from day switching. Printing shows
already retrieved hourly detail, requests no new forecasts and restores its
prior disclosure state; delayed responses remain suspended during the snapshot.

`pnpm test:weather` runs the focused date, unit, missing-value and cache tests
without live weather requests. `pnpm build` includes this gate before Astro
validation and the production build.

Provider documentation: [Forecast API](https://open-meteo.com/en/docs),
[terms](https://open-meteo.com/en/terms) and
[licence](https://open-meteo.com/en/licence), with
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## Daily-map data

The same optional structure supports daily maps on future trips. Keep coordinates
in the trip-owned `places` registry, reusing stable place IDs across its days.
Each place records `id`, `name`, optional `localName`, `lat`, `lng`, `kind`, and
`coordinateSource` with `label`, `url` and `checkedOn`. Record coordinate provenance
honestly; omit an unknown bus-stop marker rather than guess its location. Retain
the accepted schedule text when a place cannot yet be mapped. Do not use runtime
geocoding or a paid mapping API.

Use `coordinateNote` to identify a shared building or an approximate named area
when the source does not establish an exact entrance. Display that note in the
stop list as well as map details.

Each optional `days[].map` has a `defaultViewId` and labeled `views`. A view has
an `id`, `label`, a scope of `activity`, `transport`, `alternative` or `optional`,
ordered `stops`, and optional notes. An alternative view's `alternativeId` references an
existing alternative. Stops reference `placeId` and may include `scheduleId`,
`optional`, `connect: false` and `note`. Optional stops are excluded from the
main sequence line. Set `connect: false` for a landmark-only marker, such as an
offshore torii seen from the shore; explain the actual viewing location in its
note. Add stable `id` values to mapped schedule rows without
changing their times, wording or order. A `scheduleId` resolves to the main
schedule or the view's referenced alternative schedule. Validate every place,
schedule, alternative and default-view reference.

Fragment navigation selects a target's geographic view before opening ancestor
disclosures and scrolling. Call `revealDailyMapTarget(target)` immediately after
`revealGuideTarget(target)` in the shared reveal path, so a hidden map view
inside a guide is visible before navigation finishes. The map hook does not
change selection while printing or restoring a print snapshot.

Optional `track` data has `coordinates` as `[latitude, longitude]` pairs and a
`source` with the same provenance fields as `coordinateSource`. It requires
verified route geometry; without it, connections show only stop order. Keep
optional routes and unselected meal candidates distinct from accepted stops. Follow the
[daily-map presentation and interaction rules](trip-design-principles.md#daily-maps)
for visible-day initialization, phone controls, fallback lists and printing.

## Guidebook maps and practical guidance

Optional `TripDay.guide` owns the relevant illustrated maps, an original terrain
`profile`, an optional source `legend`, and a readable `checkpoints` list.
Figures have stable IDs, trip-owned local image paths, source printed pages,
titles, descriptions and captions. Each checkpoint can reference an existing
main-schedule ID and explicitly sourced facilities. Unknown opening hours and
water quality remain unspecified. A figure does not establish a new visit,
precise trail geometry or navigation accuracy.

Optional `TripDayAlternative.guideFigureRefs` is an array of
`{ date, figureId }` references to figures in an existing day's `guide`.
Validate the owning trip date, guide and figure ID, and reject duplicate
date/figure pairs. Reuse the original local full-image link and zoom viewer
with the owning guide's publisher, edition and printed-page caption. Opening
a referenced figure keeps the currently focused day; the reference does not
select its owning day or copy its schedule. Identify the portion relevant
to a shortened route. Keep assets, image provenance and geometry in their
original records. Printing shows the canonical guides once rather than
repeating each figure alongside every alternative reference.

Use `kind: "hike"` only with the day's recorded hike data. Keep distance and
walking estimates distinct from timetable reservations; optional `descentM`
records a sourced approximate descent. Preserve the guide's original cumulative
distance axis when cropping terrain profiles rather than relabeling it as a new
measurement. Label split route maps individually instead of joining unrelated
orientations. Area guidance supports existing stop/transfer maps.

Put the compact heading before the source map. Phones show one route or area
figure selected manually through full-title choices; larger screens keep the
figure grid. Retain each day's selection across viewport and day changes.
Keep distance/ascent/descent compact and the complete walking estimate on its
own row. Reminders, original profiles and checkpoints use native disclosures
with useful summaries and list counts; credits stay visible and source
references start closed.

Fragment navigation must reveal the target guide panel synchronously before
opening ancestor disclosures and scrolling. The trip controller calls the
guide's `revealGuideTarget` hook for initial fragments, same-page links and
browser Back/Forward. This hook must also select a hidden phone figure when
that figure is the fragment target.

Guide figures load eagerly with low fetch priority, including those in closed
days or legends, so the first native print snapshot includes their images.
Keep source image files compressed and verify that a fresh-page print contains
the expected figures. Without JavaScript, show all figures. Printing also
shows every figure and restores map selection, native disclosures and the
image viewer afterward. Restore the viewer's previously focused control
without scrolling the page, rather than resetting focus to its close button.

Store figures in `public/images/trips/<slug>/guide/` and their provenance in the
trip's image manifest. For a supplied PDF, use `kind: "map"` and
`sourceKind: "user-supplied-pdf"`, recording `sourceFile`, `sourceSha256`,
`providedOn`, `publisher`, `edition`, `printedPages`, dimensions and `changes`.
Retain the full original in ignored private input storage. A public reference
page is not proof of an independent download or a reuse license; record known
terms honestly without inventing them. Local previews remain separate from
publication authorization.

`guide.reminders` holds brief route-specific advice behind its visible native
disclosure summary. `guide.details` groups longer references in native
disclosures. Optional trip `fieldGuide` groups shared equipment, food, water,
wayfinding and local customs in Preparations.
Guide sections use `title`, `points` and optional official `sourceIds`.
General guidance is not an outstanding checklist action.

`TripDay.confirmedNotes` holds explicit practical confirmations such as early
meal availability or checkout arrangements. Remove resolved checklist wording
and update its dependent daily/transport copy, preserving any unrelated
uncertainty. Never infer an exact pickup method, menu, allergy agreement, seat
reservation or payment from a narrower confirmation.

## Process a new submission

1. Identify the trip from the message or attachment. If it is unclear, ask
   which trip it belongs to while continuing independent work.
2. Save the original submission first and add its source entry to the history.
   Record an original receipt date only when known; otherwise use the archive
   date and describe the origin honestly.
   Distinguish the archive date from an author-supplied review date and from
   independent operator verification.
3. Compare it with the current `trip.ts`. Extract dates, activities, transport,
   accommodation, booking states, practical notes, and reference links.
4. Apply clear additions and explicit corrections. A new submission only
   replaces facts it actually changes; do not treat every fragment as a full
   replacement. Keep previously agreed decisions when the new input is silent.
5. Preserve uncertainty. Reference departures are not purchased tickets;
   a hotel name is not evidence of a confirmed reservation. Record genuine
   contradictions as open questions and request clarification when necessary.
   Continue changes that do not depend on the disputed detail.
   Keep confirmed flights separate from planned ground transport, and keep
   complete optional/fallback routes in a day's `alternatives` rather than
   mixing their departures into the main schedule.
   Apply an explicit latest-summary supersession ahead of older untouched
   prose in the same file. Record that conflict rather than restoring an
   already superseded route or booking state from a stale paragraph.
6. Keep destination, map-place, mapped schedule, stay, checklist, and
   official-source IDs stable. Repeated IDs in `mapRoute` represent return
   journeys and are intentional. Submitted text provenance belongs in the
   history; `Trip.sources` contains official
   links that can be shown on the trip page.
7. Update the history with what was applied and what remains unresolved. Run
   the content check and production build, inspect relevant page behavior,
   and publish authorized changes. Summarize the changes and open questions.

Keep internal guidelines, history entries, plans, and code comments in English.
Original user submissions, quotations, and public itinerary content retain
their supplied languages.

## Add a trip

1. Copy `templates/trip/` to `itineraries/<new-slug>/`.
2. Rename `trip.ts.example` to `trip.ts` and replace the example values. Start
   with a year-only placeholder when exact dates or the itinerary are unknown.
3. Add the trip cover and `credits.json` under
   `public/images/trips/<new-slug>/`. Fill in the image description and credit.
4. Archive the first source submission and initialize the history.
5. Run `pnpm build`. The registry automatically adds the trip to its page,
   homepage collection, and sitemap; no central trip list needs editing.

When a placeholder gains an itinerary, keep the same folder and slug and
replace its object with a dated `Trip`. Only explicitly completed trips enter
the visited atlas, and their destinations must reflect actual visits.

## Private material

Store unredacted booking documents, confirmation codes, passport details, and
other private source files under `.local/trips/<slug>/inputs/` or
`.local/trips/<slug>/documents/`. This directory is ignored by Git and is not
served by the website. Keep only publication-authorized originals or clearly
identified, publication-authorized excerpts or redacted copies in the tracked
input archive. Redaction alone does not authorize publication; never overwrite
a private original with a redacted copy.

Any retained editable working copy that contains private material must also
be ignored by Git. Keep its receipt snapshot in the trip's private input
archive, and publish only the reviewed facts within the requested scope.

Ignored local files are not backed up by GitHub. Use a separate private backup
when they need to be available on another device. Do not move private files
into `public/`, reference them from published data, or commit them to obtain
that backup.

When only selected details are authorized for publication, create a clearly
labeled public excerpt instead of publishing the full booking document with
its private links removed. Preserve the original privately and record the
excerpt's scope and provenance in the English trip history.
