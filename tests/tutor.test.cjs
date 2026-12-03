const assert = require('node:assert/strict');
const test = require('node:test');
test('the tutor has four independent beginner tracks and a complete lesson structure', async () => {
  const { tracks } = await import('../tutor/lessons.mjs');
  assert.deepEqual(tracks.map(track => track.id), ['linux','python','cpp','html']);
  for (const track of tracks) {
    assert.equal(track.lessons.length, 4);
    for (const lesson of track.lessons) {
      for (const field of ['title','goal','explain','example','question','task','criteria']) assert.ok(lesson[field]?.trim(), field);
      assert.ok(lesson.minutes >= 5 && lesson.minutes <= 20);
      assert.equal(lesson.answers.length, 3);
      assert.equal(new Set(lesson.answers.map(([answer]) => answer)).size, 3);
      assert.ok(lesson.answers.every(([answer,feedback]) => answer.trim() && feedback.trim()));
      assert.ok(lesson.steps.length >= 2 && lesson.hints.length === 2);
    }
  }
});
