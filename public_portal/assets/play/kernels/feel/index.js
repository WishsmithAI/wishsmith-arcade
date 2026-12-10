// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
import { FEEL_SPEC_G01 } from './g01_feel.js';
import { FEEL_SPEC_G02 } from './g02_feel.js';
import { FEEL_SPEC_G03 } from './g03_feel.js';
import { FEEL_SPEC_G04 } from './g04_feel.js';
import { FEEL_SPEC_G05 } from './g05_feel.js';
import { FEEL_SPEC_G06 } from './g06_feel.js';
import { FEEL_SPEC_G07 } from './g07_feel.js';
import { FEEL_SPEC_G08 } from './g08_feel.js';
import { FEEL_SPEC_G09 } from './g09_feel.js';
import { FEEL_SPEC_G10 } from './g10_feel.js';
import { FEEL_SPEC_G11 } from './g11_feel.js';
import { FEEL_SPEC_G12 } from './g12_feel.js';
import { FEEL_SPEC_G13 } from './g13_feel.js';
import { FEEL_SPEC_G14 } from './g14_feel.js';
import { FEEL_SPEC_G15 } from './g15_feel.js';
import { FEEL_SPEC_G16 } from './g16_feel.js';
import { FEEL_SPEC_G17 } from './g17_feel.js';
import { FEEL_SPEC_G18 } from './g18_feel.js';
import { FEEL_SPEC_G19 } from './g19_feel.js';
import { FEEL_SPEC_G20 } from './g20_feel.js';
export const CHRONO_FEEL_SPECS_20 = Object.freeze({
  G01: FEEL_SPEC_G01,
  G02: FEEL_SPEC_G02,
  G03: FEEL_SPEC_G03,
  G04: FEEL_SPEC_G04,
  G05: FEEL_SPEC_G05,
  G06: FEEL_SPEC_G06,
  G07: FEEL_SPEC_G07,
  G08: FEEL_SPEC_G08,
  G09: FEEL_SPEC_G09,
  G10: FEEL_SPEC_G10,
  G11: FEEL_SPEC_G11,
  G12: FEEL_SPEC_G12,
  G13: FEEL_SPEC_G13,
  G14: FEEL_SPEC_G14,
  G15: FEEL_SPEC_G15,
  G16: FEEL_SPEC_G16,
  G17: FEEL_SPEC_G17,
  G18: FEEL_SPEC_G18,
  G19: FEEL_SPEC_G19,
  G20: FEEL_SPEC_G20
});
export function getChronoFeelSpec(genreId) { return CHRONO_FEEL_SPECS_20[genreId] || CHRONO_FEEL_SPECS_20.G01; }
