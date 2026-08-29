#!/usr/bin/env node
/**
 * Fate Dice Tests - exercises the production parser and result classes.
 */

require('./register-babel');

const assert = require('assert');
const DiceRollCommand = require('../src/models/dice-roll-command').default;
const DiceRollResult = require('../src/models/dice-roll-result').default;
const { diceCommandRegexNoGlobal } = require('../src/constants/regular-expressions');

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

test('dF parses as one Fate die', () => {
    const command = new DiceRollCommand('dF');
    assert.strictEqual(command.diceType, 'fate');
    assert.strictEqual(command.rolls, 1);
    assert.strictEqual(command.sides, 0);
});

test('df parses case-insensitively', () => {
    const command = new DiceRollCommand('df');
    assert.strictEqual(command.diceType, 'fate');
    assert.strictEqual(command.rolls, 1);
});

test('4dF parses with the requested count', () => {
    const command = new DiceRollCommand('4dF');
    assert.strictEqual(command.diceType, 'fate');
    assert.strictEqual(command.rolls, 4);
});

test('Fate modifiers parse', () => {
    assert.strictEqual(new DiceRollCommand('4dF+3').plus, 3);
    assert.strictEqual(new DiceRollCommand('4dF-2').minus, 2);
    assert.strictEqual(new DiceRollCommand('4dF*2').times, 2);
});

test('invalid die notation is rejected', () => {
    for (const command of ['4dfoo', '4dX', 'd', 'F']) {
        assert.strictEqual(diceCommandRegexNoGlobal.test(command), false, command);
        assert.throws(() => new DiceRollCommand(command), command);
    }
});

test('Fate bucket boundaries map to -1, 0, and +1', () => {
    withRandom([0, 1 / 3, 2 / 3], () => {
        assert.strictEqual(new DiceRollResult(new DiceRollCommand('dF')).rolls[0], -1);
        assert.strictEqual(new DiceRollResult(new DiceRollCommand('dF')).rolls[0], 0);
        assert.strictEqual(new DiceRollResult(new DiceRollCommand('dF')).rolls[0], 1);
    });
});

test('Fate rolls keep numeric values and exact face presentation', () => {
    const result = withRandom([0.1, 0.4, 0.7, 0.99], () => {
        return new DiceRollResult(new DiceRollCommand('4dF'));
    });

    assert.deepStrictEqual(result.rolls, [1, 1, 0, -1]);
    assert.strictEqual(result.sum, 1);
    assert.ok(result.asPresentationString().includes('(+, +, 0, -)'));
    assert.ok(result.asPresentationString().includes('Total: 1'));
});

test('positive Fate modifier is applied to the numeric sum', () => {
    const result = withRandom([0.1, 0.4, 0.7, 0.99], () => {
        return new DiceRollResult(new DiceRollCommand('4dF+3'));
    });

    assert.strictEqual(result.sum, 4);
});

test('negative Fate modifier is applied to the numeric sum', () => {
    const result = withRandom([0.1, 0.4, 0.7, 0.99], () => {
        return new DiceRollResult(new DiceRollCommand('4dF-2'));
    });

    assert.strictEqual(result.sum, -1);
});

test('multiplication modifier is applied to the numeric sum', () => {
    const result = withRandom([0.1, 0.4, 0.7, 0.99], () => {
        return new DiceRollResult(new DiceRollCommand('4dF*2'));
    });

    assert.strictEqual(result.sum, 2);
});

test('negative dice count negates the Fate total', () => {
    const result = withRandom([0.1, 0.4, 0.7, 0.99], () => {
        return new DiceRollResult(new DiceRollCommand('-4dF'));
    });

    assert.strictEqual(result.sum, -1);
});

test('standard d6 behavior remains numeric', () => {
    const result = withRandom([0], () => {
        return new DiceRollResult(new DiceRollCommand('d6'));
    });

    assert.strictEqual(result.diceType, 'standard');
    assert.deepStrictEqual(result.rolls, [1]);
    assert.ok(result.asPresentationString().includes('(1)'));
});

console.log(`Passed: ${passed}`);
console.log(`Failed: ${failed}`);

if (failed > 0) {
    process.exit(1);
}
