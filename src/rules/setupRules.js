"use strict"

const { GERMAN, SOVIET, MAX_TURNS } = require('../config/constants')
const { SPECIAL_HEXES } = require('../config/unitData')

function setupInitialUnits(game) {
    game.units = []
    game.turn = 1
    game.phase = "setup"
    game.state = "setup"
    game.weather = "clear"
    game.lossMarkers = 0
    game.willMarkers = []
    game.sovietWillRevealed = false
}

function drawSovietWillMarker(game) {
    const willValue = Math.floor(Math.random() * 6) + 1
    game.willMarkers.push({
        value: willValue,
        revealed: false,
        side: SOVIET
    })
    return willValue
}

function revealSovietWillMarker(game, index) {
    if (game.willMarkers[index]) {
        game.willMarkers[index].revealed = true
    }
}

function checkSurrender(game) {
    const unrevealedMarkers = game.willMarkers.filter(m => !m.revealed)
    if (unrevealedMarkers.length === 0) {
        const totalLosses = game.lossMarkers || 0
        const threshold = game.willMarkers.reduce((sum, m) => sum + m.value, 0)
        if (totalLosses >= threshold) {
            return true
        }
    }
    return false
}

function isUnitInSupply(unit, game) {
    if (unit.side === GERMAN) {
        return checkGermanSupplyLine(unit, game)
    } else {
        return checkSovietSupplyLine(unit, game)
    }
}

function checkGermanSupplyLine(unit, game) {
    const supplyHexes = ["0000", "0100", "0200", "0300"]
    if (supplyHexes.some(h => unit.hex.startsWith(h.substring(0, 2)))) {
        return true
    }

    if (unit.isSupply) return true

    if (unit.isCutSupply) return false

    let pathLength = 0
    let currentHex = unit.hex
    const visited = new Set()

    while (pathLength < 30) {
        if (visited.has(currentHex)) break
        visited.add(currentHex)

        const neighbors = getHexNeighbors(currentHex)
        let foundPath = false

        for (let neighbor of neighbors) {
            if (supplyHexes.some(h => neighbor.startsWith(h.substring(0, 2)))) {
                return true
            }

            const unitsInNeighbor = game.units.filter(u => u.hex === neighbor && !u.eliminated)
            const supplyUnit = unitsInNeighbor.find(u => u.isSupply && u.side === GERMAN)

            if (supplyUnit) {
                return true
            }

            const enemyUnits = unitsInNeighbor.filter(u => u.side !== GERMAN)
            if (enemyUnits.length === 0) {
                currentHex = neighbor
                foundPath = true
                pathLength++
                break
            }
        }

        if (!foundPath) break
    }

    return false
}

function checkSovietSupplyLine(unit, game) {
    if (unit.hex.startsWith("31")) return true
    if (unit.hex === SPECIAL_HEXES.MOSCOW || unit.hex === SPECIAL_HEXES.TULA) return true
    if (unit.isFactory) return true
    if (unit.type === "garrison") return true

    return false
}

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

function updateSupplyStatus(game) {
    for (let unit of game.units) {
        if (unit.eliminated) continue

        const inSupply = isUnitInSupply(unit, game)

        if (!inSupply && unit.side === GERMAN) {
            unit.isCutSupply = true
        } else if (!inSupply && unit.side === SOVIET) {
            unit.isCutSupply = true
        }
    }
}

function consumeSupplyUnit(unit) {
    if (unit.consumeMode) {
        unit.eliminated = true
        return true
    }
    return false
}

function activateSupplyConsumeMode(unit) {
    unit.consumeMode = true
}

exports.setupInitialUnits = setupInitialUnits
exports.drawSovietWillMarker = drawSovietWillMarker
exports.revealSovietWillMarker = revealSovietWillMarker
exports.checkSurrender = checkSurrender
exports.isUnitInSupply = isUnitInSupply
exports.checkGermanSupplyLine = checkGermanSupplyLine
exports.checkSovietSupplyLine = checkSovietSupplyLine
exports.updateSupplyStatus = updateSupplyStatus
exports.consumeSupplyUnit = consumeSupplyUnit
exports.activateSupplyConsumeMode = activateSupplyConsumeMode
