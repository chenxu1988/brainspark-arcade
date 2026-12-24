(function (global) {

    'use strict';

    global.ArcadeDB = global.ArcadeDB || {};

const GRADE_CONFIG = {
    3: {
        denoms: [2, 3, 4, 6, 8],
        allowImproper: false,
        allowReduce: false
    },
    4: {
        denoms: [2, 3, 4, 5, 6, 8, 10, 12],
        allowImproper: false,
        allowReduce: false
    },
    5: {
        denoms: [2, 3, 4, 5, 6, 8, 10, 12],
        allowImproper: true,
        allowReduce: true
    }
};

const BUILD_FRACTIONS = [
    { num: 1, denom: 2, grade: 3, standard: '3.NF.1', source: 'arcade-original' },
    { num: 1, denom: 3, grade: 3, standard: '3.NF.1', source: 'arcade-original' },
    { num: 2, denom: 3, grade: 3, standard: '3.NF.1', source: 'arcade-original' },
    { num: 1, denom: 4, grade: 3, standard: '3.NF.1', source: 'arcade-original' },
    { num: 3, denom: 4, grade: 3, standard: '3.NF.1', source: 'arcade-original' },
    { num: 2, denom: 5, grade: 4, standard: '4.NF.1', source: 'arcade-original' },
    { num: 3, denom: 5, grade: 4, standard: '4.NF.1', source: 'arcade-original' },
    { num: 2, denom: 6, grade: 3, standard: '3.NF.1', source: 'arcade-original' },
    { num: 5, denom: 6, grade: 3, standard: '3.NF.1', source: 'arcade-original' },
    { num: 3, denom: 8, grade: 3, standard: '3.NF.1', source: 'arcade-original' },
    { num: 5, denom: 8, grade: 3, standard: '3.NF.1', source: 'arcade-original' },
    { num: 7, denom: 8, grade: 3, standard: '3.NF.1', source: 'arcade-original' },
    { num: 3, denom: 10, grade: 4, standard: '4.NF.1', source: 'arcade-original' },
    { num: 7, denom: 10, grade: 4, standard: '4.NF.1', source: 'arcade-original' },
    { num: 5, denom: 12, grade: 4, standard: '4.NF.1', source: 'arcade-original' },
    { num: 7, denom: 12, grade: 4, standard: '4.NF.1', source: 'arcade-original' }
];

const EQUIV_PROBLEMS = [
    { num: 1, denom: 2, targetDenom: 4, grade: 3, standard: '3.NF.3', source: 'arcade-original' },
    { num: 1, denom: 2, targetDenom: 6, grade: 3, standard: '3.NF.3', source: 'arcade-original' },
    { num: 1, denom: 2, targetDenom: 8, grade: 3, standard: '3.NF.3', source: 'arcade-original' },
    { num: 1, denom: 2, targetDenom: 10, grade: 4, standard: '4.NF.1', source: 'arcade-original' },
    { num: 1, denom: 2, targetDenom: 12, grade: 4, standard: '4.NF.1', source: 'arcade-original' },
    { num: 1, denom: 3, targetDenom: 6, grade: 3, standard: '3.NF.3', source: 'arcade-original' },
    { num: 2, denom: 3, targetDenom: 6, grade: 3, standard: '3.NF.3', source: 'arcade-original' },
    { num: 1, denom: 3, targetDenom: 12, grade: 4, standard: '4.NF.1', source: 'arcade-original' },
    { num: 2, denom: 3, targetDenom: 12, grade: 4, standard: '4.NF.1', source: 'arcade-original' },
    { num: 1, denom: 4, targetDenom: 8, grade: 3, standard: '3.NF.3', source: 'arcade-original' },
    { num: 3, denom: 4, targetDenom: 8, grade: 3, standard: '3.NF.3', source: 'arcade-original' },
    { num: 1, denom: 4, targetDenom: 12, grade: 4, standard: '4.NF.1', source: 'arcade-original' },
    { num: 3, denom: 4, targetDenom: 12, grade: 4, standard: '4.NF.1', source: 'arcade-original' },
    { num: 1, denom: 5, targetDenom: 10, grade: 4, standard: '4.NF.1', source: 'arcade-original' },
    { num: 2, denom: 5, targetDenom: 10, grade: 4, standard: '4.NF.1', source: 'arcade-original' },
    { num: 3, denom: 5, targetDenom: 10, grade: 4, standard: '4.NF.1', source: 'arcade-original' },
    { num: 4, denom: 5, targetDenom: 10, grade: 4, standard: '4.NF.1', source: 'arcade-original' },
    { num: 1, denom: 6, targetDenom: 12, grade: 4, standard: '4.NF.1', source: 'arcade-original' },
    { num: 5, denom: 6, targetDenom: 12, grade: 4, standard: '4.NF.1', source: 'arcade-original' }
];

const COMPARE_PROBLEMS = [
    { a: [1, 2], b: [1, 3], op: '>', grade: 3, standard: '3.NF.3', source: 'arcade-original' },
    { a: [2, 4], b: [1, 2], op: '=', grade: 3, standard: '3.NF.3', source: 'arcade-original' },
    { a: [2, 3], b: [3, 4], op: '<', grade: 3, standard: '3.NF.3', source: 'arcade-original' },
    { a: [3, 6], b: [4, 8], op: '=', grade: 3, standard: '3.NF.3', source: 'arcade-original' },
    { a: [5, 8], b: [1, 2], op: '>', grade: 3, standard: '3.NF.3', source: 'arcade-original' },
    { a: [2, 8], b: [1, 3], op: '<', grade: 3, standard: '3.NF.3', source: 'arcade-original' },
    { a: [3, 4], b: [5, 6], op: '<', grade: 3, standard: '3.NF.3', source: 'arcade-original' },
    { a: [4, 6], b: [2, 3], op: '=', grade: 3, standard: '3.NF.3', source: 'arcade-original' },
    { a: [3, 5], b: [7, 10], op: '<', grade: 4, standard: '4.NF.2', source: 'arcade-original' },
    { a: [5, 12], b: [1, 2], op: '<', grade: 4, standard: '4.NF.2', source: 'arcade-original' },
    { a: [5, 4], b: [7, 6], op: '>', grade: 5, standard: '5.NF.1', source: 'arcade-original' }
];

    global.ArcadeDB.fractionBank = {
        gradeConfig: GRADE_CONFIG,
        build: BUILD_FRACTIONS,
        equiv: EQUIV_PROBLEMS,
        compare: COMPARE_PROBLEMS
    };

})(window);