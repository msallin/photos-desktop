/*
 * Photos for Proton
 * Copyright (C) 2026 Akoos <https://akoos.eu>
 *
 * Source:  https://github.com/gitakoos/photos-desktop
 * Website: https://www.photosforproton.eu
 *
 * This file is part of Photos for Proton.
 *
 * Photos for Proton is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License version 3 as
 * published by the Free Software Foundation.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program. If not, see <https://www.gnu.org/licenses/>.
 */

/**
 * The library's uids in timeline order, `size` at a time, leaving out those already in
 * `warmed`. Read lazily, so a uid warmed while the pass is under way (by an earlier pass
 * whose answer lands late) is not asked for again, and a size given as a function is
 * read for each batch as it fills.
 */
export function* unwarmedBatches(
  uids: readonly string[],
  warmed: ReadonlySet<string>,
  size: number | (() => number),
): Generator<string[]> {
  const sizeNow = typeof size === "function" ? size : () => size;
  let batch: string[] = [];
  for (const uid of uids) {
    if (warmed.has(uid)) continue;
    batch.push(uid);
    if (batch.length === sizeNow()) {
      yield batch;
      batch = [];
    }
  }
  if (batch.length > 0) yield batch;
}

/** The warmer's smallest batch, and the one it goes back to whenever a fetch was needed. */
export const WARM_BATCH_MIN = 4;
/** The largest batch it grows to through thumbnails that are all cached already. */
export const WARM_BATCH_MAX = 64;

/**
 * The next batch's size: doubled after a batch that was whole at the first ask, as one
 * already cached is, and back to the smallest after any other, so a stretch that still
 * has to be fetched goes a few thumbnails per call again.
 */
export function nextWarmBatchSize(size: number, wholeAtFirstAsk: boolean): number {
  return wholeAtFirstAsk ? Math.min(size * 2, WARM_BATCH_MAX) : WARM_BATCH_MIN;
}

/**
 * Warms one batch, asking `warm` again while it reports fewer than the whole batch ready
 * (the sidecar fetches only a couple of missing thumbnails per call), and stopping once a
 * call gets no further. True only when the whole batch is ready, which is when the caller
 * may remember it as warm.
 */
export async function warmWholeBatch(
  batch: readonly string[],
  warm: (uids: readonly string[]) => Promise<{ ready: number }>,
  maxAsks = 4,
): Promise<boolean> {
  let ready = -1;
  for (let ask = 0; ask < maxAsks; ask++) {
    const got = await warm(batch);
    if (got.ready >= batch.length) return true;
    if (got.ready <= ready) return false;
    ready = got.ready;
  }
  return false;
}
