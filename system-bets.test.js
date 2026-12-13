'use strict';
const test = require('node:test');
const assert = require('node:assert');
const sys = require('./system-bets');

test('combination counts and lines', () => {
  assert.equal(sys.combinationCount(3, 2), 3);
  assert.equal(sys.combinationCount(4, 2), 6);
  assert.equal(sys.combinationCount(5, 3), 10);
  assert.equal([...sys.combinations(4, 2)].length, 6);
  assert.equal(JSON.stringify([...sys.combinations(3, 2)]), '[[0,1],[0,2],[1,2]]');
});

test('system sizes are limited to 2..n-1 with at least 3 selections', () => {
  assert.throws(() => sys.validate(2, 2), /të paktën 3/);
  assert.throws(() => sys.validate(1, 4), /2\/4/);
  assert.throws(() => sys.validate(4, 4), /2\/4/);
  assert.throws(() => sys.validate(2, 13), /deri në 12/);
  assert.equal(sys.validate(2, 3).lines, 3);
});

test('potential win sums every line at its share of the stake', () => {
  // 2/3 with odds 2, 3, 4 and stake 3: one euro per line, lines 6 + 8 + 12.
  const p = sys.potential([2, 3, 4], 2, 3);
  assert.equal(p.lines, 3);
  assert.equal(p.stakePerLine, 1);
  assert.equal(p.potentialWin, 26);
  assert.equal(p.totalOdds, 8.67);
});

test('settlement pays the winning lines, waits for open legs and loses early', () => {
  const won = odd => ({ status: 'won', factor: odd }), lost = { status: 'lost', factor: 0 }, voided = { status: 'void', factor: 1 };
  // One loss in a 2/3: only the line of the two winners pays.
  assert.deepEqual(sys.settle([won(2), won(3), lost], 2, 3), { status: 'won', payout: 6 });
  // Two losses in a 2/3: no line can win, even with a leg still open.
  assert.deepEqual(sys.settle([lost, lost, null], 2, 3), { status: 'lost', payout: 0 });
  // One loss and an open leg: still open.
  assert.equal(sys.settle([lost, won(2), null], 2, 3), null);
  // A void leg counts at odd 1 in its lines.
  assert.deepEqual(sys.settle([won(2), won(3), voided], 2, 3), { status: 'won', payout: 11 });
  assert.deepEqual(sys.settle([voided, voided, voided], 2, 3), { status: 'void', payout: 3 });
});
