"use strict"

const { RESULT_SYMBOLS, DICE_6_MAX } = require('../config/constants')
const { getArmorPenalty } = require('./terrainRules')
const { getPositionDefenseBonus } = require('./positionRules')
const { getTerrainByLayers } = require('../config/terrainData')

const CRT = {
    "1:1_low": ["E/-", "L/1", "L/L", "-/1", "1/2", "-/2", "-/3", "-/3", "-/4", "-/4", "-/E", "-/E"],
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
        attackerLoss: attacker === RESULT_SYMBOLS.LOSS ||
                     attacker === "L1" || attacker === "L2" || attacker === "L3" ||
                     attacker === RESULT_SYMBOLS.LOSS_RETREAT || attacker === RESULT_SYMBOLS.ELIMINATED,
        defenderLoss: defender === RESULT_SYMBOLS.LOSS ||
                     defender === "L1" || defender === "L2" || defender === "L3" ||
                     defender === RESULT_SYMBOLS.LOSS_RETREAT || defender === RESULT_SYMBOLS.ELIMINATED ||
                     (!isNaN(parseInt(defender)) && parseInt(defender) > 0),
        attackerRetreat: attacker === RESULT_SYMBOLS.RETREAT || attacker === RESULT_SYMBOLS.LOSS_RETREAT,
        defenderRetreat: defender === RESULT_SYMBOLS.RETREAT || defender === RESULT_SYMBOLS.LOSS_RETREAT,
        attackerEliminated: attacker === RESULT_SYMBOLS.ELIMINATED,
        defenderEliminated: defender === RESULT_SYMBOLS.ELIMINATED,
        attackerLossSteps: parseLossSteps(attacker),
        defenderLossSteps: parseLossSteps(defender)
    }
}

function parseLossSteps(symbol) {
    if (symbol === RESULT_SYMBOLS.LOSS) return 1
    if (symbol === "L1") return 1
    if (symbol === "L2") return 2
    if (symbol === "L3") return 3
    if (symbol === "LR") return 1
    if (!isNaN(parseInt(symbol))) return parseInt(symbol)
    return 0
}

function rollDice() {
    return Math.floor(Math.random() * DICE_6_MAX) + 1
}

function calculateAttackPower(attacker, terrain) {
    let attackPower = attacker.combat

    if (attacker.isCutSupply) {
        attackPower = Math.floor(attackPower / 2)
    }
    if (attacker.isIsolated) {
        attackPower = Math.floor(attackPower / 4)
    }
    if (getArmorPenalty(attacker, terrain)) {
        attackPower = Math.floor(attackPower / 2)
    }

    return attackPower
}

function calculateDefensePower(defender, terrain) {
    let defensePower = defender.combat

    if (getArmorPenalty(defender, terrain)) {
        defensePower = Math.floor(defensePower / 2)
    }

    if (terrain.id === "position") {
        defensePower += 2
    }

    defensePower += terrain.defenseBonus || 0

    return defensePower
}

function resolveCombat(attacker, defender, targetHex, terrain, log) {
    const dice = rollDice()
    const attackPower = calculateAttackPower(attacker, terrain)
    const defensePower = calculateDefensePower(defender, terrain)
    const result = getCRTResult(dice, terrain, attackPower, defensePower)
    const parsed = parseCRTResult(result)

    if (log) {
        log(`战斗: ${attacker.name} vs ${defender.name}, 攻${attackPower}vs守${defensePower}, 骰${dice} = ${result}`)
    }

    const combatResult = {
        attackerLoss: 0,
        defenderLoss: 0,
        attackerRetreat: false,
        defenderRetreat: false,
        attackerEliminated: false,
        defenderEliminated: false,
        dice: dice,
        result: result
    }

    if (parsed.defenderEliminated) {
        combatResult.defenderEliminated = true
        if (log) log(`${defender.name} 被全灭`)
    } else if (parsed.defenderLoss) {
        combatResult.defenderLoss = parsed.defenderLossSteps || 1
        defender.lossSteps = (defender.lossSteps || 0) + combatResult.defenderLoss
        if (defender.lossSteps >= 3) {
            combatResult.defenderEliminated = true
            defender.eliminated = true
            if (log) log(`${defender.name} 损失过重被全灭`)
        } else {
            if (log) log(`${defender.name} 损失${combatResult.defenderLoss}点战力`)
        }
    }

    if (parsed.defenderRetreat) {
        combatResult.defenderRetreat = true
        defender.isConfused = true
        if (log) log(`${defender.name} 撤退并混乱`)
    }

    if (parsed.attackerEliminated) {
        combatResult.attackerEliminated = true
        if (log) log(`${attacker.name} 被全灭`)
    } else if (parsed.attackerLoss) {
        combatResult.attackerLoss = parsed.attackerLossSteps || 1
        attacker.lossSteps = (attacker.lossSteps || 0) + combatResult.attackerLoss
        if (attacker.lossSteps >= 3) {
            combatResult.attackerEliminated = true
            attacker.eliminated = true
            if (log) log(`${attacker.name} 损失过重被全灭`)
        } else {
            if (log) log(`${attacker.name} 损失${combatResult.attackerLoss}点战力`)
        }
    }

    if (parsed.attackerRetreat) {
        combatResult.attackerRetreat = true
        attacker.isConfused = true
        if (log) log(`${attacker.name} 撤退并混乱`)
    }

    return combatResult
}

function canRaidAction(unit, weather) {
    if (unit.type !== "cavalry" && unit.type !== "mechanized") return false
    if (unit.isConfused || unit.isIsolated || unit.isCutSupply) return false
    if (weather === "rain" || weather === "snow" || weather === "frozen") return false
    return true
}

function isArmorWorn(unit, terrain, weather) {
    if (unit.type !== "armor" && unit.type !== "mechanized") return false
    if (terrain.id === "swamp") return true
    if (terrain.id === "forest" && weather === "rain") return true
    if (terrain.id === "mountain") return true
    return false
}

exports.CRT = CRT
exports.CRT_COLUMN_MAP = CRT_COLUMN_MAP
exports.getTerrainCRTColumn = getTerrainCRTColumn
exports.getCRTResult = getCRTResult
exports.parseCRTResult = parseCRTResult
exports.rollDice = rollDice
exports.calculateAttackPower = calculateAttackPower
exports.calculateDefensePower = calculateDefensePower
exports.resolveCombat = resolveCombat
exports.canRaidAction = canRaidAction
exports.isArmorWorn = isArmorWorn
