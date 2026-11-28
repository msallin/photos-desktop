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

import { describe, it, expect, vi } from "vitest";

const asked: { method: string; uids: string[] }[] = [];
vi.mock("./rpc", () => ({
  rpc: vi.fn(async (method: string, p: { uids: string[] }) => {
    asked.push({ method, uids: p.uids });
    return [];
  }),
}));

import { requestDuration } from "./durations";
import { requestMediaType } from "./mediaTypes";

describe("the cells' media types and lengths", () => {
  it("are asked for a hundred at a time", async () => {
    vi.useFakeTimers();
    const uids = Array.from({ length: 150 }, (_, i) => `u${i}`);
    for (const uid of uids) {
      requestMediaType(uid, () => {});
      requestDuration(uid, () => {});
    }
    await vi.advanceTimersByTimeAsync(60);
    vi.useRealTimers();
    const sizes = (method: string) => asked.filter((a) => a.method === method).map((a) => a.uids.length);
    expect(sizes("getMediaTypes")).toEqual([100, 50]);
    expect(sizes("getDurations")).toEqual([100, 50]);
  });
});
