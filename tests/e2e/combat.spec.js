// Damage and blocking rules (applyDamage in public/js/combat.js).
const { test, expect, startFight } = require('./fixtures');

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await startFight(page);
});

// Pedro (p1) faces right, so holding left is holding back.
const hold = (page, held) => page.evaluate(held => {
  Object.keys(keys).forEach(k => { keys[k] = held.includes(k); });
}, held);

test('an unblocked hit takes full damage and stuns', async ({ page }) => {
  const r = await page.evaluate(() => {
    const before = p2.hp;
    applyDamage(p1, p2, 10, 4, 0, false);
    return { lost: before - p2.hp, state: p2.state };
  });
  expect(r).toEqual({ lost: 10, state: 'hurt' });
});

test('holding back blocks a mid attack and takes 18% chip damage', async ({ page }) => {
  await hold(page, ['left']);
  const r = await page.evaluate(() => {
    const before = p1.hp;
    applyDamage(p2, p1, 20, 4, 0, false);
    return { lost: before - p1.hp, state: p1.state };
  });
  expect(r).toEqual({ lost: 4, state: 'block' });
});

test('a low attack hits through a standing block', async ({ page }) => {
  await hold(page, ['left']);
  const lost = await page.evaluate(() => {
    const before = p1.hp;
    applyDamage(p2, p1, 20, 4, 0, false, true);
    return before - p1.hp;
  });
  expect(lost).toBe(20);
});

test('down + back blocks a low attack', async ({ page }) => {
  await hold(page, ['left', 'down']);
  const r = await page.evaluate(() => {
    const before = p1.hp;
    applyDamage(p2, p1, 20, 4, 0, false, true);
    return { lost: before - p1.hp, state: p1.state };
  });
  expect(r).toEqual({ lost: 4, state: 'crouch_block' });
});

test('chip damage never knocks out', async ({ page }) => {
  await hold(page, ['left']);
  const hp = await page.evaluate(() => {
    p1.hp = 2;
    applyDamage(p2, p1, 50, 4, 0, true);
    return p1.hp;
  });
  expect(hp).toBe(1);
});

test('an invulnerable fighter takes no damage', async ({ page }) => {
  const lost = await page.evaluate(() => {
    p2.invuln = 10;
    const before = p2.hp;
    applyDamage(p1, p2, 30, 4, 0, true);
    return before - p2.hp;
  });
  expect(lost).toBe(0);
});

test('a hit that empties the health bar is a K.O. and wins the round', async ({ page }) => {
  const r = await page.evaluate(() => {
    const wins = p1Wins;
    p2.hp = 5;
    applyDamage(p1, p2, 10, 4, 0, true);
    return { hp: p2.hp, state: p2.state, phase, winsGained: p1Wins - wins, announcer: announcerText };
  });
  expect(r).toEqual({ hp: 0, state: 'ko', phase: 'round_end', winsGained: 1, announcer: 'K.O.!!' });
});
