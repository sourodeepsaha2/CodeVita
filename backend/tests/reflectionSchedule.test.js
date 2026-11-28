const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const {
    nextReviewAt,
    snoozedUntil,
    REVIEW_INTERVAL_DAYS,
    SNOOZE_DAYS,
} = require('../src/utils/reflectionSchedule');

describe('reflectionSchedule', () => {
    describe('nextReviewAt', () => {
        const baseDate = new Date('2026-01-01T10:00:00Z');

        test('calculates correct intervals for each confidence level (1-5)', () => {
            const expectedDays = [1, 2, 4, 7, 14];
            expectedDays.forEach((days, index) => {
                const confidence = index + 1;
                const result = nextReviewAt(confidence, baseDate);
                const diffDays = Math.round((result.getTime() - baseDate.getTime()) / (1000 * 60 * 60 * 24));
                assert.equal(diffDays, days, `Confidence ${confidence} should schedule in ${days} days`);
            });
        });

        test('clamps confidence values below 1 to 1 day', () => {
            const result = nextReviewAt(0, baseDate);
            const diffDays = Math.round((result.getTime() - baseDate.getTime()) / (1000 * 60 * 60 * 24));
            assert.equal(diffDays, 1);
        });

        test('clamps confidence values above 5 to 14 days', () => {
            const result = nextReviewAt(10, baseDate);
            const diffDays = Math.round((result.getTime() - baseDate.getTime()) / (1000 * 60 * 60 * 24));
            assert.equal(diffDays, 14);
        });

        test('defaults to confidence 1 when confidence is undefined or invalid', () => {
            const result = nextReviewAt(undefined, baseDate);
            const diffDays = Math.round((result.getTime() - baseDate.getTime()) / (1000 * 60 * 60 * 24));
            assert.equal(diffDays, 1);
        });
    });

    describe('snoozedUntil', () => {
        const baseDate = new Date('2026-01-01T10:00:00Z');

        test('calculates correct future date for supported snooze intervals (1, 3, 7)', () => {
            SNOOZE_DAYS.forEach((days) => {
                const result = snoozedUntil(days, baseDate);
                const diffDays = Math.round((result.getTime() - baseDate.getTime()) / (1000 * 60 * 60 * 24));
                assert.equal(diffDays, days);
            });
        });

        test('throws RangeError for unsupported snooze periods', () => {
            assert.throws(() => snoozedUntil(2, baseDate), {
                name: 'RangeError',
                message: 'Choose a snooze period of 1, 3, or 7 days.',
            });
            assert.throws(() => snoozedUntil(5, baseDate), {
                name: 'RangeError',
            });
        });
    });
});
