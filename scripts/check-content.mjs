import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const publicRoot = join(root, 'public');
const imageRoot = join(publicRoot, 'images');
const tripRoot = join(root, 'itineraries');
const folders = readdirSync(tripRoot, { withFileTypes: true })
  .filter(entry => entry.isDirectory() && existsSync(join(tripRoot, entry.name, 'trip.ts')))
  .map(entry => entry.name).sort();

function calendarDate(value, label) {
  assert.match(value, /^\d{4}-\d{2}-\d{2}$/, `${label}: use YYYY-MM-DD`);
  const date = new Date(`${value}T00:00:00.000Z`);
  assert.ok(Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value, `${label}: invalid date`);
  return value;
}

function uniqueIds(entries, label) {
  const ids = new Set();
  for (const { id } of entries) {
    assert.ok(typeof id === 'string' && id.trim(), `${label}: missing ID`);
    assert.ok(!ids.has(id), `${label}: duplicate ID ${id}`);
    ids.add(id);
  }
  return ids;
}

function clockTime(value, label) {
  assert.match(value, /^(?:[01]\d|2[0-3]):[0-5]\d$/, `${label}: use a valid HH:MM local time`);
}

function paymentStatus(value, label) {
  assert.ok(value === undefined || ['paid', 'pay-on-arrival', 'unknown'].includes(value), `${label}: invalid payment status`);
}

function costRange(minimum, maximum, label) {
  assert.ok(Number.isFinite(minimum) && minimum >= 0, `${label}: invalid minimum estimate`);
  assert.ok(maximum === undefined || (Number.isFinite(maximum) && maximum >= minimum), `${label}: maximum must be at least the minimum`);
}

function checkLocalName(localName, label) {
  if (localName === undefined) return;
  assert.ok(localName && typeof localName === 'object' && !Array.isArray(localName), `${label}: use a local-name object`);
  assert.ok(typeof localName.text === 'string' && localName.text.trim(), `${label}: add local-name text`);
  assert.ok(typeof localName.language === 'string' && localName.language.trim(), `${label}: add a local-name language tag`);
  assert.doesNotThrow(() => new Intl.Locale(localName.language), `${label}: use a valid BCP 47 local-name language tag`);
}

function coordinates(lat, lng, label) {
  assert.ok(Number.isFinite(lat) && Math.abs(lat) <= 90 && Number.isFinite(lng) && Math.abs(lng) <= 180, `${label}: invalid coordinates`);
}

function coordinateSource(source, label) {
  assert.ok(source && typeof source.label === 'string' && source.label.trim(), `${label}: name the geographic source`);
  assert.ok(typeof source.url === 'string' && /^https:\/\//.test(source.url), `${label}: use a public HTTPS geographic source`);
  assert.doesNotThrow(() => new URL(source.url), `${label}: invalid geographic source URL`);
  if (source.checkedOn !== undefined) calendarDate(source.checkedOn, `${label} source check`);
}

function scheduleIds(schedule, label) {
  const records = schedule.filter(item => item.id !== undefined);
  for (const item of records) assert.match(item.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, `${label}: use a stable schedule ID`);
  return uniqueIds(records, label);
}

function publicFile(path, label) {
  assert.ok(typeof path === 'string' && path.startsWith('/images/'), `${label}: use a public image path`);
  const file = resolve(publicRoot, `.${path}`);
  assert.ok(file.startsWith(`${imageRoot}${sep}`), `${label}: path must stay inside public/images/`);
  assert.ok(existsSync(file) && statSync(file).isFile(), `${label}: missing ${path}`);
}

const imageCredits = new Map();
const brandManifestPath = join(imageRoot, 'brands', 'provenance.json');
const brandManifest = JSON.parse(readFileSync(brandManifestPath, 'utf8'));
assert.ok(Array.isArray(brandManifest.brands), `${brandManifestPath}: add a brands array`);
const brandIds = uniqueIds(brandManifest.brands, 'Shared brands');
for (const brand of brandManifest.brands) {
  assert.ok(brand.name && ['image', 'text'].includes(brand.status), `${brand.id}: name the brand and identify its image or text fallback`);
  if (brand.status === 'image') {
    assert.ok(brand.asset, `${brand.id}: record the logo asset`);
    if (brand.sourceKind === 'user-supplied-file') {
      assert.match(brand.sourceFile, /^[^/\\\r\n]+\.(?:svg|png|webp)$/i, `${brand.id}: record the supplied image filename`);
      assert.match(brand.sourcePage, /^https:\/\//, `${brand.id}: record the supplied public source page`);
      calendarDate(brand.providedOn, `${brand.id} supplied date`);
      assert.match(brand.sha256, /^[a-f0-9]{64}$/, `${brand.id}: record the supplied file hash`);
    } else {
      assert.ok(brand.sourceUrl && /^https:\/\//.test(brand.sourceUrl), `${brand.id}: record the public logo asset URL`);
    }
  }
  if (brand.asset) {
    assert.match(brand.asset.file, /^[a-z0-9][a-z0-9.-]*\.(?:svg|png|webp)$/, `${brand.id}: use a local brand image filename`);
    publicFile(`/images/brands/${brand.asset.file}`, `${brand.id} logo`);
    for (const dimension of ['width', 'height']) assert.ok(Number.isFinite(brand.asset[dimension]) && brand.asset[dimension] > 0, `${brand.id}: invalid logo ${dimension}`);
    if (brand.sourceKind === 'user-supplied-file') {
      const digest = createHash('sha256').update(readFileSync(join(imageRoot, 'brands', brand.asset.file))).digest('hex');
      assert.equal(digest, brand.sha256, `${brand.id}: supplied logo bytes differ from the recorded hash`);
    }
  }
}
const imageTripRoot = join(imageRoot, 'trips');
const manifests = [join(imageRoot, 'shared', 'credits.json'), ...readdirSync(imageTripRoot, { withFileTypes: true })
  .filter(entry => entry.isDirectory() && existsSync(join(imageTripRoot, entry.name, 'credits.json')))
  .map(entry => join(imageTripRoot, entry.name, 'credits.json'))];
for (const file of manifests) {
  const manifest = JSON.parse(readFileSync(file, 'utf8'));
  assert.ok(Array.isArray(manifest.images), `${file}: add an images array`);
  const directory = dirname(file).slice(publicRoot.length).split(sep).join('/');
  for (const record of manifest.images) {
    assert.ok(typeof record.file === 'string' && record.file && !record.file.includes('\\') && !record.file.split('/').some(part => !part || part === '.' || part === '..'), `${file}: use a relative image filename`);
    const imagePath = `${directory}/${record.file}`;
    assert.ok(!imageCredits.has(imagePath), `${file}: duplicate image credit ${imagePath}`);
    publicFile(imagePath, file);
    for (const dimension of ['width', 'height']) if (record[dimension] !== undefined) assert.ok(Number.isInteger(record[dimension]) && record[dimension] > 0, `${imagePath}: invalid ${dimension}`);
    if (record.attributionRequired) assert.ok(record.author && record.source && record.license && record.licenseUrl, `${imagePath}: complete the required image attribution`);
    if (record.sourceKind === 'user-supplied-pdf') {
      assert.equal(record.kind, 'map', `${imagePath}: identify extracted guide maps`);
      assert.match(record.sourceFile, /^[^/\\\r\n]+\.pdf$/i, `${imagePath}: record the supplied PDF filename`);
      assert.match(record.sourceSha256, /^[a-f0-9]{64}$/, `${imagePath}: record the original PDF hash`);
      calendarDate(record.providedOn, `${imagePath} supplied date`);
      for (const field of ['publisher', 'edition', 'changes']) {
        assert.ok(typeof record[field] === 'string' && record[field].trim(), `${imagePath}: record ${field}`);
      }
      assert.ok(typeof record.printedPages === 'string' && record.printedPages.trim()
        || Array.isArray(record.printedPages) && record.printedPages.length > 0
          && record.printedPages.every(page => Number.isInteger(page) && page > 0)
          && new Set(record.printedPages).size === record.printedPages.length,
      `${imagePath}: record the source printed pages`);
      assert.equal(record.originalUrl, undefined, `${imagePath}: do not invent a downloaded asset URL for a supplied PDF`);
    }
    imageCredits.set(imagePath, record);
  }
}

const slugs = new Set();
let dated = 0;
let placeholders = 0;
for (const folder of folders) {
  const trip = (await import(pathToFileURL(join(tripRoot, folder, 'trip.ts')).href)).default;
  assert.ok(trip && typeof trip === 'object', `${folder}: default-export a trip object`);
  assert.equal(trip.slug, folder, `${folder}: folder name and slug must match`);
  assert.match(trip.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, `${folder}: use a lowercase URL slug`);
  assert.ok(!slugs.has(trip.slug), `Duplicate trip slug: ${trip.slug}`);
  slugs.add(trip.slug);
  assert.ok(existsSync(join(tripRoot, folder, 'history.md')), `${folder}: add history.md`);
  assert.ok(existsSync(join(tripRoot, folder, 'inputs')) && statSync(join(tripRoot, folder, 'inputs')).isDirectory(), `${folder}: add inputs/`);
  assert.ok(trip.title && trip.country && trip.coverAlt && trip.coverCredit, `${folder}: complete the trip and cover descriptions`);
  assert.match(trip.countryCode, /^[A-Z]{2}$/, `${folder}: use a two-letter country code`);
  publicFile(trip.cover, `${folder} cover`);
  assert.ok(imageCredits.has(trip.cover), `${folder}: add cover metadata to a per-trip or shared credits.json`);

  const manifest = join(publicRoot, 'images', 'trips', folder, 'credits.json');
  assert.ok(existsSync(manifest), `${folder}: add the image credits.json`);

  if (trip.kind === 'placeholder') {
    assert.ok(Number.isInteger(trip.year) && trip.year > 0 && trip.year <= 9999, `${folder}: add a valid year`);
    assert.equal(trip.status, 'planning', `${folder}: placeholders stay in planning`);
    assert.ok(!('startDate' in trip) && !('endDate' in trip), `${folder}: do not give placeholders invented dates`);
    placeholders++;
    continue;
  }

  if (trip.coverIntroduction) {
    assert.ok(typeof trip.coverIntroduction.text === 'string' && trip.coverIntroduction.text.trim(), `${folder}: add cover introduction text`);
    const translationLanguages = new Set();
    for (const translation of trip.coverIntroduction.translations ?? []) {
      assert.match(translation.language, /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/, `${folder}: use a cover translation language tag`);
      assert.ok(!translationLanguages.has(translation.language), `${folder}: duplicate cover translation language`);
      translationLanguages.add(translation.language);
      assert.ok(typeof translation.text === 'string' && translation.text.trim(), `${folder}: add cover translation text`);
    }
  }

  const start = calendarDate(trip.startDate, `${folder} start`);
  const end = calendarDate(trip.endDate, `${folder} end`);
  assert.ok(end >= start, `${folder}: end date precedes start`);
  assert.ok(['planning', 'upcoming', 'completed'].includes(trip.status), `${folder}: invalid trip status`);
  const destinations = uniqueIds(trip.destinations, `${folder} destinations`);
  const places = uniqueIds(trip.places ?? [], `${folder} map places`);
  const sources = uniqueIds(trip.sources ?? [], `${folder} sources`);
  const stays = uniqueIds(trip.stays ?? [], `${folder} stays`);
  const photos = uniqueIds(trip.gallery ?? [], `${folder} gallery photos`);
  const sights = uniqueIds(trip.sights ?? [], `${folder} sights`);
  const diningOptions = uniqueIds(trip.diningOptions ?? [], `${folder} dining options`);
  uniqueIds(trip.checklist ?? [], `${folder} checklist`);
  uniqueIds(trip.flights ?? [], `${folder} flights`);
  const ticketOptions = uniqueIds(trip.ticketOptions ?? [], `${folder} ticket options`);
  if (trip.selectedTicketOptionId !== undefined) assert.ok(ticketOptions.has(trip.selectedTicketOptionId), `${folder}: selected ticket option must reference an existing option`);
  const bookingWindowIds = uniqueIds(trip.bookingWindows ?? [], `${folder} booking windows`);
  for (const place of trip.destinations) {
    checkLocalName(place.localName, `${folder}/${place.id} destination`);
    assert.ok(Number.isFinite(place.lat) && Math.abs(place.lat) <= 90 && Number.isFinite(place.lng) && Math.abs(place.lng) <= 180, `${folder}/${place.id}: invalid coordinates`);
  }
  for (const place of trip.places ?? []) {
    assert.match(place.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, `${folder}/${place.id}: use a stable map-place ID`);
    assert.ok(typeof place.name === 'string' && place.name.trim(), `${folder}/${place.id}: name the map place`);
    coordinates(place.lat, place.lng, `${folder}/${place.id}`);
    checkLocalName(place.localName, `${folder}/${place.id}`);
    coordinateSource(place.coordinateSource, `${folder}/${place.id}`);
    assert.ok(['sight', 'station', 'airport', 'port', 'stay', 'checkpoint', 'bus-stop', 'town', 'parking', 'meeting'].includes(place.kind), `${folder}/${place.id}: identify the map-place kind`);
    if (place.coordinateNote !== undefined) assert.ok(typeof place.coordinateNote === 'string' && place.coordinateNote.trim(), `${folder}/${place.id}: coordinate notes must contain text`);
  }
  for (const id of trip.mapRoute ?? []) assert.ok(destinations.has(id), `${folder} route: unknown destination ${id}`);
  const checkSources = (ids, label) => {
    for (const id of ids ?? []) assert.ok(sources.has(id), `${label}: unknown source ${id}`);
  };
  const checkSights = (ids, label) => {
    for (const id of ids ?? []) assert.ok(sights.has(id), `${label}: unknown sight ${id}`);
  };
  const checkStampCollection = (collection, label) => {
    if (collection === undefined) return;
    assert.ok(typeof collection.title === 'string' && collection.title.trim() && Array.isArray(collection.stops) && collection.stops.length, `${label}: name the stamp collection and add its stops`);
    for (const stop of collection.stops) {
      assert.ok(typeof stop.name === 'string' && stop.name.trim(), `${label}: name each stamp stop`);
      if (stop.number !== undefined) assert.ok(Number.isInteger(stop.number) && stop.number > 0, `${label}: invalid official stamp number`);
      assert.ok(stop.optional === undefined || typeof stop.optional === 'boolean', `${label}: optional stamp must be a boolean`);
    }
    checkSources(collection.sourceIds, label);
  };
  const checkBusCount = (count, label) => {
    if (count !== undefined) assert.ok(Number.isInteger(count) && count >= 0, `${label}: bus count must be a nonnegative whole-day count`);
  };
  const checkGuideSections = (sections, label) => {
    assert.ok(Array.isArray(sections) && sections.length, `${label}: add guidance sections`);
    for (const section of sections) {
      assert.ok(typeof section.title === 'string' && section.title.trim(), `${label}: label each section`);
      assert.ok(Array.isArray(section.points) && section.points.length && section.points.every(point => typeof point === 'string' && point.trim()), `${label}: add readable guidance`);
      checkSources(section.sourceIds, label);
    }
  };
  if (trip.fieldGuide !== undefined) {
    assert.ok(typeof trip.fieldGuide.title === 'string' && trip.fieldGuide.title.trim(), `${folder}: name the field guide`);
    checkGuideSections(trip.fieldGuide.sections, `${folder} field guide`);
    checkSources(trip.fieldGuide.sourceIds, `${folder} field guide`);
  }
  for (const option of trip.diningOptions ?? []) {
    assert.match(option.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, `${folder}/${option.id}: use a dining fragment ID`);
    assert.ok(option.name && option.description, `${folder}/${option.id}: name and describe the dining option`);
    if (option.reservation) {
      assert.ok(['required', 'recommended', 'none', 'check'].includes(option.reservation.policy), `${folder}/${option.id}: invalid dining reservation policy`);
      if (option.reservation.url !== undefined) assert.match(option.reservation.url, /^https:\/\//, `${folder}/${option.id}: use a public HTTPS dining link`);
      if (option.reservation.phone !== undefined) assert.ok(typeof option.reservation.phone === 'string' && option.reservation.phone.trim(), `${folder}/${option.id}: record a restaurant phone`);
    }
    checkSources(option.sourceIds, `${folder}/${option.id} dining`);
  }
  const dates = new Set();
  if (trip.roadTrip) {
    const { timeZone, chapters } = trip.roadTrip;
    checkLocalName(trip.roadTrip.countryLocalName, `${folder} country`);
    assert.ok(timeZone && chapters.length && chapters[0].startDate === start, `${folder}: start the road guide on day one`);
    new Intl.DateTimeFormat('en', { timeZone });
    chapters.forEach((chapter, index) => {
      checkLocalName(chapter.localName, `${folder} chapter ${chapter.startDate}`);
      assert.ok(chapter.title && chapter.route && chapter.description, `${folder}: incomplete road chapter`);
      assert.ok(trip.days.some(day => day.date === chapter.startDate), `${folder}: unknown chapter date`);
      if (index) assert.ok(chapter.startDate > chapters[index - 1].startDate, `${folder}: order chapters by date`);
    });
  }
  for (const day of trip.days) {
    const date = calendarDate(day.date, `${folder} day`);
    assert.ok(date >= start && date <= end, `${folder}: day ${date} is outside the trip`);
    assert.ok(!dates.has(date), `${folder}: duplicate day ${date}`);
    dates.add(date);
    assert.ok(destinations.has(day.destinationId), `${folder}/${date}: unknown destination ${day.destinationId}`);
    if (day.overnightId) assert.ok(stays.has(day.overnightId), `${folder}/${date}: unknown stay ${day.overnightId}`);
    checkSources(day.sourceIds, `${folder}/${date}`);
    checkSights(day.sightIds, `${folder}/${date}`);
    const mainScheduleIds = scheduleIds(day.schedule ?? [], `${folder}/${date} schedule`);
    if (day.languageNote) {
      const label = `${folder}/${date} language note`;
      const note = day.languageNote;
      checkLocalName(note, label);
      assert.ok(note.meaning.trim() && note.context.trim() && note.sourceIds.length, `${label}: include a gloss, context and sources`);
      checkSources(note.sourceIds, label);
    }
    if (day.roadGuide) {
      const label = `${folder}/${date} road guide`;
      const { driving, daylight, legs, notes, sourceIds } = day.roadGuide;
      assert.ok(trip.roadTrip && driving && legs.length && notes.length, `${label}: incomplete road guide`);
      assert.ok(places.has(daylight.placeId), `${label}: unknown daylight location`);
      for (const window of day.roadGuide.photoWindows ?? []) {
        assert.ok(window.title.trim() && window.time.trim() && window.location.name.trim() && window.note.trim(), `${label}: incomplete viewing window`);
        if (window.location.mapUrl) assert.equal(new URL(window.location.mapUrl).protocol, 'https:', `${label}: use HTTPS for maps`);
      }
      for (const time of [daylight.sunrise, daylight.sunset]) assert.match(time, /^([01]\d|2[0-3]):[0-5]\d$/, label);
      for (const leg of legs) {
        assert.ok(leg.from && leg.to, `${label}: missing leg endpoint`);
        for (const value of [leg.distanceKm, leg.minutes]) {
          if (value !== undefined) assert.ok(Number.isFinite(value) && value > 0, `${label}: invalid leg estimate`);
        }
      }
      checkSources(sourceIds, label);
    }
    for (const item of day.schedule ?? []) {
      if (item.quickLabel !== undefined) assert.ok(day.roadGuide && item.id && item.quickLabel.trim(), `${folder}/${date}: name and anchor each key time`);
      const booking = item.activityBooking;
      if (booking === undefined) continue;
      const label = `${folder}/${date}/${item.id ?? item.title} activity booking`;
      assert.ok(booking && typeof booking === 'object' && !Array.isArray(booking), `${label}: use a booking object`);
      paymentStatus(booking.paymentStatus, label);
      if (booking.cost !== undefined) {
        assert.match(booking.cost.currency, /^[A-Z]{3}$/, `${label}: use an ISO currency`);
        assert.ok(Number.isFinite(booking.cost.amount) && booking.cost.amount >= 0, `${label}: provide a nonnegative party total`);
        assert.ok(booking.cost.estimated === undefined || booking.cost.estimated === true, `${label}: mark provisional amounts as estimated`);
        if (trip.budget) assert.equal(booking.cost.currency, trip.budget.currency, `${label}: use the trip budget currency`);
      }
    }
    for (const alternative of day.alternatives ?? []) {
      scheduleIds(alternative.schedule, `${folder}/${date}/${alternative.id} schedule`);
      assert.ok(alternative.schedule.every(item => item.activityBooking === undefined), `${folder}/${date}/${alternative.id}: keep confirmed activity bookings on the main schedule`);
    }
    if (day.confirmedNotes !== undefined) {
      assert.ok(Array.isArray(day.confirmedNotes) && day.confirmedNotes.length && day.confirmedNotes.every(note => typeof note === 'string' && note.trim()), `${folder}/${date}: confirmed arrangements must contain text`);
    }
    if (day.hike) {
      for (const field of ['distanceKm', 'ascentM', 'descentM']) if (day.hike[field] !== undefined) {
        assert.ok(Number.isFinite(day.hike[field]) && day.hike[field] >= 0, `${folder}/${date}: invalid hike ${field}`);
      }
    }
    if (day.weather !== undefined) {
      const weather = day.weather;
      const label = `${folder}/${date} daily weather`;
      assert.ok(weather && typeof weather === 'object' && !Array.isArray(weather), `${label}: use a weather object`);
      assert.ok(typeof weather.timeZone === 'string' && weather.timeZone.trim(), `${label}: use an IANA timezone`);
      new Intl.DateTimeFormat('en', { timeZone: weather.timeZone }).format(new Date());
      assert.ok(Array.isArray(weather.locations) && weather.locations.length, `${label}: reference forecast locations`);
      const weatherPlaceIds = new Set();
      for (const location of weather.locations) {
        assert.ok(places.has(location.placeId), `${label}: unknown sourced place ${location.placeId}`);
        assert.ok(!weatherPlaceIds.has(location.placeId), `${label}: duplicate forecast place ${location.placeId}`);
        weatherPlaceIds.add(location.placeId);
        if (location.label !== undefined) assert.ok(typeof location.label === 'string' && location.label.trim(), `${label}: location labels must contain text`);
      }
      if (weather.note !== undefined) assert.ok(typeof weather.note === 'string' && weather.note.trim(), `${label}: scope notes must contain text`);
    }
    if (day.guide !== undefined) {
      const guide = day.guide;
      const label = `${folder}/${date} day guide`;
      assert.ok(guide && typeof guide === 'object' && !Array.isArray(guide), `${label}: use a guide object`);
      assert.ok(['hike', 'area'].includes(guide.kind), `${label}: identify walking or area guidance`);
      if (guide.kind === 'hike') assert.ok(day.hike, `${label}: walking guidance needs the day's hike facts`);
      for (const field of ['title', 'publisher', 'edition']) assert.ok(typeof guide[field] === 'string' && guide[field].trim(), `${label}: add ${field}`);
      assert.ok(Array.isArray(guide.figures) && guide.figures.length, `${label}: add relevant maps`);
      const figures = [...guide.figures, ...(guide.profile ? [guide.profile] : []), ...(guide.legend ? [guide.legend] : [])];
      uniqueIds(figures, `${label} figures`);
      for (const figure of figures) {
        assert.match(figure.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, `${label}: use stable figure IDs`);
        assert.ok(figure.image.startsWith(`/images/trips/${folder}/guide/`), `${label}: keep guide images in their trip folder`);
        publicFile(figure.image, `${label}/${figure.id}`);
        assert.ok(imageCredits.has(figure.image), `${label}/${figure.id}: add image provenance`);
        for (const field of ['title', 'alt', 'printedPages']) assert.ok(typeof figure[field] === 'string' && figure[field].trim(), `${label}/${figure.id}: add ${field}`);
        assert.equal(imageCredits.get(figure.image).kind, 'map', `${label}/${figure.id}: keep guide figures separate from gallery photos`);
      }
      assert.ok(Array.isArray(guide.checkpoints) && guide.checkpoints.length, `${label}: add readable route guidance`);
      uniqueIds(guide.checkpoints, `${label} checkpoints`);
      for (const checkpoint of guide.checkpoints) {
        assert.match(checkpoint.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, `${label}: use stable checkpoint IDs`);
        assert.ok(checkpoint.name && checkpoint.description, `${label}/${checkpoint.id}: describe the checkpoint`);
        checkLocalName(checkpoint.localName, `${label}/${checkpoint.id}`);
        if (checkpoint.scheduleId !== undefined) assert.ok(mainScheduleIds.has(checkpoint.scheduleId), `${label}/${checkpoint.id}: unknown main-schedule entry`);
        if (checkpoint.facilities !== undefined) {
          assert.ok(Array.isArray(checkpoint.facilities) && checkpoint.facilities.every(facility => ['water', 'toilet', 'rest', 'food', 'stamp', 'view', 'bus', 'stay'].includes(facility)), `${label}/${checkpoint.id}: invalid facility`);
          assert.equal(new Set(checkpoint.facilities).size, checkpoint.facilities.length, `${label}/${checkpoint.id}: duplicate facility`);
        }
      }
      for (const field of ['reminders', 'notes']) if (guide[field] !== undefined) {
        assert.ok(Array.isArray(guide[field]) && guide[field].every(note => typeof note === 'string' && note.trim()), `${label}: invalid ${field}`);
      }
      if (guide.details !== undefined) checkGuideSections(guide.details, label);
      checkSources(guide.sourceIds, label);
    }
    if (day.map !== undefined) {
      const map = day.map;
      assert.ok(map && Array.isArray(map.views) && map.views.length, `${folder}/${date}: add map views`);
      const views = uniqueIds(map.views, `${folder}/${date} map views`);
      assert.ok(views.has(map.defaultViewId), `${folder}/${date}: default map view must exist`);
      const defaultView = map.views.find(view => view.id === map.defaultViewId);
      assert.ok(['activity', 'transport'].includes(defaultView.scope), `${folder}/${date}: default map view must show the main plan`);
      for (const view of map.views) {
        const label = `${folder}/${date}/${view.id} map`;
        assert.match(view.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, `${label}: use a stable map-view ID`);
        assert.ok(typeof view.label === 'string' && view.label.trim(), `${label}: label the view`);
        assert.ok(['activity', 'transport', 'alternative', 'optional'].includes(view.scope), `${label}: invalid map scope`);
        assert.ok(Array.isArray(view.stops) && view.stops.length, `${label}: add ordered stops`);
        const alternative = view.alternativeId ? day.alternatives?.find(item => item.id === view.alternativeId) : undefined;
        if (view.scope === 'alternative') assert.ok(alternative, `${label}: reference the existing alternative schedule`);
        else assert.equal(view.alternativeId, undefined, `${label}: alternative IDs belong to alternative views`);
        const entries = alternative ? scheduleIds(alternative.schedule, `${label} schedule`) : mainScheduleIds;
        for (const stop of view.stops) {
          assert.ok(places.has(stop.placeId), `${label}: unknown place ${stop.placeId}`);
          if (stop.scheduleId !== undefined) assert.ok(entries.has(stop.scheduleId), `${label}: unknown schedule entry ${stop.scheduleId}`);
          assert.ok(stop.optional === undefined || typeof stop.optional === 'boolean', `${label}: optional must be a boolean`);
          assert.ok(stop.connect === undefined || stop.connect === false, `${label}: connect:false identifies landmark-only pins`);
          if (stop.note !== undefined) assert.ok(typeof stop.note === 'string' && stop.note.trim(), `${label}: stop notes must contain text`);
        }
        if (view.note !== undefined) assert.ok(typeof view.note === 'string' && view.note.trim(), `${label}: view notes must contain text`);
        if (view.track !== undefined) {
          assert.ok(Array.isArray(view.track.coordinates) && view.track.coordinates.length >= 2, `${label}: add verified path geometry`);
          for (const point of view.track.coordinates) { assert.ok(Array.isArray(point) && point.length === 2, `${label}: use [latitude, longitude] path points`); coordinates(point[0], point[1], label); }
          coordinateSource(view.track.source, `${label} path`);
        }
      }
    }
    if (day.poem !== undefined) {
      const poem = day.poem;
      const label = `${folder}/${date} epigraph`;
      assert.ok(poem && typeof poem === 'object' && !Array.isArray(poem), `${label}: use an epigraph object`);
      assert.ok(typeof poem.text === 'string' && poem.text.trim(), `${label}: preserve the original text`);
      assert.match(poem.language, /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/, `${label}: use an original language tag`);
      for (const field of ['author', 'work', 'attributionNote', 'context']) {
        if (poem[field] !== undefined) assert.ok(typeof poem[field] === 'string' && poem[field].trim(), `${label}: ${field} must contain text`);
      }
      assert.ok(poem.excerpt === undefined || typeof poem.excerpt === 'boolean', `${label}: excerpt must be a boolean`);
      if (poem.translation !== undefined) {
        assert.ok(typeof poem.translation.text === 'string' && poem.translation.text.trim(), `${label}: add interpretation text`);
        assert.match(poem.translation.language, /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/, `${label}: use an interpretation language tag`);
      }
      uniqueIds(poem.sources ?? [], `${label} literary references`);
      for (const source of poem.sources ?? []) {
        assert.ok(typeof source.label === 'string' && source.label.trim(), `${label}: label each literary reference`);
        assert.match(source.url, /^https:\/\//, `${label}: use a public HTTPS literary link`);
        assert.equal(new URL(source.url).protocol, 'https:', `${label}: use a valid HTTPS literary link`);
      }
    }
    const meals = new Set();
    for (const group of day.dining ?? []) {
      assert.ok(['breakfast', 'lunch', 'dinner', 'snack'].includes(group.meal), `${folder}/${date}: invalid meal group`);
      assert.ok(!meals.has(group.meal), `${folder}/${date}: duplicate meal group ${group.meal}`);
      meals.add(group.meal);
      assert.ok(Array.isArray(group.choices) && (group.choices.length > 0 || group.notes?.some(note => typeof note === 'string' && note.trim())), `${folder}/${date}/${group.meal}: add dining choices or meal guidance`);
      checkSources(group.sourceIds, `${folder}/${date}/${group.meal} dining`);
      const choices = new Set();
      for (const choice of group.choices) {
        assert.ok(diningOptions.has(choice.optionId), `${folder}/${date}: unknown dining option ${choice.optionId}`);
        assert.ok(!choices.has(choice.optionId), `${folder}/${date}/${group.meal}: duplicate dining choice ${choice.optionId}`);
        choices.add(choice.optionId);
        assert.ok(choice.reservationStatus === undefined || choice.reservationStatus === 'booked', `${folder}/${date}: only explicit dining bookings use a status`);
        assert.ok(choice.requiresItineraryChange === undefined || choice.requiresItineraryChange === true, `${folder}/${date}: route-change flag must be explicit`);
        if (choice.cost) {
          const label = `${folder}/${date}/${choice.optionId} dining cost`;
          assert.equal(choice.reservationStatus, 'booked', `${label}: an order amount needs an explicit meal booking`);
          assert.match(choice.cost.currency, /^[A-Z]{3}$/, `${label}: use an ISO currency`);
          assert.ok(Number.isFinite(choice.cost.amount) && choice.cost.amount >= 0, `${label}: invalid party order amount`);
          paymentStatus(choice.cost.paymentStatus, label);
        }
      }
    }
    checkStampCollection(day.stamps, `${folder}/${date} stamps`);
    checkBusCount(day.busCount, `${folder}/${date}`);
    for (const item of day.schedule ?? []) checkSources(item.sourceIds, `${folder}/${date} schedule`);
    const alternativeIds = uniqueIds(day.alternatives ?? [], `${folder}/${date} alternatives`);
    for (const alternative of day.alternatives ?? []) {
      const label = `${folder}/${date}/${alternative.id}`;
      assert.ok(alternative.title && alternative.description && alternative.schedule.length, `${label}: complete the separate alternative plan`);
      checkSources(alternative.sourceIds, label);
      checkSights(alternative.sightIds, label);
      if (alternative.relatedAlternativeIds !== undefined) {
        const related = alternative.relatedAlternativeIds;
        assert.ok(Array.isArray(related), `${label}: use an array of related alternative IDs`);
        assert.equal(new Set(related).size, related.length, `${label}: duplicate related alternatives`);
        for (const id of related) {
          assert.match(id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, `${label}: use a stable related alternative ID`);
          assert.notEqual(id, alternative.id, `${label}: do not link an alternative to itself`);
          assert.ok(day.alternatives.some(item => item.id === id), `${label}: unknown related alternative ${id}`);
        }
      }
      if (alternative.guideFigureRefs !== undefined) {
        assert.ok(Array.isArray(alternative.guideFigureRefs), `${label}: use an array of guide figure references`);
        const referencedFigures = new Set();
        for (const reference of alternative.guideFigureRefs) {
          assert.ok(reference && typeof reference === 'object' && !Array.isArray(reference), `${label}: use dated guide figure references`);
          const figureDate = calendarDate(reference.date, `${label} guide figure`);
          const guideDay = trip.days.find(item => item.date === figureDate);
          assert.ok(guideDay, `${label}: unknown guide figure day ${figureDate}`);
          assert.ok(guideDay.guide, `${label}: day ${figureDate} has no guide`);
          assert.match(reference.figureId, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, `${label}: use a stable guide figure ID`);
          assert.ok(guideDay.guide.figures.some(figure => figure.id === reference.figureId), `${label}/${figureDate}: unknown guide map figure ${reference.figureId}`);
          const pair = `${figureDate}/${reference.figureId}`;
          assert.ok(!referencedFigures.has(pair), `${label}: duplicate guide figure reference ${pair}`);
          referencedFigures.add(pair);
        }
      }
      checkBusCount(alternative.busCount, label);
      checkStampCollection(alternative.stamps, `${label} stamps`);
      if (alternative.walking !== undefined) {
        assert.ok(Number.isFinite(alternative.walking.distanceKm) && alternative.walking.distanceKm > 0, `${label}: use a known positive walking distance`);
        if (alternative.walking.optionalDistanceKm !== undefined) assert.ok(Number.isFinite(alternative.walking.optionalDistanceKm) && alternative.walking.optionalDistanceKm > 0, `${label}: optional walking distance must be a positive additional distance`);
        if (alternative.walking.note !== undefined) assert.ok(typeof alternative.walking.note === 'string' && alternative.walking.note.trim(), `${label}: add readable walking scope`);
      }
      if (alternative.walkingNote !== undefined) assert.ok(typeof alternative.walkingNote === 'string' && alternative.walkingNote.trim(), `${label}: add readable qualitative walking scope`);
      for (const item of alternative.schedule) checkSources(item.sourceIds, `${label} schedule`);
    }
    if (day.routeOptions !== undefined) {
      const options = day.routeOptions;
      const label = `${folder}/${date} route comparison`;
      for (const field of ['title', 'mainLabel']) assert.ok(typeof options[field] === 'string' && options[field].trim(), `${label}: ${field} must contain text`);
      assert.ok(day.schedule?.length && Array.isArray(options.alternativeIds) && options.alternativeIds.length, `${label}: reference a main schedule and alternatives`);
      assert.equal(new Set(options.alternativeIds).size, options.alternativeIds.length, `${label}: do not repeat alternatives`);
      for (const id of options.alternativeIds) assert.ok(alternativeIds.has(id), `${label}: unknown alternative ${id}`);
      if (options.notes !== undefined) assert.ok(Array.isArray(options.notes) && options.notes.every(note => typeof note === 'string' && note.trim()), `${label}: add readable comparison notes`);
    }
  }
  if (trip.linkedPlans !== undefined) {
    assert.ok(Array.isArray(trip.linkedPlans), `${folder}: use an array of linked plans`);
    uniqueIds(trip.linkedPlans, `${folder} linked plans`);
    for (const plan of trip.linkedPlans) {
      const label = `${folder}/${plan.id} linked plan`;
      assert.match(plan.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, `${label}: use a stable fragment ID`);
      for (const field of ['title', 'description']) assert.ok(typeof plan[field] === 'string' && plan[field].trim(), `${label}: ${field} must contain text`);
      assert.ok(Array.isArray(plan.notes) && plan.notes.length && plan.notes.every(note => typeof note === 'string' && note.trim()), `${label}: add readable scope and decision notes`);
      assert.ok(Array.isArray(plan.days) && plan.days.length >= 2, `${label}: reference at least two itinerary dates`);
      let previousDate;
      for (const reference of plan.days) {
        assert.ok(reference && typeof reference === 'object' && !Array.isArray(reference), `${label}: use dated alternative references`);
        const date = calendarDate(reference.date, `${label} day`);
        assert.ok(dates.has(date), `${label}: unknown itinerary day ${date}`);
        assert.ok(previousDate === undefined || date > previousDate, `${label}: dates must be distinct and strictly ordered`);
        assert.match(reference.alternativeId, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, `${label}/${date}: use a stable alternative ID`);
        const day = trip.days.find(item => item.date === date);
        assert.ok(day.alternatives?.some(alternative => alternative.id === reference.alternativeId), `${label}/${date}: unknown alternative ${reference.alternativeId}`);
        previousDate = date;
      }
      if (plan.sourceIds !== undefined) assert.ok(Array.isArray(plan.sourceIds), `${label}: use an array of source IDs`);
      checkSources(plan.sourceIds, label);
    }
  }
  for (const photo of trip.gallery ?? []) {
    checkLocalName(photo.localName, `${folder}/${photo.id} photo`);
    assert.match(photo.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, `${folder}/${photo.id}: use a gallery fragment ID`);
    publicFile(photo.image, `${folder}/${photo.id}`);
    assert.ok(imageCredits.has(photo.image), `${folder}/${photo.id}: add image credit metadata`);
    assert.ok(photo.title && photo.alt, `${folder}/${photo.id}: add a photo title and description`);
    if (photo.dayDate) {
      calendarDate(photo.dayDate, `${folder}/${photo.id} day`);
      assert.ok(dates.has(photo.dayDate), `${folder}/${photo.id}: unknown itinerary day`);
    }
    if (photo.alternativeId) {
      const day = trip.days.find(item => item.date === photo.dayDate);
      assert.ok(day?.alternatives?.some(item => item.id === photo.alternativeId), `${folder}/${photo.id}: unknown day alternative`);
      assert.equal(photo.optional, true, `${folder}/${photo.id}: label an alternative photo as optional`);
    }
  }
  for (const sight of trip.sights ?? []) {
    checkLocalName(sight.localName, `${folder}/${sight.id} sight`);
    assert.ok(sight.name && sight.introduction && sight.photoIds.length, `${folder}/${sight.id}: add a sight introduction and photos`);
    for (const id of sight.photoIds) assert.ok(photos.has(id), `${folder}/${sight.id}: unknown gallery photo ${id}`);
    checkSources(sight.sourceIds, `${folder}/${sight.id} introduction`);
  }
  if (trip.stampGuide) {
    assert.ok(trip.stampGuide.title && trip.stampGuide.sections.length, `${folder}: name the stamp guide and add its sections`);
    for (const section of trip.stampGuide.sections) {
      assert.ok(section.title && section.points.length, `${folder}: complete each stamp-guide section`);
      checkSources(section.sourceIds, `${folder} stamp guide`);
    }
  }
  for (const stay of trip.stays ?? []) {
    if (stay.brandId !== undefined) assert.ok(brandIds.has(stay.brandId), `${folder}/${stay.id}: unknown property brand ${stay.brandId}`);
    for (const period of stay.checkIns) {
      const checkIn = calendarDate(period.checkIn, `${folder}/${stay.id} check-in`);
      const checkOut = calendarDate(period.checkOut, `${folder}/${stay.id} check-out`);
      assert.ok(checkOut > checkIn, `${folder}/${stay.id}: check-out must follow check-in`);
      if (period.cost) {
        assert.match(period.cost.currency, /^[A-Z]{3}$/, `${folder}/${stay.id}/${checkIn}: use an ISO cost currency`);
        assert.ok(Number.isFinite(period.cost.amount) && period.cost.amount >= 0, `${folder}/${stay.id}/${checkIn}: invalid booking amount`);
        paymentStatus(period.cost.paymentStatus, `${folder}/${stay.id}/${checkIn}`);
        for (const extra of period.cost.estimatedAdditional ?? []) {
          assert.ok(typeof extra.label === 'string' && extra.label.trim(), `${folder}/${stay.id}/${checkIn}: label the additional charge`);
          assert.ok(Number.isFinite(extra.amount) && extra.amount >= 0, `${folder}/${stay.id}/${checkIn}: invalid additional charge`);
          assert.ok(extra.kind === undefined || ['accommodation-tax', 'other'].includes(extra.kind), `${folder}/${stay.id}/${checkIn}: invalid additional-charge kind`);
          if (extra.quantity) {
            const { perPersonPerNight, people, nights } = extra.quantity;
            assert.ok(Number.isFinite(perPersonPerNight) && perPersonPerNight >= 0 && Number.isInteger(people) && people > 0 && Number.isInteger(nights) && nights > 0, `${folder}/${stay.id}/${checkIn}: invalid additional-charge calculation`);
            assert.ok(Math.abs(perPersonPerNight * people * nights - extra.amount) < 0.01, `${folder}/${stay.id}/${checkIn}: additional charge disagrees with its calculation`);
          }
        }
        checkSources(period.cost.sourceIds, `${folder}/${stay.id}/${checkIn} cost`);
      }
    }
  }
  for (const item of trip.checklist ?? []) {
    assert.ok(item.kind === undefined || ['todo', 'check'].includes(item.kind), `${folder}/${item.id}: checklist kind must be todo or check`);
    assert.ok(item.priority === undefined || item.priority === 'high', `${folder}/${item.id}: checklist priority must be high or omitted`);
    if (item.priorityReason !== undefined) assert.ok(item.priority === 'high' && typeof item.priorityReason === 'string' && item.priorityReason.trim(), `${folder}/${item.id}: priority reasons belong to important items`);
    if (item.timing) {
      const timing = item.timing;
      assert.ok(['asap', 'reservation-opens', 'deadline', 'trip-date'].includes(timing.kind), `${folder}/${item.id}: invalid checklist timing kind`);
      if (timing.kind === 'reservation-opens') {
        assert.ok(Array.isArray(timing.bookingWindowIds) && timing.bookingWindowIds.length > 0, `${folder}/${item.id}: reference at least one reservation opening`);
        assert.equal(new Set(timing.bookingWindowIds).size, timing.bookingWindowIds.length, `${folder}/${item.id}: duplicate reservation-opening reference`);
        for (const id of timing.bookingWindowIds) assert.ok(bookingWindowIds.has(id), `${folder}/${item.id}: unknown reservation opening ${id}`);
      }
      if (timing.kind === 'deadline' || timing.kind === 'trip-date') {
        const date = calendarDate(timing.date, `${folder}/${item.id} checklist date`);
        if (timing.kind === 'trip-date') assert.ok(date >= start && date <= end, `${folder}/${item.id}: related checklist date is outside the trip`);
      }
    }
    checkSources(item.sourceIds, `${folder}/${item.id}`);
  }
  for (const flight of trip.flights ?? []) {
    for (const id of [flight.brandId, flight.operatedByBrandId].filter(Boolean)) assert.ok(brandIds.has(id), `${folder}/${flight.id}: unknown airline brand ${id}`);
    assert.ok(flight.flightNumber, `${folder}/${flight.id}: add the flight number`);
    assert.ok(['booked', 'planned'].includes(flight.status), `${folder}/${flight.id}: invalid flight status`);
    for (const direction of ['departure', 'arrival']) {
      const endpoint = flight[direction];
      assert.match(endpoint.airportCode, /^[A-Z]{3}$/, `${folder}/${flight.id}: use a three-letter airport code`);
      assert.ok(endpoint.city, `${folder}/${flight.id}: add the airport city`);
      calendarDate(endpoint.date, `${folder}/${flight.id} ${direction}`);
      clockTime(endpoint.time, `${folder}/${flight.id} ${direction}`);
    }
    checkSources(flight.sourceIds, `${folder}/${flight.id}`);
  }
  for (const option of trip.ticketOptions ?? []) {
    const validFrom = calendarDate(option.validFrom, `${folder}/${option.id} validity start`);
    const validThrough = calendarDate(option.validThrough, `${folder}/${option.id} validity end`);
    assert.ok(validThrough >= validFrom, `${folder}/${option.id}: ticket validity ends before it starts`);
    assert.match(option.currency, /^[A-Z]{3}$/, `${folder}/${option.id}: use an ISO currency code`);
    assert.ok(option.purchaseStatus === undefined || option.purchaseStatus === 'purchased', `${folder}/${option.id}: only explicit purchases use a status`);
    paymentStatus(option.paymentStatus, `${folder}/${option.id}`);
    if (option.paymentStatus === 'paid') assert.equal(option.purchaseStatus, 'purchased', `${folder}/${option.id}: paid tickets need a recorded purchase`);
    for (const amount of [option.price, ...(option.estimatedTotal === undefined ? [] : [option.estimatedTotal])]) assert.ok(Number.isFinite(amount) && amount >= 0, `${folder}/${option.id}: invalid ticket price`);
    for (const ticket of option.addOnTickets ?? []) {
      assert.ok(typeof ticket.label === 'string' && ticket.label.trim(), `${folder}/${option.id}: label each add-on ticket`);
      assert.ok(Number.isFinite(ticket.price) && ticket.price >= 0, `${folder}/${option.id}: invalid add-on ticket price`);
    }
    if (option.addOnTickets && option.estimatedTotal !== undefined) {
      const estimate = option.price + option.addOnTickets.reduce((total, ticket) => total + ticket.price, 0);
      assert.ok(Math.abs(estimate - option.estimatedTotal) < 0.01, `${folder}/${option.id}: add-on ticket breakdown disagrees with estimated total`);
    }
    checkSources(option.sourceIds, `${folder}/${option.id}`);
  }
  if (trip.transport !== undefined) {
    const plan = trip.transport;
    assert.match(plan.currency, /^[A-Z]{3}$/, `${folder}: use an ISO transport currency`);
    const legIds = uniqueIds(plan.legs, `${folder} transport legs`);
    uniqueIds(plan.budgetItems, `${folder} transport budget items`);
    for (const leg of plan.legs) {
      const label = `${folder}/${leg.id} transport`;
      const date = calendarDate(leg.date, `${label} date`);
      assert.ok(date >= start && date <= end, `${label}: date is outside the trip`);
      for (const field of ['route', 'service']) assert.ok(typeof leg[field] === 'string' && leg[field].trim(), `${label}: add ${field}`);
      assert.ok(['pass', 'additional', 'mixed'].includes(leg.coverage), `${label}: invalid coverage`);
      if (leg.coverage === 'pass') assert.equal(leg.fare, undefined, `${label}: included fares must not be added again`);
      if (leg.fare !== undefined) assert.ok(Number.isFinite(leg.fare) && leg.fare >= 0, `${label}: invalid additional fare`);
      if (leg.regularFare !== undefined) {
        assert.ok(leg.fare !== undefined && Number.isFinite(leg.regularFare) && leg.regularFare >= leg.fare, `${label}: invalid regular fare`);
        assert.ok(typeof leg.fareNote === 'string' && leg.fareNote.trim(), `${label}: explain discount conditions`);
      }
      if (leg.coverage === 'mixed') assert.ok(typeof leg.fareNote === 'string' && leg.fareNote.trim(), `${label}: explain mixed coverage`);
      if (leg.time !== undefined) assert.ok(typeof leg.time === 'string' && leg.time.trim(), `${label}: add reference time text`);
      assert.ok(leg.reservationRequired === undefined || leg.reservationRequired === true, `${label}: reservation requirement must be true or omitted`);
      assert.ok(leg.reservationKind === undefined || ['seat', 'time-slot'].includes(leg.reservationKind), `${label}: reservation kind must be seat or time-slot`);
      assert.ok(leg.reservationStatus === undefined || leg.reservationStatus === 'booked', `${label}: only explicit reservation confirmations use a status`);
      if (leg.reservationNote !== undefined) assert.ok(typeof leg.reservationNote === 'string' && leg.reservationNote.trim(), `${label}: add reservation detail`);
      checkSources(leg.sourceIds, label);
    }
    const countedLegs = new Set();
    const countedOptions = new Set();
    for (const item of plan.budgetItems) {
      const label = `${folder}/${item.id} transport budget`;
      assert.ok(typeof item.label === 'string' && item.label.trim(), `${label}: add a label`);
      const hasOption = item.ticketOptionId !== undefined;
      const hasLegs = item.legIds !== undefined;
      assert.notEqual(hasOption, hasLegs, `${label}: reference either a ticket option or leg fares`);
      if (hasOption) {
        const option = (trip.ticketOptions ?? []).find(option => option.id === item.ticketOptionId);
        assert.ok(option && option.currency === plan.currency, `${label}: unknown option or currency mismatch`);
        assert.ok(!countedOptions.has(item.ticketOptionId), `${label}: ticket option counted twice`);
        countedOptions.add(item.ticketOptionId);
      } else {
        assert.ok(Array.isArray(item.legIds) && item.legIds.length > 0, `${label}: reference priced legs`);
        for (const id of item.legIds) {
          assert.ok(legIds.has(id), `${label}: unknown leg ${id}`);
          const leg = plan.legs.find(leg => leg.id === id);
          assert.ok(leg.fare !== undefined && leg.coverage !== 'pass', `${label}: leg must have an additional fare`);
          assert.ok(!countedLegs.has(id), `${label}: leg fare counted twice`);
          countedLegs.add(id);
        }
      }
    }
    assert.ok(Array.isArray(plan.budgetNotes) && plan.budgetNotes.every(note => typeof note === 'string' && note.trim()), `${folder}: add transport budget conditions and scope`);
    for (const note of plan.paymentNotes ?? []) {
      assert.ok(typeof note.title === 'string' && note.title.trim() && typeof note.detail === 'string' && note.detail.trim(), `${folder}: add payment guidance`);
      checkSources(note.sourceIds, `${folder} transport payment`);
    }
    checkSources(plan.sourceIds, `${folder} transport`);
  }
  if (trip.budget !== undefined) {
    const plan = trip.budget;
    assert.match(plan.currency, /^[A-Z]{3}$/, `${folder}: use an ISO trip-budget currency`);
    assert.ok(Number.isInteger(trip.travelers) && trip.travelers > 0, `${folder}: a party budget needs the traveler count`);
    uniqueIds(plan.allowances, `${folder} budget allowances`);
    const mealReferences = new Set();
    for (const item of plan.allowances) {
      const label = `${folder}/${item.id} budget allowance`;
      assert.ok(typeof item.label === 'string' && item.label.trim(), `${label}: add a label`);
      costRange(item.minimum, item.maximum, label);
      if (item.date !== undefined) {
        const date = calendarDate(item.date, `${label} date`);
        assert.ok(date >= start && date <= end, `${label}: date is outside the trip`);
        assert.ok(trip.days.some(day => day.date === date && day.dining?.length), `${label}: date must have meal guidance`);
      }
      if (item.optionId !== undefined) {
        assert.ok(item.date && diningOptions.has(item.optionId), `${label}: reference a dated meal option`);
        const choices = trip.days.find(day => day.date === item.date)?.dining?.flatMap(meal => meal.choices) ?? [];
        const choice = choices.find(choice => choice.optionId === item.optionId);
        assert.ok(choice && choice.reservationStatus !== 'booked' && !choice.requiresItineraryChange, `${label}: allowance must reference an unbooked current-route meal`);
        const reference = `${item.date}/${item.optionId}`;
        assert.ok(!mealReferences.has(reference), `${label}: meal allowance counted twice`);
        mealReferences.add(reference);
      }
    }
    if (plan.suggestedReserve !== undefined) costRange(plan.suggestedReserve.minimum, plan.suggestedReserve.maximum, `${folder} suggested reserve`);
    assert.ok(Array.isArray(plan.notes) && plan.notes.length > 0 && plan.notes.every(note => typeof note === 'string' && note.trim()), `${folder}: explain trip-budget scope and conditions`);
    if (trip.transport) assert.equal(trip.transport.currency, plan.currency, `${folder}: transport and trip budget currencies must match`);
    for (const stay of trip.stays ?? []) for (const segment of stay.checkIns) {
      if (segment.cost) assert.equal(segment.cost.currency, plan.currency, `${folder}/${stay.id}: keep trip-budget currencies separate`);
    }
    for (const day of trip.days) for (const meal of day.dining ?? []) for (const choice of meal.choices) {
      if (choice.cost) assert.equal(choice.cost.currency, plan.currency, `${folder}/${day.date}/${choice.optionId}: keep trip-budget currencies separate`);
    }
  }
  for (const window of trip.bookingWindows ?? []) {
    const travelDate = calendarDate(window.travelDate, `${folder}/${window.id} travel date`);
    assert.ok(travelDate >= start && travelDate <= end, `${folder}/${window.id}: booking travel date is outside the trip`);
    assert.match(window.opensAt, /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?(?:Z|[+-]\d{2}:\d{2})$/, `${folder}/${window.id}: opening time needs an explicit timezone offset`);
    calendarDate(window.opensAt.slice(0, 10), `${folder}/${window.id} opening date`);
    assert.ok(Number.isFinite(Date.parse(window.opensAt)), `${folder}/${window.id}: invalid opening timestamp`);
    new Intl.DateTimeFormat('en', { timeZone: window.timeZone }).format(new Date(window.opensAt));
    checkSources(window.sourceIds, `${folder}/${window.id}`);
  }
  dated++;
}

console.log(`Content checked: ${dated} dated trip${dated === 1 ? '' : 's'}, ${placeholders} placeholder${placeholders === 1 ? '' : 's'}.`);
