"use strict"

function revealUnknownUnit(unit) {
    if (unit.isUnknown && unit.realStats) {
        unit.isUnknown = false
        unit.combat = unit.realStats.combat
        unit.movement = unit.realStats.movement
        unit.movementRemaining = unit.realStats.movement
        return true
    }
    return false
}

function applyDisorganizedModifier(power, unit) {
    if (unit.isConfused) {
        return Math.floor(power / 2)
    }
    return power
}

function applyIsolatedModifier(power) {
    return Math.floor(power / 4)
}

function applyCutSupplyModifier(power) {
    return Math.floor(power / 2)
}

function canUnitAct(unit) {
    if (unit.isConfused) return false
    if (unit.eliminated) return false
    return true
}

function canUnitMove(unit) {
    if (!canUnitAct(unit)) return false
    if (unit.movement === 0) return false
    if (unit.moved) return false
    return true
}

function canUnitAttack(unit) {
    if (!canUnitAct(unit)) return false
    if (unit.attacked) return false
    if (unit.combat === 0) return false
    return true
}

function canUnitRetreat(unit) {
    if (!canUnitAct(unit)) return false
    if (unit.isConfused) return true
    return true
}

function getUnitZOCFlag(unit) {
    if (unit.isConfused) return false
    if (unit.isIsolated) return false
    if (unit.type === "supply") return false
    if (unit.type === "hq") return false
    if (unit.type === "factory") return false
    if (unit.type === "katyusha") return false
    if (unit.type === "garrison") return true
    return true
}

function getMaxStackSize(unit) {
    if (unit.type === "garrison") return Infinity
    if (unit.type === "cavalry" && unit.isGuardCavalry) return 2
    return 1
}

function checkStackLimit(unitsInHex) {
    let combatCount = 0
    let nonCombatCount = 0

    for (let unit of unitsInHex) {
        if (unit.eliminated) continue
        if (unit.type === "garrison") continue

        if (unit.type === "combat" || unit.combat > 0) {
            if (unit.type === "cavalry" && unit.isGuardCavalry) {
                combatCount += 2
            } else {
                combatCount += 1
            }
        } else {
            nonCombatCount++
        }
    }

    return combatCount <= 2
}

exports.revealUnknownUnit = revealUnknownUnit
exports.applyDisorganizedModifier = applyDisorganizedModifier
exports.applyIsolatedModifier = applyIsolatedModifier
exports.applyCutSupplyModifier = applyCutSupplyModifier
exports.canUnitAct = canUnitAct
exports.canUnitMove = canUnitMove
exports.canUnitAttack = canUnitAttack
exports.canUnitRetreat = canUnitRetreat
exports.getUnitZOCFlag = getUnitZOCFlag
exports.getMaxStackSize = getMaxStackSize
exports.checkStackLimit = checkStackLimit
