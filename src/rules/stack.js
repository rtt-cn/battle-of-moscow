"use strict"

function getStackSize(unit) {
    if (unit.type === "garrison") return Infinity
    if (unit.type === "cavalry" && unit.isGuardCavalry) return 2
    if (unit.combat > 0 || unit.type === "combat") return 1
    return 0
}

function countStackSize(unitsInHex) {
    let count = 0
    for (let unit of unitsInHex) {
        if (unit.eliminated) continue
        if (unit.type === "garrison") continue
        count += getStackSize(unit)
    }
    return count
}

function canStackInHex(unitsInHex) {
    return countStackSize(unitsInHex) <= 2
}

function getUnitsInHex(units, hex) {
    return units.filter(u => u.hex === hex && !u.eliminated)
}

function checkStackLimitViolation(units) {
    const violations = {}

    const hexGroups = {}
    for (let unit of units) {
        if (unit.eliminated) continue
        if (!hexGroups[unit.hex]) {
            hexGroups[unit.hex] = []
        }
        hexGroups[unit.hex].push(unit)
    }

    for (let hex in hexGroups) {
        const unitsInHex = hexGroups[hex]
        if (!canStackInHex(unitsInHex)) {
            violations[hex] = unitsInHex
        }
    }

    return violations
}

function resolveStackViolation(units, hex, defenderSide) {
    const unitsInHex = getUnitsInHex(units, hex)
    const stackSize = countStackSize(unitsInHex)

    if (stackSize <= 2) return []

    const combatUnits = unitsInHex.filter(u =>
        u.side === defenderSide &&
        (u.combat > 0 || u.type === "combat") &&
        u.type !== "garrison"
    )

    const excess = stackSize - 2
    const toRemove = []

    for (let i = 0; i < excess && i < combatUnits.length; i++) {
        toRemove.push(combatUnits[i])
    }

    return toRemove
}

function getNoZOCUnits(unit) {
    if (unit.side === "German") {
        if (unit.type === "supply" || unit.type === "kg") return true
    }
    if (unit.side === "Soviet") {
        if (unit.type === "hq" || unit.type === "factory" || unit.type === "katyusha") return true
    }
    return false
}

function hasZOC(unit) {
    if (unit.isConfused) return false
    if (unit.isIsolated) return false
    if (getNoZOCUnits(unit)) return false
    if (unit.type === "garrison") return true
    if (unit.combat === 0) return false
    return true
}

function isUnitIgnoredForZOC(unit) {
    if (unit.isConfused) return true
    if (unit.isIsolated) return true
    if (getNoZOCUnits(unit)) return true
    return false
}

function isLakeCrossing(fromHex, toHex) {
    return false
}

function isRiverCrossing(fromHex, toHex) {
    return false
}

function canRetreatTo(unit, hex, units, originalHex) {
    if (hex === originalHex) return false

    const terrain = { id: "plains" }
    if (terrain.isBorder && terrain.id !== "river" && terrain.id !== "lake") return false

    const enemies = getUnitsInHex(units.filter(u => u.side !== unit.side), hex)
    if (enemies.length > 0) return false

    return true
}

function applyRetreatPenalty(unit, zocPenalty) {
    if (zocPenalty > 0) {
        unit.lossSteps = (unit.lossSteps || 0) + zocPenalty
        if (unit.lossSteps >= 3) {
            unit.eliminated = true
        }
    }
}

exports.getStackSize = getStackSize
exports.countStackSize = countStackSize
exports.canStackInHex = canStackInHex
exports.getUnitsInHex = getUnitsInHex
exports.checkStackLimitViolation = checkStackLimitViolation
exports.resolveStackViolation = resolveStackViolation
exports.getNoZOCUnits = getNoZOCUnits
exports.hasZOC = hasZOC
exports.isUnitIgnoredForZOC = isUnitIgnoredForZOC
exports.isLakeCrossing = isLakeCrossing
exports.isRiverCrossing = isRiverCrossing
exports.canRetreatTo = canRetreatTo
exports.applyRetreatPenalty = applyRetreatPenalty
