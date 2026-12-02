"use strict"

function canAirSupport(unit, weather) {
    if (unit.type !== "air") return false
    if (weather === "rain" || weather === "snow" || weather === "frozen") return false
    if (unit.isConfused || unit.isIsolated) return false
    return true
}

function rollAirSupport() {
    return Math.floor(Math.random() * 6) + 1
}

function resolveAirSupport(airUnit, targetHex, units, terrain, logFn) {
    if (!canAirSupport(airUnit, {})) {
        if (logFn) logFn(`${airUnit.name} 无法进行航空支援`)
        return { success: false }
    }

    const dice = rollAirSupport()

    if (dice <= 2) {
        if (logFn) logFn(`航空支援: ${airUnit.name} 飞往 ${targetHex}, 骰${dice} = 无效`)
        return { success: false, dice: dice, noEffect: true }
    }

    const enemies = units.filter(u =>
        u.hex === targetHex &&
        u.side !== airUnit.side &&
        !u.eliminated
    )

    if (enemies.length === 0) {
        if (logFn) logFn(`航空支援: ${airUnit.name} 飞往 ${targetHex}, 无目标`)
        return { success: false, dice: dice, noTarget: true }
    }

    if (dice === 3 || dice === 4) {
        if (logFn) logFn(`航空支援: ${airUnit.name} 飞往 ${targetHex}, 骰${dice} = 延误`)
        return { success: false, dice: dice, delayed: true }
    }

    if (dice >= 5) {
        if (logFn) logFn(`航空支援: ${airUnit.name} 飞往 ${targetHex}, 骰${dice} = 命中`)
        const defender = enemies[0]
        defender.eliminated = true
        if (logFn) logFn(`${defender.name} 被航空支援全灭`)
        return { success: true, dice: dice, defender: defender }
    }

    return { success: false, dice: dice }
}

function getAirSupportTargets(unit, units) {
    const neighbors = []
    for (let i = 0; i < 3; i++) {
        const q = parseInt(unit.hex.slice(0, 2)) + i
        const r = parseInt(unit.hex.slice(2, 4))
        neighbors.push(String(q).padStart(2, '0') + String(r).padStart(2, '0'))
    }
    return neighbors
}

exports.canAirSupport = canAirSupport
exports.rollAirSupport = rollAirSupport
exports.resolveAirSupport = resolveAirSupport
exports.getAirSupportTargets = getAirSupportTargets
