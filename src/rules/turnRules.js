"use strict"

const { MAX_TURNS, WEATHER_CLEAR, WEATHER_RAIN, WEATHER_SNOW, WEATHER_FROZEN, TURN_DATES } = require('../config/constants')
const { SPECIAL_HEXES } = require('../config/unitData')

function rollWeather() {
    const dice = Math.floor(Math.random() * 6) + 1
    if (dice <= 2) return WEATHER_CLEAR
    if (dice <= 4) return WEATHER_RAIN
    if (dice <= 5) return WEATHER_SNOW
    return WEATHER_FROZEN
}

function determineWeather(turn) {
    if (turn <= 3) {
        return WEATHER_CLEAR
    } else if (turn <= 6) {
        return rollWeather()
    } else {
        return WEATHER_SNOW
    }
}

function advanceTurn(game) {
    if (game.turn >= MAX_TURNS) {
        return false
    }
    game.turn++
    game.weather = determineWeather(game.turn)
    game.phase = "german_supply"
    game.state = "german_supply"
    game.active = "German"
    resetUnitActions(game)
    return true
}

function resetUnitActions(game) {
    for (let unit of game.units) {
        unit.moved = false
        unit.attacked = false
        unit.movementRemaining = unit.movement
        if (unit.isConfused) {
            unit.isConfused = false
        }
        unit.isTrackWorn = false
        unit.isRepaired = false
    }
}

function checkStrategicVictory(game) {
    if (game.turn < MAX_TURNS) {
        if (game.lossMarkers >= 12) {
            return "german_strategic"
        }
    }

    if (game.turn >= MAX_TURNS) {
        const sovietWins = checkSovietStrategicVictory(game)
        if (sovietWins) return "soviet_strategic"
    }

    return null
}

function checkSovietStrategicVictory(game) {
    if (game.lossMarkers < 12) {
        const canTraceSupply = traceSupplyLine(game, "Soviet")
        if (canTraceSupply) {
            return true
        }
    }
    return false
}

function traceSupplyLine(game, side) {
    const startHexes = side === "Soviet" ? ["31"] : ["00", "01", "02", "03"]
    const enemySide = side === "Soviet" ? "German" : "Soviet"

    let reachedEnemyEdge = false

    for (let unit of game.units) {
        if (unit.side === enemySide) {
            for (let start of startHexes) {
                if (unit.hex.startsWith(start)) {
                    return false
                }
            }
        }
    }

    return true
}

function calculateVictoryPoints(game) {
    let sovietLosses = game.lossMarkers || 0

    const germanUnitsDestroyed = game.units.filter(u =>
        u.side === "German" && u.eliminated && u.type !== "supply"
    ).length

    if (germanUnitsDestroyed >= 26) {
        sovietLosses -= 3
    } else if (germanUnitsDestroyed >= 20) {
        sovietLosses -= 2
    } else if (germanUnitsDestroyed >= 10) {
        sovietLosses -= 1
    }

    const germanCitiesHeld = countGermanHeldCities(game)
    sovietLosses += germanCitiesHeld

    return sovietLosses
}

function countGermanHeldCities(game) {
    let count = 0
    const cities = [
        { hex: "0113", name: "斯摩棱斯克" },
        { hex: "2510", name: "莫斯科", weight: 2 }
    ]

    for (let city of cities) {
        const unitsInCity = game.units.filter(u => u.hex === city.hex && !u.eliminated)
        const germanInCity = unitsInCity.some(u => u.side === "German")
        if (germanInCity) {
            count += city.weight || 1
        }
    }

    return count
}

function determineVictory(game) {
    const strategicVictory = checkStrategicVictory(game)
    if (strategicVictory) {
        return {
            type: "strategic",
            winner: strategicVictory,
            details: getVictoryDetails(strategicVictory, game)
        }
    }

    const victoryPoints = calculateVictoryPoints(game)

    let result
    if (victoryPoints <= 3) {
        result = "soviet_campaign"
    } else if (victoryPoints <= 6) {
        result = "soviet_tactical"
    } else if (victoryPoints <= 9) {
        result = "draw"
    } else if (victoryPoints <= 12) {
        result = "german_tactical"
    } else {
        result = "german_campaign"
    }

    return {
        type: "campaign",
        winner: result,
        details: getVictoryDetails(result, game),
        victoryPoints: victoryPoints
    }
}

function getVictoryDetails(result, game) {
    const details = {
        germanUnitsDestroyed: game.units.filter(u => u.side === "German" && u.eliminated).length,
        sovietLossMarkers: game.lossMarkers || 0,
        turnReached: game.turn,
        weather: game.weather
    }
    return details
}

function getTurnDate(turn) {
    if (turn >= 1 && turn <= TURN_DATES.length) {
        return TURN_DATES[turn - 1]
    }
    return "Unknown"
}

function isGameOver(game) {
    if (game.turn >= MAX_TURNS) {
        return true
    }
    if (checkStrategicVictory(game)) {
        return true
    }
    return false
}

function getNextPhase(currentPhase) {
    const phaseOrder = [
        "german_supply",
        "german_move",
        "german_combat",
        "german_breakthrough",
        "soviet_supply",
        "soviet_move",
        "soviet_combat",
        "soviet_breakthrough"
    ]

    const currentIndex = phaseOrder.indexOf(currentPhase)
    if (currentIndex === -1 || currentIndex === phaseOrder.length - 1) {
        return null
    }
    return phaseOrder[currentIndex + 1]
}

function advancePhase(game) {
    const nextPhase = getNextPhase(game.phase)
    if (nextPhase) {
        game.phase = nextPhase
        game.state = nextPhase
    } else {
        advanceTurn(game)
    }
}

exports.determineWeather = determineWeather
exports.rollWeather = rollWeather
exports.advanceTurn = advanceTurn
exports.resetUnitActions = resetUnitActions
exports.checkStrategicVictory = checkStrategicVictory
exports.calculateVictoryPoints = calculateVictoryPoints
exports.determineVictory = determineVictory
exports.getTurnDate = getTurnDate
exports.isGameOver = isGameOver
exports.getNextPhase = getNextPhase
exports.advancePhase = advancePhase
