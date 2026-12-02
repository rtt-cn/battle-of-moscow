"use strict"

function getHexNeighbors(hex) {
    const q = parseInt(hex.slice(0, 2))
    const r = parseInt(hex.slice(2, 4))
    const directions = [
        [1, 0], [1, -1], [0, -1],
        [-1, 0], [-1, 1], [0, 1]
    ]
    return directions.map(([dq, dr]) =>
        String(q + dq).padStart(2, '0') + String(r + dr).padStart(2, '0')
    )
}

function hexDistance(hex1, hex2) {
    const q1 = parseInt(hex1.slice(0, 2))
    const r1 = parseInt(hex1.slice(2, 4))
    const q2 = parseInt(hex2.slice(0, 2))
    const r2 = parseInt(hex2.slice(2, 4))
    return Math.max(Math.abs(q1 - q2), Math.abs(r1 - r2), Math.abs((q1 + r1) - (q2 + r2)))
}

function isEnemyZOC(unit, hex, units) {
    const neighbors = getHexNeighbors(hex)
    for (let neighbor of neighbors) {
        const unitsInNeighbor = units.filter(u => u.hex === neighbor && !u.eliminated)
        for (let enemy of unitsInNeighbor) {
            if (enemy.side !== unit.side && !enemy.isConfused && !enemy.isIsolated) {
                return true
            }
        }
    }
    return false
}

function getMoveCost(unit, fromHex, toHex, terrain, weather, units) {
    let cost = terrain.moveCost

    if (terrain.isRoad && terrain.roadLevel === 2) {
        if (weather === "rain" || weather === "snow") {
            cost = 1
        }
    }

    if (weather === "snow" && terrain.id === "swamp") {
        cost = 2
    }

    if (unit.isConfused) {
        cost = Math.ceil(cost * 1.5)
    }

    if (isEnemyZOC(unit, toHex, units)) {
        cost += 3
    }

    return cost
}

function canUnitMove(unit) {
    if (unit.isConfused) return false
    if (unit.isIsolated) return false
    if (unit.moved) return false
    if (unit.movement === 0) return false
    if (unit.eliminated) return false
    return true
}

function canUnitAttack(unit) {
    if (unit.isConfused) return false
    if (unit.eliminated) return false
    if (unit.attacked) return false
    if (unit.combat === 0) return false
    return true
}

function canReactionMove(unit, weather) {
    if (weather === "rain") return false
    if (unit.isConfused || unit.isIsolated || unit.isCutSupply) return false
    if (unit.moved || unit.attacked) return false
    if (unit.movement === 0) return false
    return true
}

function getRaidTargets(unit, units) {
    const neighbors = getHexNeighbors(unit.hex)
    const targets = []

    for (let hex of neighbors) {
        const enemies = units.filter(u => u.hex === hex && u.side !== unit.side && !u.eliminated)
        if (enemies.length > 0) {
            const terrain = { id: "plains" }
            if (!terrain.isLake) {
                targets.push(hex)
            }
        }
    }

    return targets
}

exports.getHexNeighbors = getHexNeighbors
exports.hexDistance = hexDistance
exports.isEnemyZOC = isEnemyZOC
exports.getMoveCost = getMoveCost
exports.canUnitMove = canUnitMove
exports.canUnitAttack = canUnitAttack
exports.canReactionMove = canReactionMove
exports.getRaidTargets = getRaidTargets
