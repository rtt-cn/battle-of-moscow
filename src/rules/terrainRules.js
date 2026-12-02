"use strict"

const { TERRAIN, getTerrainByLayers } = require('../config/terrainData')

function getTerrainDefenseBonus(terrain) {
    return terrain.defenseBonus || 0
}

function getTerrainAttackBonus(terrain) {
    return terrain.attackBonus || 0
}

function getTerrainMoveCost(terrain, weather) {
    let cost = terrain.moveCost

    if (weather === "snow" && terrain.id === "swamp") {
        return TERRAIN.FOREST.moveCost
    }

    if (terrain.isRoad && terrain.roadLevel === 2) {
        if (weather === "rain" || weather === "snow") {
            return TERRAIN.PLAINS.moveCost
        }
    }

    return cost
}

function canUnitEnterTerrain(unit, terrain, isInfiltrating) {
    if (isInfiltrating && terrain.forbidInfiltrate) {
        return false
    }
    return true
}

function getArmorPenalty(unit, terrain) {
    if (terrain.armorPenalty && unit.type === "armor") {
        return true
    }
    return false
}

function isRoadPrivileged(terrain, weather) {
    if (!terrain.isRoad) return false
    if (terrain.roadLevel === 2 && (weather === "rain" || weather === "snow")) {
        return false
    }
    return true
}

function isRiverCrossing(fromHex, toHex, game) {
    return false
}

function isLakeCrossing(fromHex, toHex) {
    return false
}

function applyTerrainAttackModifier(attackPower, terrain, isRiverCrossing) {
    if (isRiverCrossing && terrain.isBorder) {
        return Math.floor(attackPower * 0.5)
    }
    return attackPower
}

function applyTerrainDefenseModifier(defensePower, terrain) {
    return defensePower + getTerrainDefenseBonus(terrain)
}

exports.getTerrainByLayers = getTerrainByLayers
exports.getTerrainDefenseBonus = getTerrainDefenseBonus
exports.getTerrainAttackBonus = getTerrainAttackBonus
exports.getTerrainMoveCost = getTerrainMoveCost
exports.canUnitEnterTerrain = canUnitEnterTerrain
exports.getArmorPenalty = getArmorPenalty
exports.isRoadPrivileged = isRoadPrivileged
exports.isRiverCrossing = isRiverCrossing
exports.isLakeCrossing = isLakeCrossing
exports.applyTerrainAttackModifier = applyTerrainAttackModifier
exports.applyTerrainDefenseModifier = applyTerrainDefenseModifier
