const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { getLanguageById, getlanguageById } = require('../src/utils/ProblemUtility');

describe('ProblemUtility', () => {
    describe('getLanguageById', () => {
        test('maps supported languages to Judge0 CE IDs', () => {
            assert.equal(getLanguageById('c++'), 54);
            assert.equal(getLanguageById('java'), 62);
            assert.equal(getLanguageById('javascript'), 63);
        });

        test('handles uppercase and mixed-case language names', () => {
            assert.equal(getLanguageById('C++'), 54);
            assert.equal(getLanguageById('Java'), 62);
            assert.equal(getLanguageById('JavaScript'), 63);
        });

        test('returns undefined for unsupported or missing languages', () => {
            assert.equal(getLanguageById('python'), undefined);
            assert.equal(getLanguageById(''), undefined);
            assert.equal(getLanguageById(null), undefined);
            assert.equal(getLanguageById(undefined), undefined);
        });

        test('exports lowercase alias pointing to the same resolver', () => {
            assert.equal(getlanguageById, getLanguageById);
        });
    });
});
