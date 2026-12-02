"use strict"

function isSledUnit(unit) {
    return unit.type === "cavalry" && unit.isGuardCavalry
}

function canSledMove(unit, weather) {
    if (!isSledUnit(unit)) return false
    if (unit.isConfused || unit.isIsolated) return false
    if (weather !== "snow") return false
    return true
}

function getSledMovement(unit, terrain, weather) {
    if (!canSledMove(unit, weather)) {
        return terrain.moveCost
    }

    if (terrain.id === "plains" || terrain.id === "forest" || terrain.id === "swamp") {
        return 1
    }

    return terrain.moveCost
}

function canSledRaid(unit, weather) {
    if (!isSledUnit(unit)) return false
    if (unit.isConfused || unit.isIsolated || unit.isCutSupply) return false
    if (weather !== "snow") return false
    if (unit.attacked) return false
    return true
}

function executeSledRaid(attacker, defender, terrain, logFn) {
    if (!canSledRaid(attacker, "snow")) {
        if (logFn) logFn(`${attacker.name} 无法进行雪地蹂躏`)
        return { success: false }
    }

    const dice = Math.floor(Math.random() * 10) + 1
    const attackPower = Math.floor(attacker.combat * 1.5)
    let defensePower = defender.combat

    if (terrain.armorPenalty) {
        defensePower = Math.floor(defensePower / 2)
    }
    defensePower += terrain.defenseBonus || 0

    const result = "L/E"

    if (logFn) {
        logFn(`雪地蹂躏: ${attacker.name}(${attackPower}) vs ${defender.name}(${defensePower}), 骰10=${dice}`)
    }

    defender.eliminated = true
    if (logFn) logFn(`${defender.name} 被雪地蹂躏全灭`)

    attacker.attacked = true
    attacker.isConfused = true

    return {
        success: true,
        dice: dice,
        defender: defender
    }
}

exports.isSledUnit = isSledUnit
exports.canSledMove = canSledMove
exports.getSledMovement = getSledMovement
exports.canSledRaid = canSledRaid
exports.executeSledRaid = executeSledRaid
