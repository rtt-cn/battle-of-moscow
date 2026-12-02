"use strict"

const { TERRAIN, getTerrainByLayers } = require('../config/terrainData')
const { getUnitZOCFlag } = require('./unitRules')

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

function isEnemyZOC(unit, hex, game) {
    const neighbors = getHexNeighbors(hex)
    for (let neighbor of neighbors) {
        const unitsInNeighbor = game.units.filter(u => u.hex === neighbor && !u.eliminated)
        for (let enemy of unitsInNeighbor) {
            if (enemy.side !== unit.side && getUnitZOCFlag(enemy)) {
                return true
            }
        }
    }
    return false
}

function calculateMoveCost(unit, fromHex, toHex, terrain, weather, isInfiltrating) {
    let cost = terrain.moveCost

    if (isInfiltrating) {
        if (terrain.isRoad) {
            cost = terrain.moveCost
        }
    }

    if (unit.isConfused) {
        cost = Math.ceil(cost * 1.5)
    } else if (unit.isIsolated) {
        cost = Math.ceil(cost * 2)
    } else if (unit.isCutSupply) {
        cost = Math.ceil(cost * 1.5)
    }

    if (weather === "snow" && terrain.id === "swamp") {
        cost = TERRAIN.FOREST.moveCost
    }

    if (terrain.isRoad && terrain.roadLevel === 2) {
        if (weather === "rain" || weather === "snow") {
            cost = terrain.moveCost
        }
    }

    if (isEnemyZOC(unit, toHex, { units: game.units })) {
        cost += 3
    }

    return cost
}

function canUnitMoveTo(unit, targetHex, game) {
    if (!canUnitMove(unit)) return false

    if (unit.isConfused) return false

    if (unit.type === "katyusha") return false

    if (unit.movement === 0) return false

    return true
}

function canStackMove(units) {
    if (units.length === 0) return true

    const firstUnit = units[0]
    const firstMovement = firstUnit.movementRemaining

    for (let unit of units) {
        if (unit.movementRemaining !== firstMovement) {
            return false
        }
        if (unit.side !== firstUnit.side) {
            return false
        }
    }

    return true
}

function executeMove(unit, targetHex, cost) {
    unit.hex = targetHex
    unit.movementRemaining -= cost
    if (unit.movementRemaining < 0) unit.movementRemaining = 0
    unit.moved = true
}

function getRetreatPath(unit, defenderHex, game) {
    const neighbors = getHexNeighbors(defenderHex)
    const validHexes = []

    for (let hex of neighbors) {
        if (hex === defenderHex) continue
        if (!game.mapTiles || game.mapTiles.some(t => t.displayCoord === hex)) {
            validHexes.push(hex)
        }
    }

    return validHexes
}

function applyPostAdvance(unit, targetHex, game) {
    const neighbors = getHexNeighbors(targetHex)
    for (let neighbor of neighbors) {
        const enemies = game.units.filter(u => u.hex === neighbor && u.side !== unit.side)
        if (enemies.length > 0) {
            return false
        }
    }
    return true
}

function isReactionMoveAllowed(unit, currentPhase, weather) {
    if (weather === "rain") return false

    if (unit.isConfused || unit.isIsolated || unit.isCutSupply) return false

    return true
}

function getBreakthroughMoveCost(unit) {
    return Math.ceil(unit.movementRemaining / 2)
}

exports.getHexNeighbors = getHexNeighbors
exports.isEnemyZOC = isEnemyZOC
exports.calculateMoveCost = calculateMoveCost
exports.canUnitMoveTo = canUnitMoveTo
exports.canStackMove = canStackMove
exports.executeMove = executeMove
exports.getRetreatPath = getRetreatPath
exports.applyPostAdvance = applyPostAdvance
exports.isReactionMoveAllowed = isReactionMoveAllowed
exports.getBreakthroughMoveCost = getBreakthroughMoveCost
