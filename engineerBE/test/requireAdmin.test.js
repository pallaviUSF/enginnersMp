const test = require('node:test');
const assert = require('node:assert/strict');
const requireAdmin = require('../src/middleware/admin/requireAdmin');

test('requireAdmin allows administrator accounts', () => {
    let nextCalled = false;
    requireAdmin({ authUser: { role: 'admin' } }, {}, (error) => {
        assert.equal(error, undefined);
        nextCalled = true;
    });

    assert.equal(nextCalled, true);
});

test('requireAdmin rejects non-administrator accounts', () => {
    let receivedError;
    requireAdmin({ authUser: { role: 'user' } }, {}, (error) => {
        receivedError = error;
    });

    assert.equal(receivedError.statusCode, 403);
    assert.equal(receivedError.message, 'Admin access required');
});

test('requireAdmin rejects requests without an authenticated user', () => {
    let receivedError;
    requireAdmin({}, {}, (error) => {
        receivedError = error;
    });

    assert.equal(receivedError.statusCode, 403);
});
