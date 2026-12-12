import type { Trip } from '../data/types';
import { readPrivateRecapSource } from './private-recap-source.mjs';

const publicRecaps = import.meta.glob<unknown>('../../itineraries/*/recap.public.json', {
  eager: true,
  import: 'default',
});

type RecapParagraph = string | (string | { label: string; mapQuery: string })[];

export interface TripRecapDay {
  date: string;
  title: string;
  paragraphs: RecapParagraph[];
  stops: { name: string; placeId?: string }[];
  notes?: { label: string; text: string }[];
}

export interface TripRecap {
  visibility: 'public' | 'private';
  state: 'draft' | 'ready';
  days: TripRecapDay[];
}

type RecapTrip = Pick<Trip, 'slug' | 'startDate' | 'endDate' | 'places'>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isRecapParagraph(value: unknown): value is RecapParagraph {
  if (isText(value)) return true;
  return Array.isArray(value) && value.length > 0 && value.every(part =>
    isText(part) || (isRecord(part) && isText(part.label) && isText(part.mapQuery)),
  );
}

function isCalendarDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/** Load the approved snapshot unless the server explicitly opted into local content. */
export function readTripRecap(trip: RecapTrip): TripRecap | undefined {
  const privateSource = readPrivateRecapSource(trip.slug);
  const visibility = privateSource === undefined ? 'public' : 'private';
  const invalid: (property: string, constraint: string) => never = (property, constraint) => {
    throw new Error(`Invalid ${visibility} recap for "${trip.slug}" (${property}): ${constraint}.`);
  };

  let data: unknown;
  if (privateSource === undefined) {
    data = publicRecaps[`../../itineraries/${trip.slug}/recap.public.json`];
    if (data === undefined) return undefined;
  } else {
    try {
      data = JSON.parse(privateSource);
    } catch {
      invalid('file', 'expected valid JSON');
    }
  }
  if (!isRecord(data)) invalid('file', 'expected an object');
  const { state, days: rawDays } = data;
  if (state !== 'draft' && state !== 'ready') invalid('state', 'expected draft or ready');
  if (!Array.isArray(rawDays) || rawDays.length === 0) invalid('days', 'expected at least one day');

  const placeIds = new Set((trip.places ?? []).map(place => place.id));
  let previousDate: string | undefined;
  const days = rawDays.map((day: unknown, index: number): TripRecapDay => {
    const key = `days[${index}]`;
    if (!isRecord(day)) invalid(key, 'expected a day object');
    const { date, title, paragraphs, stops: rawStops, notes: rawNotes } = day;
    if (!isCalendarDate(date) || date < trip.startDate || date > trip.endDate) {
      invalid(`${key}.date`, 'expected a calendar date in the trip range');
    }
    if (previousDate !== undefined && date <= previousDate) {
      invalid(`${key}.date`, 'expected unique dates in ascending order');
    }
    previousDate = date;
    if (!isText(title)) invalid(`${key}.title`, 'expected nonempty text');
    if (!Array.isArray(paragraphs) || paragraphs.length === 0 || !paragraphs.every(isRecapParagraph)) {
      invalid(`${key}.paragraphs`, 'expected text paragraphs with optional labeled map queries');
    }
    if (!Array.isArray(rawStops)) invalid(`${key}.stops`, 'expected a list of stops');
    const stops = rawStops.map((stop: unknown, stopIndex: number): TripRecapDay['stops'][number] => {
      const stopKey = `${key}.stops[${stopIndex}]`;
      if (!isRecord(stop) || !isText(stop.name)) invalid(`${stopKey}.name`, 'expected nonempty text');
      const { name, placeId } = stop;
      if (placeId === undefined) return { name };
      if (typeof placeId !== 'string' || !placeIds.has(placeId)) {
        invalid(`${stopKey}.placeId`, 'expected an existing trip place ID');
      }
      return { name, placeId };
    });

    const result: TripRecapDay = { date, title, paragraphs, stops };
    if (rawNotes !== undefined) {
      if (!Array.isArray(rawNotes)) invalid(`${key}.notes`, 'expected a list of notes');
      result.notes = rawNotes.map((note: unknown, noteIndex: number) => {
        const noteKey = `${key}.notes[${noteIndex}]`;
        if (!isRecord(note) || !isText(note.label)) invalid(`${noteKey}.label`, 'expected nonempty text');
        if (!isText(note.text)) invalid(`${noteKey}.text`, 'expected nonempty text');
        return { label: note.label, text: note.text };
      });
    }
    return result;
  });

  return { visibility, state, days };
}
