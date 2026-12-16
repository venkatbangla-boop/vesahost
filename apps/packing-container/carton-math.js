/**
 * Geometry-only API shared by Packing and Calculator. Inputs are positive outer
 * dimensions and a supported unit, outputs are metres or m³. Invalid input
 * returns NaN; the caller owns validation messages, records and fit decisions.
 */
(function (root) {
  'use strict';
  class VesaCartonMath {
    static #scales = Object.freeze({mm: .001, cm: .01, in: .0254, m: 1});
    static metres(value, unit) {
      return Number.isFinite(value) && value > 0 && Object.hasOwn(this.#scales, unit)
        ? value * this.#scales[unit] : NaN;
    }
    static volume(length, width, height, unit) {
      return this.metres(length, unit) * this.metres(width, unit) * this.metres(height, unit);
    }
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = VesaCartonMath;
  else root.VesaCartonMath = VesaCartonMath;
})(globalThis);
