"use strict"

function checkStrategicVictory(game) {
    if (game.turn < 10) {
        if (game.lossMarkers >= 12) {
            return { winner: "german", type: "strategic", reason: "苏联损失标记达到12" }
        }
    }
    return null
}

function checkSovietStrategicVictory(game) {
    if (game.lossMarkers < 12) {
        const germanUnitsDestroyed = game.units.filter(u => u.side === "German" && u.eliminated && u.type !== "supply").length
        if (germanUnitsDestroyed >= 26) {
            return { winner: "soviet", type: "strategic", reason: "德军损失26个单位" }
        }
    }
    return null
}

function countGermanHeldCities(units) {
    let count = 0
    const cities = [
        { hex: "0113", name: "斯摩棱斯克" },
        { hex: "2510", name: "莫斯科", weight: 2 }
    ]

    for (let city of cities) {
        const unitsInCity = units.filter(u => u.hex === city.hex && !u.eliminated)
        const germanInCity = unitsInCity.some(u => u.side === "German")
        if (germanInCity) {
            count += city.weight || 1
        }
    }

    return count
}

function calculateVictoryPoints(game) {
    let sovietLosses = game.lossMarkers || 0

    const germanUnitsDestroyed = game.units.filter(u => u.side === "German" && u.eliminated && u.type !== "supply").length

    if (germanUnitsDestroyed >= 26) {
        sovietLosses -= 3
    } else if (germanUnitsDestroyed >= 20) {
        sovietLosses -= 2
    } else if (germanUnitsDestroyed >= 10) {
        sovietLosses -= 1
    }

    const germanCitiesHeld = countGermanHeldCities(game.units)
    sovietLosses += germanCitiesHeld

    return sovietLosses
}

function determineVictory(game) {
    const strategicVictory = checkStrategicVictory(game)
    if (strategicVictory) {
        return strategicVictory
    }

    const sovietStrategicVictory = checkSovietStrategicVictory(game)
    if (sovietStrategicVictory) {
        return sovietStrategicVictory
    }

    const victoryPoints = calculateVictoryPoints(game)

    let result
    if (victoryPoints <= 3) {
        result = { winner: "soviet", type: "campaign", level: "战役胜利", points: victoryPoints }
    } else if (victoryPoints <= 6) {
        result = { winner: "soviet", type: "campaign", level: "战术胜利", points: victoryPoints }
    } else if (victoryPoints <= 9) {
        result = { winner: "draw", type: "campaign", level: "平局", points: victoryPoints }
    } else if (victoryPoints <= 12) {
        result = { winner: "german", type: "campaign", level: "战术胜利", points: victoryPoints }
    } else {
        result = { winner: "german", type: "campaign", level: "战役胜利", points: victoryPoints }
    }

    return result
}

function getTurnDate(turn) {
    const dates = [
        "1941年10月初",
        "1941年10月中旬",
        "1941年10月下旬",
        "1941年11月初",
        "1941年11月中旬",
        "1941年11月下旬",
        "1941年12月初",
        "1941年12月中旬",
        "1941年12月下旬",
        "1942年1月初"
    ]
    if (turn >= 1 && turn <= dates.length) {
        return dates[turn - 1]
    }
    return "Unknown"
}

function isGameOver(game) {
    if (game.turn >= 10) return true
    if (checkStrategicVictory(game)) return true
    return false
}

exports.checkStrategicVictory = checkStrategicVictory
exports.checkSovietStrategicVictory = checkSovietStrategicVictory
exports.countGermanHeldCities = countGermanHeldCities
exports.calculateVictoryPoints = calculateVictoryPoints
exports.determineVictory = determineVictory
exports.getTurnDate = getTurnDate
exports.isGameOver = isGameOver
