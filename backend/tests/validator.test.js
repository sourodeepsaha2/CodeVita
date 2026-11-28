const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const validateRegistration = require('../src/utils/validator');

describe('validateRegistration', () => {
    const validData = {
        username: 'alice_code',
        emailId: 'alice@example.com',
        password: 'Password123!',
    };

    test('succeeds with valid username, email, and strong password', () => {
        assert.doesNotThrow(() => validateRegistration(validData));
    });

    test('throws when mandatory fields are missing or empty', () => {
        assert.throws(() => validateRegistration({ emailId: 'a@b.com', password: 'Password123!' }), {
            message: 'Username, email, and password are required.',
        });
        assert.throws(() => validateRegistration({ username: '   ', emailId: 'a@b.com', password: 'Password123!' }), {
            message: 'Username, email, and password are required.',
        });
    });

    test('throws when email format is invalid', () => {
        assert.throws(() => validateRegistration({ ...validData, emailId: 'not-an-email' }), {
            message: 'Invalid email.',
        });
    });

    test('validates username length and character constraints', () => {
        // Less than 3 characters
        assert.throws(() => validateRegistration({ ...validData, username: 'ab' }), {
            message: 'Username must be 3–20 letters, numbers, or underscores.',
        });
        // More than 20 characters
        assert.throws(() => validateRegistration({ ...validData, username: 'a'.repeat(21) }), {
            message: 'Username must be 3–20 letters, numbers, or underscores.',
        });
        // Disallowed special characters
        assert.throws(() => validateRegistration({ ...validData, username: 'user@name!' }), {
            message: 'Username must be 3–20 letters, numbers, or underscores.',
        });
    });

    test('throws when password fails strength criteria', () => {
        assert.throws(() => validateRegistration({ ...validData, password: 'weak' }), {
            message: 'Password does not meet the strength requirements.',
        });
    });

    test('validates firstName and lastName when requireUsername is false', () => {
        const legacyValid = {
            firstName: 'Bob',
            lastName: 'Builder',
            emailId: 'bob@example.com',
            password: 'Password123!',
        };
        assert.doesNotThrow(() => validateRegistration(legacyValid, { requireUsername: false }));

        assert.throws(() => validateRegistration({ firstName: 'Bob', emailId: 'bob@example.com', password: 'Password123!' }, { requireUsername: false }), {
            message: 'First name, last name, email, and password are required.',
        });
    });
});
