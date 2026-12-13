'use strict';
// System bets: a "k/n" system plays every combination of k selections out of n as a
// separate accumulator line. The stake is split equally over the lines.

const MAX_SELECTIONS = 12;
const MAX_LINES = 1000;

const money = n => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

function combinationCount(n, k) {
  if (k < 0 || k > n) return 0;
  let c = 1;
  for (let i = 1; i <= k; i++) c = c * (n - k + i) / i;
  return Math.round(c);
}

function* combinations(n, k) {
  const idx = Array.from({ length: k }, (_, i) => i);
  while (true) {
    yield idx.slice();
    let i = k - 1;
    while (i >= 0 && idx[i] === n - k + i) i--;
    if (i < 0) return;
    idx[i]++;
    for (let j = i + 1; j < k; j++) idx[j] = idx[j - 1] + 1;
  }
}

// Throws a player-facing message when the system cannot be played.
function validate(size, count) {
  const k = Number(size), n = Number(count);
  if (!Number.isInteger(k)) throw Error('Sistem i pavlefshëm.');
  if (n < 3) throw Error('Sistemi kërkon të paktën 3 ndeshje.');
  if (n > MAX_SELECTIONS) throw Error('Sistemi lejon deri në ' + MAX_SELECTIONS + ' ndeshje.');
  if (k < 2 || k >= n) throw Error('Zgjidh një sistem nga 2/' + n + ' deri në ' + (n - 1) + '/' + n + '.');
  const lines = combinationCount(n, k);
  if (lines > MAX_LINES) throw Error('Sistemi ka shumë kombinime.');
  return { size: k, count: n, lines };
}

// Sum over all lines of stakePerLine × product of the line's factors.
function lineReturn(factors, size, stake) {
  const { lines } = validate(size, factors.length);
  const perLine = Number(stake) / lines;
  let total = 0;
  for (const combo of combinations(factors.length, size)) {
    total += perLine * combo.reduce((p, i) => p * Number(factors[i]), 1);
  }
  return { lines, perLine, total };
}

// Potential win when every selection wins at its odd.
function potential(odds, size, stake) {
  const { lines, perLine, total } = lineReturn(odds, size, stake);
  return { lines, stakePerLine: money(perLine), potentialWin: money(total), totalOdds: money(total / Number(stake)) };
}

// Settlement from each selection's factor (odd when won, 1 when void, 0 when lost,
// halves for half results). Returns null while the outcome is still open.
function settle(results, size, stake) {
  const n = results.length;
  const lost = results.filter(r => r && r.status === 'lost').length;
  if (lost > n - size) return { status: 'lost', payout: 0 };
  if (!results.every(Boolean)) return null;
  const payout = money(lineReturn(results.map(r => Number(r.factor)), size, stake).total);
  if (results.every(r => r.status === 'void')) return { status: 'void', payout: money(stake) };
  return { status: payout > 0 ? 'won' : 'lost', payout };
}

module.exports = { MAX_SELECTIONS, MAX_LINES, combinationCount, combinations, validate, potential, settle };
