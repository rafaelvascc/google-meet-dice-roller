#!/usr/bin/env node
/**
 * Fate Dice Integration Tests - exercises the production result-set path.
 */

require('./register-babel');

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const DiceRollResultSet = require('../src/models/dice-roll-result-set').default;
const { isDiceRollCommandValid } = require('../src/models/dice-roll-utils');
const { commandRegex } = require('../src/constants/regular-expressions');

let passed = 0;
let failed = 0;

function test(name, callback) {
    try {
        callback();
        console.log(`✓ ${name}`);
        passed++;
    }
    catch (error) {
        console.error(`✗ ${name}: ${error.message}`);
        failed++;
    }
}

function withRandom(values, callback) {
    const originalRandom = Math.random;
    let index = 0;
    Math.random = () => {
        if (index >= values.length) {
            throw new Error('Test random sequence exhausted');
        }
        return values[index++];
    };

    try {
        return callback();
    }
    finally {
        Math.random = originalRandom;
    }
}

test('command regex accepts mixed standard and Fate commands', () => {
    assert.strictEqual(commandRegex.test('2d6 +4dF'), true);
});

test('command regex rejects invalid Fate notation', () => {
    assert.strictEqual(commandRegex.test('4dfoo'), false);
    assert.strictEqual(commandRegex.test('4dX'), false);
});

test('saved-command validation accepts Fate notation', () => {
    assert.strictEqual(isDiceRollCommandValid('4dF+3')[0], true);
    assert.strictEqual(isDiceRollCommandValid('4dX')[0], false);
});

test('result set executes mixed standard and Fate dice', () => {
    const resultSet = withRandom([0, 0, 0.1, 0.4, 0.7, 0.99], () => {
        return DiceRollResultSet.fromUserCommandLine('2d6 +4dF');
    });

    assert.strictEqual(resultSet.results.length, 2);
    assert.strictEqual(resultSet.results[0].diceType, 'standard');
    assert.strictEqual(resultSet.results[0].sum, 2);
    assert.strictEqual(resultSet.results[1].diceType, 'fate');
    assert.strictEqual(resultSet.results[1].rolls.length, 4);
    assert.strictEqual(resultSet.results[1].sum, 1);
    assert.ok(resultSet.asPresentationString().includes('(+, +, 0, -)'));
    assert.ok(resultSet.asPresentationString().includes('Total: 3'));
});

test('result set expands a variable Fate dice count', () => {
    const resultSet = withRandom([0.1, 0.4, 0.7], () => {
        return DiceRollResultSet.fromUserCommandLine('{count}dF+1', { count: '3' });
    });

    assert.strictEqual(resultSet.results.length, 1);
    assert.strictEqual(resultSet.results[0].diceType, 'fate');
    assert.strictEqual(resultSet.results[0].rolls.length, 3);
    assert.strictEqual(resultSet.results[0].sum, 1);
});

test('README documents Fate notation and face values', () => {
    const readme = fs.readFileSync(path.join(__dirname, '../README.md'), 'utf8');
    assert.ok(readme.includes('Fate/Fudge'));
    assert.ok(readme.includes('4dF'));
    assert.ok(readme.includes('-1'));
    assert.ok(readme.includes('0'));
    assert.ok(readme.includes('+1'));
});

console.log(`Passed: ${passed}`);
console.log(`Failed: ${failed}`);

if (failed > 0) {
    process.exit(1);
}
