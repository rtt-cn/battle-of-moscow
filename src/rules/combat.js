"use strict"

const CRT = {
    "E": ["E/-", "L/1", "L/L", "-/1", "1/2", "-/2", "-/3", "-/3", "-/4", "-/4", "-/E", "-/E"],
    "3:2": ["L/1", "L/1", "1/-", "L/L", "-/L", "1/2", "-/2", "-/3", "-/3", "-/3", "-/L3", "-/E"],
    "2:1": ["L/1", "2/-", "1/1", "1/-", "-/1", "1/2", "1/2", "-/3", "-/3", "-/L2", "-/L2", "-/L4"],
    "3:1": ["L2/-", "L1/-", "L2/-", "L/-", "L/L", "L/L", "1/2", "-/2", "-/2", "-/2", "L2/-", "-/L3"],
    "4:1": ["L2/-", "L1/-", "L1/-", "L1/-", "1/1", "L/L", "-/1", "-/1", "1/2", "-/L1", "-/L1", "-/L3"],
    "5:1": ["L3/-", "L2/-", "L1/-", "L1/-", "L1/-", "-/1", "L/L", "-/1", "1/2", "1/L1", "-/3", "-"],
    "K": ["L1/-", "L/-", "-/R", "-/R", "-/R", "-/LR", "-/LR", "-/LR", "-/LR", "-/LR", "-/E", "-/E"],
    "6:1": ["LR/-", "L1/-", "L/-", "-/-", "-/R", "-/R", "-/LR", "-/LR", "-/LR", "-/LR", "-/LR", "-/E"],
    "7:1": ["L2/-", "LR/-", "-/-", "L/-", "-/-", "-/R", "-/R", "-/LR", "-/LR", "-/LR", "-/LR", "-/LR"],
    "8:1": ["LR/-", "L1/-", "L/-", "-/-", "-/R", "-/R", "-/LR", "-/LR", "-/LR", "-/LR", "-/LR", "-/E"],
    "9:1": ["L2/-", "LR/-", "-/-", "L/-", "-/-", "-/R", "-/R", "-/LR", "-/LR", "-/LR", "-/LR", "-/LR"],
    "10:1": ["L3/-", "L2/-", "L1/-", "L1/-", "L1/-", "-/1", "-/R", "-/R", "-/LR", "-/LR", "-/LR", "-/E"]
}

const CRT_COLUMN_MAP = {
    urban_swamp: [0, 0, 0, 0, 0, 0, 6, 0, 0, 0, 0, 0],
    forest_town: [0, 1, 2, 3, 4, 5, 6, 6, 6, 6, 6, 6],
    plains: [2, 2, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
}

function getTerrainCRTColumn(terrain, attackRatio, defenderRatio) {
    const ratio = attackRatio / defenderRatio
    let columnIndex

    if (ratio <= 0.33) columnIndex = 0
    else if (ratio <= 0.5) columnIndex = 1
    else if (ratio <= 0.67) columnIndex = 2
    else if (ratio <= 1) columnIndex = 3
    else if (ratio <= 1.5) columnIndex = 4
    else if (ratio <= 2) columnIndex = 5
    else if (ratio <= 3) columnIndex = 6
    else if (ratio <= 4) columnIndex = 7
    else if (ratio <= 5) columnIndex = 8
    else if (ratio <= 6) columnIndex = 9
    else if (ratio <= 8) columnIndex = 10
    else columnIndex = 11

    if (terrain.id === "city" || terrain.id === "swamp") {
        return CRT_COLUMN_MAP.urban_swamp[columnIndex]
    } else if (terrain.id === "forest" || terrain.id === "town") {
        return CRT_COLUMN_MAP.forest_town[columnIndex]
    } else {
        return CRT_COLUMN_MAP.plains[columnIndex]
    }
}

function getCRTResult(dice, terrain, attackPower, defensePower) {
    const col = getTerrainCRTColumn(terrain, attackPower, defensePower)
    const ratioKeys = Object.keys(CRT)
    if (col < 0 || col >= ratioKeys.length) {
        return "-/-"
    }
    const ratioKey = ratioKeys[col]
    const results = CRT[ratioKey]
    return results[dice - 1] || "-/-"
}

function parseCRTResult(result) {
    const parts = result.split("/")
    const attacker = parts[0] || "-"
    const defender = parts[1] || "-"

    return {
        attacker: attacker,
        defender: defender,
        attackerLoss: attacker === "L" || attacker === "L1" || attacker === "L2" || attacker === "L3" || attacker === "LR" || attacker === "E",
        defenderLoss: defender === "L" || defender === "L1" || defender === "L2" || defender === "L3" || defender === "LR" || defender === "E" || (!isNaN(parseInt(defender)) && parseInt(defender) > 0),
        attackerRetreat: attacker === "R" || attacker === "LR",
        defenderRetreat: defender === "R" || defender === "LR",
        attackerEliminated: attacker === "E",
        defenderEliminated: defender === "E",
        attackerLossSteps: parseLossSteps(attacker),
        defenderLossSteps: parseLossSteps(defender)
    }
}

function parseLossSteps(symbol) {
    if (symbol === "L" || symbol === "LR") return 1
    if (symbol === "L1") return 1
    if (symbol === "L2") return 2
    if (symbol === "L3") return 3
    if (!isNaN(parseInt(symbol))) return parseInt(symbol)
    return 0
}

function calculateAttackPower(unit, terrain, isRaid) {
    let attackPower = unit.combat

    if (unit.isCutSupply) attackPower = Math.floor(attackPower / 2)
    if (unit.isIsolated) attackPower = Math.floor(attackPower / 4)

    if (terrain.armorPenalty && (unit.type === "armor" || unit.type === "tank")) {
        attackPower = Math.floor(attackPower / 2)
    }

    return attackPower
}

function calculateDefensePower(unit, terrain) {
    let defensePower = unit.combat

    if (terrain.armorPenalty && (unit.type === "armor" || unit.type === "tank")) {
        defensePower = Math.floor(defensePower / 2)
    }

    if (terrain.id === "position") {
        defensePower += 2
    }

    defensePower += terrain.defenseBonus || 0

    if (unit.isCutSupply) defensePower = Math.floor(defensePower / 2)
    if (unit.isIsolated) defensePower = Math.floor(defensePower / 4)

    return defensePower
}

function rollDice() {
    return Math.floor(Math.random() * 6) + 1
}

function rollDice10() {
    return Math.floor(Math.random() * 10) + 1
}

function resolveCombat(attacker, defender, terrain, logFn) {
    const dice = rollDice()
    const attackPower = calculateAttackPower(attacker, terrain, false)
    const defensePower = calculateDefensePower(defender, terrain)
    const result = getCRTResult(dice, terrain, attackPower, defensePower)
    const parsed = parseCRTResult(result)

    if (logFn) {
        logFn(`战斗: ${attacker.name}(${attackPower}) vs ${defender.name}(${defensePower}), 骰${dice} = ${result}`)
    }

    const combatResult = {
        dice: dice,
        attackPower: attackPower,
        defensePower: defensePower,
        result: result,
        parsed: parsed,
        defenderEliminated: parsed.defenderEliminated,
        defenderLoss: parsed.defenderLoss,
        defenderLossSteps: parsed.defenderLossSteps,
        defenderRetreat: parsed.defenderRetreat,
        attackerEliminated: parsed.attackerEliminated,
        attackerLoss: parsed.attackerLoss,
        attackerLossSteps: parsed.attackerLossSteps,
        attackerRetreat: parsed.attackerRetreat
    }

    return combatResult
}

function resolveRaid(attacker, defender, terrain, logFn) {
    const dice = rollDice10()
    const attackPower = calculateAttackPower(attacker, terrain, true)
    const defensePower = calculateDefensePower(defender, terrain)
    const result = getCRTResult(dice, terrain, attackPower, defensePower)
    const parsed = parseCRTResult(result)

    if (logFn) {
        logFn(`蹂躏: ${attacker.name}(${attackPower}) vs ${defender.name}(${defensePower}), 骰10=${dice} = ${result}`)
    }

    const raidResult = {
        dice: dice,
        attackPower: attackPower,
        defensePower: defensePower,
        result: result,
        parsed: parsed,
        defenderEliminated: parsed.defenderEliminated,
        defenderLoss: parsed.defenderLoss,
        defenderLossSteps: parsed.defenderLossSteps,
        defenderRetreat: parsed.defenderRetreat,
        attackerEliminated: parsed.attackerEliminated,
        attackerLoss: parsed.attackerLoss,
        attackerLossSteps: parsed.attackerLossSteps,
        attackerRetreat: parsed.attackerRetreat
    }

    return raidResult
}

function canRaid(unit, weather) {
    if (unit.isConfused || unit.isIsolated || unit.isCutSupply) return false
    if (unit.combat === 0) return false

    if (unit.side === "German") {
        if (unit.type === "armor" || unit.type === "mechanized") {
            if (weather === "snow") return false
            return true
        }
    }

    if (unit.side === "Soviet") {
        if (unit.type === "cavalry" && unit.isGuardCavalry) {
            if (weather === "snow") return true
        }
    }

    return false
}

function canInfiltrate(unit, weather) {
    if (unit.isConfused || unit.isIsolated || unit.isCutSupply) return false

    if (unit.side === "German") {
        if (unit.type === "armor" || unit.type === "mechanized") {
            if (weather !== "snow") return true
        }
    }

    if (unit.side === "Soviet") {
        if (unit.type === "cavalry" && unit.isGuardCavalry && weather === "snow") {
            return true
        }
    }

    return false
}

exports.CRT = CRT
exports.CRT_COLUMN_MAP = CRT_COLUMN_MAP
exports.getTerrainCRTColumn = getTerrainCRTColumn
exports.getCRTResult = getCRTResult
exports.parseCRTResult = parseCRTResult
exports.parseLossSteps = parseLossSteps
exports.calculateAttackPower = calculateAttackPower
exports.calculateDefensePower = calculateDefensePower
exports.rollDice = rollDice
exports.rollDice10 = rollDice10
exports.resolveCombat = resolveCombat
exports.resolveRaid = resolveRaid
exports.canRaid = canRaid
exports.canInfiltrate = canInfiltrate
