"use strict"

const TERRAIN_DATA = {
    plains: { id: "plains", name: "平地", moveCost: 1, defenseBonus: 0, attackBonus: 0, armorPenalty: false, forbidInfiltrate: false, isRoad: false, isBorder: false },
    forest: { id: "forest", name: "森林", moveCost: 2, defenseBonus: 1, attackBonus: 0, armorPenalty: false, forbidInfiltrate: false, isRoad: false, isBorder: false },
    swamp: { id: "swamp", name: "湿地", moveCost: 3, defenseBonus: 0, attackBonus: 0, armorPenalty: false, forbidInfiltrate: false, isRoad: false, isBorder: false },
    town: { id: "town", name: "城镇", moveCost: 1, defenseBonus: 2, attackBonus: 0, armorPenalty: true, forbidInfiltrate: false, isRoad: false, isBorder: false },
    city: { id: "city", name: "都市", moveCost: 1, defenseBonus: 2, attackBonus: 0, armorPenalty: true, forbidInfiltrate: false, isRoad: false, isBorder: false },
    mountain: { id: "mountain", name: "山地", moveCost: 3, defenseBonus: 2, attackBonus: 0, armorPenalty: false, forbidInfiltrate: false, isRoad: false, isBorder: false },
    position: { id: "position", name: "阵地", moveCost: 2, defenseBonus: 2, attackBonus: 0, armorPenalty: false, forbidInfiltrate: true, isRoad: false, isBorder: false },
    road1: { id: "road1", name: "一级道路", moveCost: 0.5, defenseBonus: 0, attackBonus: 0, armorPenalty: false, forbidInfiltrate: false, isRoad: true, roadLevel: 1, isBorder: false },
    road2: { id: "road2", name: "二级道路", moveCost: 0.5, defenseBonus: 0, attackBonus: 0, armorPenalty: false, forbidInfiltrate: false, isRoad: true, roadLevel: 2, isBorder: false },
    river: { id: "river", name: "河流", moveCost: 0, defenseBonus: 0, attackBonus: 0, armorPenalty: false, forbidInfiltrate: false, isRoad: false, isBorder: true, attackPenalty: 0.5 },
    lake: { id: "lake", name: "湖泊", moveCost: 0, defenseBonus: 0, attackBonus: 0, armorPenalty: false, forbidInfiltrate: false, isRoad: false, isBorder: true, isLake: true, noZOC: true }
}

function getTerrainByLayers(layers) {
    if (!layers || !Array.isArray(layers)) return TERRAIN_DATA.plains

    for (let layer of layers) {
        if (TERRAIN_DATA[layer]) return TERRAIN_DATA[layer]
    }
    return TERRAIN_DATA.plains
}

function getTerrainDefenseBonus(terrain) {
    return terrain.defenseBonus || 0
}

function getTerrainMoveCost(terrain, weather) {
    let cost = terrain.moveCost

    if (weather === "snow" && terrain.id === "swamp") {
        return TERRAIN_DATA.forest.moveCost
    }

    if (terrain.isRoad && terrain.roadLevel === 2) {
        if (weather === "rain" || weather === "snow") {
            return TERRAIN_DATA.plains.moveCost
        }
    }

    return cost
}

function getArmorPenalty(unit, terrain) {
    if (terrain.armorPenalty && (unit.type === "armor" || unit.type === "tank")) {
        return true
    }
    return false
}

exports.TERRAIN = TERRAIN_DATA
exports.getTerrainByLayers = getTerrainByLayers
exports.getTerrainDefenseBonus = getTerrainDefenseBonus
exports.getTerrainMoveCost = getTerrainMoveCost
exports.getArmorPenalty = getArmorPenalty
