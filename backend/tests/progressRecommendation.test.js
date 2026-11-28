const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const buildNextSession = require('../src/utils/progressRecommendation');

describe('progressRecommendation', () => {
    const mockProblems = [
        { _id: 'prob-1', title: 'Pair Sum', difficulty: 'Easy', tags: 'Array' },
        { _id: 'prob-2', title: 'Max Subarray', difficulty: 'Medium', tags: 'Array' },
        { _id: 'prob-3', title: 'Valid Brackets', difficulty: 'Easy', tags: 'Stack' },
    ];

    test('prioritizes due reflection over weak topics and new problems', () => {
        const next = buildNextSession({
            dueReflection: { problem: 'Pair Sum', _id: 'ref-1' },
            topics: [{ topic: 'Array', retries: 4, problems: 2 }],
            problems: mockProblems,
            solvedIds: [],
        });
        assert.equal(next.kind, 'due-review');
        assert.equal(next.problem, 'Pair Sum');
        assert.equal(next.action, 'Open due reflection');
    });

    test('recommends unsolved problem in a weak topic when no due reflection exists', () => {
        const next = buildNextSession({
            dueReflection: null,
            topics: [{ topic: 'Stack', retries: 3, problems: 1 }],
            problems: mockProblems,
            solvedIds: ['prob-1'],
        });
        assert.equal(next.kind, 'topic-practice');
        assert.equal(next.topic, 'Stack');
        assert.equal(next.problem, 'Valid Brackets');
        assert.equal(next.action, 'Try a blind retry');
    });

    test('recommends topic review when all problems in weak topic are already solved', () => {
        const next = buildNextSession({
            dueReflection: null,
            topics: [{ topic: 'Stack', retries: 3, problems: 1 }],
            problems: mockProblems,
            solvedIds: ['prob-3'], // Stack problem is already solved
        });
        assert.equal(next.kind, 'topic-review');
        assert.equal(next.topic, 'Stack');
        assert.equal(next.action, 'Review retry notes');
    });

    test('recommends easiest unsolved problem when no weak topics exist', () => {
        const next = buildNextSession({
            dueReflection: null,
            topics: [],
            problems: mockProblems,
            solvedIds: ['prob-1'], // 'Pair Sum' solved, 'Valid Brackets' is next Easy
        });
        assert.equal(next.kind, 'new-practice');
        assert.equal(next.problem, 'Valid Brackets');
        assert.equal(next.action, 'Open problem');
    });

    test('returns catalog-complete when all practice problems are solved', () => {
        const next = buildNextSession({
            dueReflection: null,
            topics: [],
            problems: mockProblems,
            solvedIds: ['prob-1', 'prob-2', 'prob-3'],
        });
        assert.equal(next.kind, 'catalog-complete');
        assert.equal(next.action, 'Open your journal');
    });
});
