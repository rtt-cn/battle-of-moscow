"use strict"

const TERRAIN = {
    PLAINS: {
        id: "plains",
        name: "平地",
        moveCost: 1,
        defenseBonus: 0,
        attackBonus: 0,
        armorPenalty: false,
        forbidInfiltrate: false,
        isRoad: false,
        isBorder: false
    },
    FOREST: {
        id: "forest",
        name: "森林",
        moveCost: 2,
        defenseBonus: 1,
        attackBonus: 0,
        armorPenalty: false,
        forbidInfiltrate: false,
        isRoad: false,
        isBorder: false
    },
    SWAMP: {
        id: "swamp",
        name: "湿地",
        moveCost: 3,
        defenseBonus: 0,
        attackBonus: 0,
        armorPenalty: false,
        forbidInfiltrate: false,
        isRoad: false,
        isBorder: false
    },
    TOWN: {
        id: "town",
        name: "城镇",
        moveCost: 1,
        defenseBonus: 2,
        attackBonus: 0,
        armorPenalty: true,
        forbidInfiltrate: false,
        isRoad: false,
        isBorder: false
    },
    CITY: {
        id: "city",
        name: "都市",
        moveCost: 1,
        defenseBonus: 2,
        attackBonus: 0,
        armorPenalty: true,
        forbidInfiltrate: false,
        isRoad: false,
        isBorder: false
    },
    MOUNTAIN: {
        id: "mountain",
        name: "山地",
        moveCost: 3,
        defenseBonus: 2,
        attackBonus: 0,
        armorPenalty: false,
        forbidInfiltrate: false,
        isRoad: false,
        isBorder: false
    },
    POSITION: {
        id: "position",
        name: "阵地",
        moveCost: 2,
        defenseBonus: 2,
        attackBonus: 0,
        armorPenalty: false,
        forbidInfiltrate: true,
        isRoad: false,
        isBorder: false
    },
    ROAD1: {
        id: "road1",
        name: "一级道路",
        moveCost: 0.5,
        defenseBonus: 0,
        attackBonus: 0,
        armorPenalty: false,
        forbidInfiltrate: false,
        isRoad: true,
        roadLevel: 1,
        isBorder: false
    },
    ROAD2: {
        id: "road2",
        name: "二级道路",
        moveCost: 0.5,
        defenseBonus: 0,
        attackBonus: 0,
        armorPenalty: false,
        forbidInfiltrate: false,
        isRoad: true,
        roadLevel: 2,
        isBorder: false
    },
    RIVER: {
        id: "river",
        name: "河流",
        moveCost: 0,
        defenseBonus: 0,
        attackBonus: 0,
        armorPenalty: false,
        forbidInfiltrate: false,
        isRoad: false,
        isBorder: true,
        attackPenalty: 0.5
    },
    LAKE: {
        id: "lake",
        name: "湖泊",
        moveCost: 0,
        defenseBonus: 0,
        attackBonus: 0,
        armorPenalty: false,
        forbidInfiltrate: false,
        isRoad: false,
        isBorder: true,
        isLake: true,
        noZOC: true
    }
}

const TERRAIN_BY_LAYER = {
    "plains": TERRAIN.PLAINS,
    "forest": TERRAIN.FOREST,
    "swamp": TERRAIN.SWAMP,
    "town": TERRAIN.TOWN,
    "city": TERRAIN.CITY,
    "mountain": TERRAIN.MOUNTAIN,
    "position": TERRAIN.POSITION,
    "road1": TERRAIN.ROAD1,
    "road2": TERRAIN.ROAD2,
    "river": TERRAIN.RIVER,
    "lake": TERRAIN.LAKE
}

function getTerrainByLayers(layers) {
    if (!layers || !Array.isArray(layers)) return TERRAIN.PLAINS
    for (let layer of layers) {
        if (TERRAIN_BY_LAYER[layer]) return TERRAIN_BY_LAYER[layer]
    }
    return TERRAIN.PLAINS
}

exports.TERRAIN = TERRAIN
exports.TERRAIN_BY_LAYER = TERRAIN_BY_LAYER
exports.getTerrainByLayers = getTerrainByLayers
