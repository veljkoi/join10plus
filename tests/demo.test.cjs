const test = require('node:test');
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const {resolve} = require('node:path');
const {chromium} = require('playwright');

test('Demo cancels a 12-tile Swipe preview, scores twice and reaches Game over', async t => {
    const browser = await chromium.launch();
    t.after(() => browser.close());
    const page = await browser.newPage({viewport: {width: 375, height: 720}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(pathToFileURL(resolve(__dirname, '../index.html')).href);
    await page.click('#new-game');
    const original = await page.evaluate(() => {
        const key = localStorage.key(0);
        const state = JSON.parse(localStorage.getItem(key));
        state.tiles = [{cell: 'a', color: 1}];
        state.best = 90;
        state.score = 78;
        state.scoreHits = 1;
        localStorage.setItem(key, JSON.stringify(state));
        return localStorage.getItem(key);
    });
    await page.reload();
    await page.evaluate(() => {
        window.turns = [];
        window.previews = [];
        const commit = Game.prototype.commitSlide;
        Game.prototype.commitSlide = function(slide, color) {
            if (!slide.incoming) throw Error('Blocked Demo swipe');
            commit.call(this, slide, color);
            turns.push([this.score, this.gameOver]);
        };
        const preview = Game.prototype.previewBadges;
        Game.prototype.previewBadges = function(slide, active) {
            const changed = slide.previewing !== active;
            preview.call(this, slide, active);
            if (changed) {
                const badge = document.querySelector('.group-badge.scoring');
                if (badge || !active) previews.push([turns.length, badge?.textContent ?? 'cancel']);
            }
        };
    });
    await page.click('#demo-game');
    assert.ok(await page.isVisible('.demo-stat'));
    await page.waitForSelector('#replay', {timeout: 95000});
    const {turns, previews} = await page.evaluate(() => ({turns, previews}));
    assert.deepEqual(errors, []);
    assert.equal(turns.length, 63);
    assert.deepEqual(previews, [[14, '12'], [30, '12'], [30, 'cancel'], [34, '16']]);
    for (const [i, turn] of turns.entries()) {
        assert.deepEqual(turn, [i < 14 ? 0 : i < 34 ? 78 : 214, i === 62]);
    }
    assert.equal(await page.textContent('#score'), '214');
    await page.click('#replay');
    assert.equal(await page.textContent('#score'), '0');
    await page.click('#stop-demo-game');
    assert.equal(await page.textContent('#score'), '78');
    assert.equal(await page.textContent('#best'), '90');
    assert.equal(await page.locator('.tile[data-cell="a"]').count(), 1);
    assert.equal(await page.evaluate(() => localStorage.getItem(localStorage.key(0))), original);
});
