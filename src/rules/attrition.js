"use strict"

const ATTRITION_TABLE = {
    german: {
        clear: { 1: false, 2: false, 3: true, 4: true, 5: true, 6: true },
        rain: { 1: false, 2: false, 3: false, 4: true, 5: true, 6: true },
        snow: { 1: false, 2: false, 3: false, 4: false, 5: true, 6: true },
        frozen: { 1: false, 2: false, 3: false, 4: false, 5: false, 6: true }
    },
    soviet: {
        clear: { 1: false, 2: true, 3: true, 4: true, 5: true, 6: true },
        rain: { 1: false, 2: false, 3: true, 4: true, 5: true, 6: true },
        snow: { 1: false, 2: false, 3: false, 4: true, 5: true, 6: true },
        frozen: { 1: false, 2: false, 3: false, 4: false, 5: true, 6: true }
    }
}

function rollAttrition(side, weather) {
    const dice = Math.floor(Math.random() * 6) + 1
    return dice
}

function checkAttritionResult(dice, side, weather) {
    const table = ATTRITION_TABLE[side]
    if (!table) return false

    const weatherTable = table[weather]
    if (!weatherTable) return false

    return weatherTable[dice] || false
}

function canAttritionExempt(unit, units) {
    if (unit.side === "Soviet") {
        if (unit.type === "cavalry" && unit.isGuardCavalry) return true

        const factoryStack = units.some(u =>
            u.hex === unit.hex &&
            u.side === "Soviet" &&
            u.type === "factory" &&
            !u.eliminated
        )
        if (factoryStack) return true
    }

    return false
}

function executeAttritionCheck(unit, weather, units, logFn) {
    if (unit.eliminated) return false
    if (canAttritionExempt(unit, units)) {
        if (logFn) logFn(`${unit.name} 损耗检定豁免`)
        return false
    }

    const dice = rollAttrition(unit.side, weather)
    const shouldLose = checkAttritionResult(dice, unit.side, weather)

    if (shouldLose) {
        if (unit.isUnknown && unit.combat === 1) {
            unit.eliminated = true
            if (logFn) logFn(`${unit.name} 损耗检定失败(骰${dice})，全灭`)
        } else {
            unit.lossSteps = (unit.lossSteps || 0) + 1
            if (unit.lossSteps >= 3) {
                unit.eliminated = true
                if (logFn) logFn(`${unit.name} 损耗检定失败(骰${dice})，全灭`)
            } else {
                if (logFn) logFn(`${unit.name} 损耗检定失败(骰${dice})，损失1点战力`)
            }
        }
        return true
    } else {
        if (logFn) logFn(`${unit.name} 损耗检定通过(骰${dice})`)
        return false
    }
}

function executeAllAttritionChecks(units, weather, logFn) {
    const isolatedUnits = units.filter(u =>
        u.side === "German" &&
        u.isIsolated &&
        !u.eliminated &&
        u.type !== "supply" &&
        u.combat > 0
    )

    for (let unit of isolatedUnits) {
        executeAttritionCheck(unit, weather, units, logFn)
    }
}

function getAttritionModifier(unit, terrain) {
    if (unit.side !== "Soviet") return 0
    if (terrain.id === "town" || terrain.id === "city") {
        return -1
    }
    return 0
}

exports.ATTRITION_TABLE = ATTRITION_TABLE
exports.rollAttrition = rollAttrition
exports.checkAttritionResult = checkAttritionResult
exports.canAttritionExempt = canAttritionExempt
exports.executeAttritionCheck = executeAttritionCheck
exports.executeAllAttritionChecks = executeAllAttritionChecks
exports.getAttritionModifier = getAttritionModifier
