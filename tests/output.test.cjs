const assert = require('node:assert/strict');
const test = require('node:test');
require('../core.js');
const { compareOutput, checkOutput } = globalThis.PracticeCore;

test('equal output, including Windows newlines and incidental spaces', () => {
  assert.deepEqual(compareOutput(' A \r\n B \r\n', 'A\nB'), {ok:true});
  assert.equal(checkOutput('', ' '), true);
});
test('reports the first different line without revealing the expected result', () => {
  assert.deepEqual(compareOutput('A\nX\nY', 'A\nB\nC'), {ok:false,line:2,kind:'different'});
});
test('distinguishes missing and extra lines, including empty submissions', () => {
  assert.deepEqual(compareOutput('', 'A'), {ok:false,line:1,kind:'missing'});
  assert.deepEqual(compareOutput('A', 'A\nB'), {ok:false,line:2,kind:'missing'});
  assert.deepEqual(compareOutput('A\nB', 'A'), {ok:false,line:2,kind:'extra'});
});
test('preserves significant internal blank lines and case', () => {
  assert.equal(checkOutput('A\n\nB', 'A\nB'), false);
  assert.equal(checkOutput('a', 'A'), false);
});
