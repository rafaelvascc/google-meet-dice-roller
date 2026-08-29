/** @class DiceRollResult represents a single dice roll result after processing a DiceRollCommand. */
class DiceRollResult {
    /**
     * @constructor
     * @param {DiceRollCommand} diceRollCommand The dice rolling command object from which this object's rolls, successes, etc... will be processed.
     */
    constructor(diceRollCommand) {
        this.rolls = [];
        this.successes = null;
        this.success = null;
        this.sum = 0;
        this.plus = diceRollCommand.plus;
        this.minus = diceRollCommand.minus;
        this.difficulty = diceRollCommand.difficulty;
        this.limit = diceRollCommand.limit;
        this.target = diceRollCommand.target;
        this.negate = diceRollCommand.negate;
        this.command = diceRollCommand.command;
        this.diceType = diceRollCommand.diceType; // 'standard' or 'fate'
        this.processDiceRollCommand(diceRollCommand);
    }

    /**
     * Returns a random interger number with min value 1 and max value equals to the 'sides' parameter.
     *
     * @param {Number} sides An interger number greaetr than 0. The maximum random number value (how many sides the die has).
     * @returns {Number} An interger number between (inclusive) 1 and the value from the 'sides' parameter.
     */
    rollDie = (sides) => {
        if (!sides || sides < 1) {
            throw "Number of sides should be a number greater than 0";
        }
        return Math.floor(Math.random() * sides + 1);
    }

    /**
     * Returns a random Fate/Fudge die result: -1, 0, or +1 with equal probability.
     *
     * @returns {Number} One of: -1, 0, +1
     */
    rollFateDie = () => {
        const roll = Math.random();
        if (roll < 1/3) {
            return -1;
        } else if (roll < 2/3) {
            return 0;
        } else {
            return 1;
        }
    }

    /**
     * Takes values from a dice roll command, rolls dice and stores the results into this object's properties.
     *
     * @param {DiceRollCommand} diceRollCommand The dice rolling command.
     */
    processDiceRollCommand = (diceRollCommand) => {
        const {
            subtract,
            rolls,
            sides,
            keepLower,
            keepHigher,
            difficulty,
            limit,
            target,
            negate,
            plus,
            minus,
            times,
            command,
            diceType
        } = diceRollCommand;

        for (let i = 0; i < rolls; i++) {
            const value = diceType === 'fate' ? this.rollFateDie() : this.rollDie(sides);
            this.rolls.push(value);
        }

        if (keepHigher) {
            this.rolls.sort((a, b) => b - a);
            this.sum = this.rolls.slice(0, keepHigher).reduce((a, b) => {
                return a + b;
            }, 0);
        }
        else if (keepLower) {
            this.rolls.sort((a, b) => a - b);
            this.sum = this.rolls.slice(0, keepLower).reduce((a, b) => {
                return a + b;
            }, 0);
        }
        else {
            this.rolls.sort((a, b) => b - a);
            this.sum = this.rolls.reduce((a, b) => {
                return a + b;
            }, 0);
        }

        if (difficulty) {
            this.successes = this.rolls.filter(v => v >= difficulty).length;
        }

        if (limit) {
            this.successes = this.rolls.filter(v => v <= limit).length;
        }

        if (minus) {
            this.sum -= minus;
        }

        if (plus) {
            this.sum += plus;
        }

        if (times) {
            this.sum *= times;
        }

        if (target) {
            this.success = this.sum >= target;
        }

        if (negate) {
            this.success = this.sum <= negate;
        }

        if (subtract && this.sum !== 0) {
            this.sum = -this.sum;
        }
    }

    /**
     * Formats this object's dice rolling result into a string for presentation to the user.
     *
     * @returns {String} The string used to present this object's results to the user.
     */
    asPresentationString = () => {
        const {
            rolls,
            successes,
            failures,
            success,
            sum,
            difficulty,
            limit,
            target,
            negate,
            plus,
            minus,
            times,
            command,
            diceType
        } = this;

        // Format rolls: for Fate dice, convert -1/0/+1 to -/0/+
        const formattedRolls = diceType === 'fate'
            ? rolls.map(r => r === -1 ? '-' : r === 0 ? '0' : '+')
            : rolls;

        return `${command}:\n\t (${formattedRolls.join(', ')})${plus ? `+${plus} ` : minus ? `-${minus} ` : times ? `*${times} ` : ''}${successes !== null ? ` Successes: ${successes}` : ''} Total: ${sum}${target ? ` >= ${target},` : negate ? ` <= ${negate},` : ''}${success !== null ? success ? ` SUCCESS ` : ` FAILURE ` : ''}\n`;
    }

    /**
     * Creates a new instance of DiceRollResult from a DiceRollCommand.
     *
     * @param {DiceRollCommand} diceRollCommand The dice rolling command.
     * @returns {DiceRollResult} The newly created DiceRollResult.
     */
    static fromDiceRollCommand = (diceRollCommand) => {
        return new DiceRollResult(diceRollCommand);
    }
}

export default DiceRollResult;