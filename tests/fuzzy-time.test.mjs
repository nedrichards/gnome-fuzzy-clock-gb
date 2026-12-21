import test from 'node:test';
import assert from 'node:assert/strict';
import {createPanelFormatter} from '../fuzzyTime.js';

function buildPanelLabel(date, options) {
    return createPanelFormatter(options)(date);
}

test('fuzzy words preserve the British phrasing across hour boundaries', () => {
    const format = createPanelFormatter({showDate: false});
    const fuzzyWords = (hour, minute) => format(new Date(2026, 3, 23, hour, minute));

    assert.equal(fuzzyWords(0, 0), 'Midnight');
    assert.equal(fuzzyWords(0, 3), 'Five Past Midnight');
    assert.equal(fuzzyWords(0, 8), 'Ten Past Midnight');
    assert.equal(fuzzyWords(0, 13), 'Quarter Past Midnight');
    assert.equal(fuzzyWords(0, 28), 'Half Midnight');
    assert.equal(fuzzyWords(0, 33), 'Twenty-five To One');
    assert.equal(fuzzyWords(0, 43), 'Quarter To One');
    assert.equal(fuzzyWords(0, 58), 'One O\'Clock');
    assert.equal(fuzzyWords(11, 58), 'Noon');
    assert.equal(fuzzyWords(12, 58), 'One O\'Clock');
    assert.equal(fuzzyWords(23, 58), 'Midnight');
});

test('buildPanelLabel places the fuzzy time before the date', () => {
    const date = new Date('2026-04-23T12:33:00');

    assert.equal(buildPanelLabel(date, {showDate: false, showWeekday: false}), 'Twenty-five To One');
    assert.equal(buildPanelLabel(date, {showDate: false, showWeekday: true}), 'Twenty-five To One on Thursday');
    assert.equal(buildPanelLabel(date, {showDate: true, showWeekday: false}), 'Twenty-five To One on 23 April');
    assert.equal(buildPanelLabel(date, {showDate: true, showWeekday: true}), 'Twenty-five To One on Thursday 23 April');
    assert.equal(buildPanelLabel(date, {showDate: true, showWeekday: true, locale: 'en-US'}), 'Twenty-five To One on Thursday, April 23');
});

test('buildPanelLabel keeps weekday-only output clean', () => {
    const date = new Date('2026-04-23T18:30:00');

    assert.equal(buildPanelLabel(date, {showDate: false, showWeekday: true, locale: 'en-GB'}), 'Half Six on Thursday');
    assert.equal(buildPanelLabel(date, {showDate: false, showWeekday: false, locale: 'en-GB'}), 'Half Six');
});

test('buildPanelLabel rolls the date forward when fuzzy time crosses midnight', () => {
    const late = new Date('2026-04-23T23:58:00');
    const early = new Date('2026-04-24T00:03:00');

    assert.equal(buildPanelLabel(late, {showDate: true, showWeekday: false}), 'Midnight on 24 April');
    assert.equal(buildPanelLabel(late, {showDate: true, showWeekday: true}), 'Midnight on Friday 24 April');
    assert.equal(buildPanelLabel(early, {showDate: true, showWeekday: true, locale: 'en-GB'}), 'Five Past Midnight on Friday 24 April');
});

test('all twelve phrases change at the nearest five minutes', () => {
    const format = createPanelFormatter({showDate: false});
    const phrases = [
        "Eleven O'Clock", 'Five Past Eleven', 'Ten Past Eleven',
        'Quarter Past Eleven', 'Twenty Past Eleven', 'Twenty-five Past Eleven',
        'Half Eleven', 'Twenty-five To Twelve', 'Twenty To Twelve',
        'Quarter To Twelve', 'Ten To Twelve', 'Five To Twelve', 'Noon',
    ];
    for (let minute = 0; minute < 60; minute++) {
        const date = new Date(2026, 3, 23, 11, minute);
        assert.equal(format(date), phrases[Math.floor((minute + 2) / 5)]);
    }
});

test('seconds, midnight and date jumps reuse only the correct date suffix', t => {
    const formatter = t.mock.method(Intl, 'DateTimeFormat');
    const format = createPanelFormatter({showWeekday: true});
    for (let second = 0; second < 60; second++) {
        const date = new Date(2026, 11, 31, 23, 57, second);
        assert.equal(format(date), 'Five To Midnight on Thursday 31 December');
    }
    assert.equal(formatter.mock.callCount(), 1);
    assert.equal(format(new Date(2026, 11, 31, 23, 58)), 'Midnight on Friday 1 January');
    assert.equal(format(new Date(2027, 0, 1, 0, 0)), 'Midnight on Friday 1 January');
    assert.equal(format(new Date(2027, 0, 1, 12, 0)), 'Noon on Friday 1 January');
    assert.equal(formatter.mock.callCount(), 2);
    assert.equal(format(new Date(2026, 11, 31, 12, 0)), 'Noon on Thursday 31 December');
    assert.equal(formatter.mock.callCount(), 3);
});

test('the clock follows local time across both UK daylight saving changes', t => {
    const previousZone = process.env.TZ;
    t.after(() => {
        if (previousZone === undefined)
            delete process.env.TZ;
        else
            process.env.TZ = previousZone;
    });
    process.env.TZ = 'Europe/London';
    const format = createPanelFormatter();
    assert.equal(format(new Date('2026-03-29T00:55Z')), 'Five To One on 29 March');
    assert.equal(format(new Date('2026-03-29T01:00Z')), "Two O'Clock on 29 March");
    assert.equal(format(new Date('2026-10-25T00:55Z')), 'Five To Two on 25 October');
    assert.equal(format(new Date('2026-10-25T01:00Z')), "One O'Clock on 25 October");
});
