import type { Bucket, Energy } from './types';

export interface ParsedQuickAdd {
  title: string;
  energy?: Energy;
  minutes?: number;
  bucket?: Bucket;
}

const ENERGY_WORDS: Record<string, Energy> = {
  '!low': 'low',
  '!l': 'low',
  '!easy': 'low',
  '!med': 'medium',
  '!medium': 'medium',
  '!m': 'medium',
  '!steady': 'medium',
  '!high': 'high',
  '!h': 'high',
  '!hard': 'high',
};

const BUCKET_WORDS: Record<string, Bucket> = {
  '#today': 'today',
  '#later': 'later',
  '#inbox': 'inbox',
};

/**
 * Turns "email Sam about rent !low 10m #today" into a title and tags.
 * Tokens that are not tags stay in the title untouched.
 */
export function parseQuickAdd(input: string): ParsedQuickAdd {
  const result: ParsedQuickAdd = { title: '' };
  const kept: string[] = [];
  for (const raw of input.trim().split(/\s+/)) {
    if (!raw) continue;
    const token = raw.toLowerCase();
    if (ENERGY_WORDS[token] && !result.energy) {
      result.energy = ENERGY_WORDS[token];
      continue;
    }
    if (BUCKET_WORDS[token] && !result.bucket) {
      result.bucket = BUCKET_WORDS[token];
      continue;
    }
    const time = /^(\d{1,3})(m|min|mins|h|hr|hrs)$/.exec(token);
    if (time && result.minutes === undefined) {
      const n = Number(time[1]);
      const mins = time[2].startsWith('h') ? n * 60 : n;
      if (mins > 0 && mins <= 600) {
        result.minutes = mins;
        continue;
      }
    }
    kept.push(raw);
  }
  result.title = kept.join(' ').trim();
  return result;
}
