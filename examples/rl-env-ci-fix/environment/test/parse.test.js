import { test } from 'node:test';
import assert from 'node:assert/strict';
import { priceForQuantity, cheapestTier } from '../src/parse.js';

const TIERS = [
  [1, 9.9],
  [100, 7.5],
  [500, 6.0],
];

test('returns the first tier price for a quantity that exceeds the first minimum', () => {
  assert.equal(priceForQuantity(TIERS, 50), 9.9);
});

test('a quantity EQUAL to a tier minimum does NOT qualify for that tier (strict comparison)', () => {
  assert.equal(priceForQuantity(TIERS, 100), 9.9);
});

test('a quantity one above a tier minimum qualifies for that tier', () => {
  assert.equal(priceForQuantity(TIERS, 101), 7.5);
});

test('returns the second tier price mid-range', () => {
  assert.equal(priceForQuantity(TIERS, 300), 7.5);
});

test('a quantity EQUAL to the top tier minimum does NOT qualify for the top tier', () => {
  assert.equal(priceForQuantity(TIERS, 500), 7.5);
});

test('a quantity one above the top tier minimum qualifies for the top tier', () => {
  assert.equal(priceForQuantity(TIERS, 501), 6.0);
});

test('returns null for an empty tier table', () => {
  assert.equal(priceForQuantity([], 10), null);
});

test('returns null for zero or negative quantity', () => {
  assert.equal(priceForQuantity(TIERS, 0), null);
  assert.equal(priceForQuantity(TIERS, -5), null);
});

test('cheapestTier returns the lowest unit price and its minimum', () => {
  assert.deepEqual(cheapestTier(TIERS), [500, 6.0]);
});
