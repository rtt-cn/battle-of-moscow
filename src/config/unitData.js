"use strict"

const { GERMAN, SOVIET, UNIT_TYPES, MOVE_TYPES } = require('./constants')

const GERMAN_UNITS = [
    { id: "GE1SS", name: "党卫军第1警卫旗队装甲师", combat: 6, movement: 10, type: UNIT_TYPES.ARMOR, moveType: MOVE_TYPES.VEHICLE, isArmor: true, startHex: "2403" },
    { id: "GE2SS", name: "党卫军第2帝国装甲师", combat: 6, movement: 10, type: UNIT_TYPES.ARMOR, moveType: MOVE_TYPES.VEHICLE, isArmor: true, startHex: "2403" },
    { id: "GE3SS", name: "党卫军第3骷髅装甲师", combat: 6, movement: 10, type: UNIT_TYPES.ARMOR, moveType: MOVE_TYPES.VEHICLE, isArmor: true, startHex: "2304" },
    { id: "GE5SS", name: "党卫军第5维京师", combat: 5, movement: 10, type: UNIT_TYPES.MECHANIZED, moveType: MOVE_TYPES.VEHICLE, isArmor: false, startHex: "2304" },
    { id: "GE1Pz", name: "德军第1装甲师", combat: 5, movement: 10, type: UNIT_TYPES.ARMOR, moveType: MOVE_TYPES.VEHICLE, isArmor: true, startHex: "2205" },
    { id: "GE2Pz", name: "德军第2装甲师", combat: 5, movement: 10, type: UNIT_TYPES.ARMOR, moveType: MOVE_TYPES.VEHICLE, isArmor: true, startHex: "2205" },
    { id: "GE3Pz", name: "德军第3装甲师", combat: 4, movement: 10, type: UNIT_TYPES.ARMOR, moveType: MOVE_TYPES.VEHICLE, isArmor: true, startHex: "2106" },
    { id: "GE4Pz", name: "德军第4装甲师", combat: 4, movement: 10, type: UNIT_TYPES.ARMOR, moveType: MOVE_TYPES.VEHICLE, isArmor: true, startHex: "2106" },
    { id: "GE10SS", name: "党卫军第10福尔克装甲师", combat: 4, movement: 10, type: UNIT_TYPES.ARMOR, moveType: MOVE_TYPES.VEHICLE, isArmor: true, startHex: "2006" },
    { id: "GE11Pz", name: "德军第11装甲师", combat: 4, movement: 10, type: UNIT_TYPES.ARMOR, moveType: MOVE_TYPES.VEHICLE, isArmor: true, startHex: "2006" },
    { id: "GE17Pz", name: "德军第17装甲师", combat: 4, movement: 10, type: UNIT_TYPES.ARMOR, moveType: MOVE_TYPES.VEHICLE, isArmor: true, startHex: "1907" },
    { id: "GE19Pz", name: "德军第19装甲师", combat: 4, movement: 10, type: UNIT_TYPES.ARMOR, moveType: MOVE_TYPES.VEHICLE, isArmor: true, startHex: "1907" },
    { id: "GE20Pz", name: "德军第20装甲师", combat: 3, movement: 10, type: UNIT_TYPES.ARMOR, moveType: MOVE_TYPES.VEHICLE, isArmor: true, startHex: "1808" },
    { id: "GD", name: "大德意志摩托化步兵师", combat: 5, movement: 8, type: UNIT_TYPES.MECHANIZED, moveType: MOVE_TYPES.VEHICLE, isArmor: false, startHex: "2106" },
    { id: "GE1Inf", name: "德军第1步兵师", combat: 3, movement: 6, type: UNIT_TYPES.INFANTRY, moveType: MOVE_TYPES.FOOT, isArmor: false, startHex: "2304" },
    { id: "GE2Inf", name: "德军第2步兵师", combat: 3, movement: 6, type: UNIT_TYPES.INFANTRY, moveType: MOVE_TYPES.FOOT, isArmor: false, startHex: "2205" },
    { id: "GE113Inf", name: "德军第113步兵师", combat: 3, movement: 6, type: UNIT_TYPES.INFANTRY, moveType: MOVE_TYPES.FOOT, isArmor: false, startHex: "2106" },
    { id: "GE258Inf", name: "德军第258步兵师", combat: 3, movement: 6, type: UNIT_TYPES.INFANTRY, moveType: MOVE_TYPES.FOOT, isArmor: false, startHex: "2006" },
    { id: "GE293Inf", name: "德军第293步兵师", combat: 3, movement: 6, type: UNIT_TYPES.INFANTRY, moveType: MOVE_TYPES.FOOT, isArmor: false, startHex: "1907" },
    { id: "GESUP1", name: "德军补给单位1", combat: 0, movement: 6, type: UNIT_TYPES.SUPPLY, moveType: MOVE_TYPES.VEHICLE, isArmor: false, isSupply: true, startHex: "2403" },
    { id: "GESUP2", name: "德军补给单位2", combat: 0, movement: 6, type: UNIT_TYPES.SUPPLY, moveType: MOVE_TYPES.VEHICLE, isArmor: false, isSupply: true, startHex: "2403" }
]

const SOVIET_UNKNOWN_UNITS = [
    { id: "SUSniper1", name: "苏军狙击兵1", combat: 3, movement: 5, type: UNIT_TYPES.SNIPER, moveType: MOVE_TYPES.FOOT, isUnknown: true, realCombat: 3, startHex: "2510" },
    { id: "SUSniper2", name: "苏军狙击兵2", combat: 3, movement: 5, type: UNIT_TYPES.SNIPER, moveType: MOVE_TYPES.FOOT, isUnknown: true, realCombat: 3, startHex: "2510" },
    { id: "SUSniper3", name: "苏军狙击兵3", combat: 3, movement: 5, type: UNIT_TYPES.SNIPER, moveType: MOVE_TYPES.FOOT, isUnknown: true, realCombat: 3, startHex: "2510" },
    { id: "SUCav1", name: "苏军近卫骑兵军1", combat: 4, movement: 12, type: UNIT_TYPES.CAVALRY, moveType: MOVE_TYPES.FOOT, isUnknown: true, realCombat: 4, isGuardCavalry: true, startHex: "2510" },
    { id: "SUCav2", name: "苏军近卫骑兵军2", combat: 4, movement: 12, type: UNIT_TYPES.CAVALRY, moveType: MOVE_TYPES.FOOT, isUnknown: true, realCombat: 4, isGuardCavalry: true, startHex: "2510" },
    { id: "SUTank1", name: "苏军坦克军1", combat: 3, movement: 8, type: UNIT_TYPES.ARMOR, moveType: MOVE_TYPES.VEHICLE, isUnknown: true, realCombat: 3, startHex: "2410" },
    { id: "SUTank2", name: "苏军坦克军2", combat: 3, movement: 8, type: UNIT_TYPES.ARMOR, moveType: MOVE_TYPES.VEHICLE, isUnknown: true, realCombat: 3, startHex: "2410" },
    { id: "SUTank3", name: "苏军坦克军3", combat: 3, movement: 8, type: UNIT_TYPES.ARMOR, moveType: MOVE_TYPES.VEHICLE, isUnknown: true, realCombat: 3, startHex: "2410" }
]

const SOVIET_KNOWN_UNITS = [
    { id: "SU1GD", name: "苏军近卫第1集团军", combat: 5, movement: 6, type: UNIT_TYPES.INFANTRY, moveType: MOVE_TYPES.FOOT, isArmor: false, startHex: "2510" },
    { id: "SU3GD", name: "苏军近卫第3集团军", combat: 5, movement: 6, type: UNIT_TYPES.INFANTRY, moveType: MOVE_TYPES.FOOT, isArmor: false, startHex: "2510" },
    { id: "SU5GD", name: "苏军近卫第5集团军", combat: 4, movement: 6, type: UNIT_TYPES.INFANTRY, moveType: MOVE_TYPES.FOOT, isArmor: false, startHex: "2410" },
    { id: "SU50", name: "苏军第50集团军", combat: 4, movement: 6, type: UNIT_TYPES.INFANTRY, moveType: MOVE_TYPES.FOOT, isArmor: false, startHex: "2410" },
    { id: "SU3Tank", name: "苏军第3坦克集团军", combat: 5, movement: 8, type: UNIT_TYPES.ARMOR, moveType: MOVE_TYPES.VEHICLE, isArmor: true, startHex: "2310" },
    { id: "SU5Tank", name: "苏军第5坦克集团军", combat: 5, movement: 8, type: UNIT_TYPES.ARMOR, moveType: MOVE_TYPES.VEHICLE, isArmor: true, startHex: "2310" },
    { id: "SUHQ1", name: "苏军司令部1", combat: 0, movement: 4, type: UNIT_TYPES.HQ, moveType: MOVE_TYPES.VEHICLE, isArmor: false, startHex: "2510" },
    { id: "SUHQ2", name: "苏军司令部2", combat: 0, movement: 4, type: UNIT_TYPES.HQ, moveType: MOVE_TYPES.VEHICLE, isArmor: false, startHex: "2510" },
    { id: "SUKAT1", name: "苏军喀秋莎炮1", combat: 2, movement: 4, type: UNIT_TYPES.KATYUSHA, moveType: MOVE_TYPES.VEHICLE, isArmor: false, startHex: "2510" },
    { id: "SUKAT2", name: "苏军喀秋莎炮2", combat: 2, movement: 4, type: UNIT_TYPES.KATYUSHA, moveType: MOVE_TYPES.VEHICLE, isArmor: false, startHex: "2510" },
    { id: "SUFACT1", name: "莫斯科工厂", combat: 0, movement: 0, type: UNIT_TYPES.FACTORY, moveType: MOVE_TYPES.FOOT, isArmor: false, isFactory: true, startHex: "2510" },
    { id: "SUFACT2", name: "图拉工厂", combat: 0, movement: 0, type: UNIT_TYPES.FACTORY, moveType: MOVE_TYPES.FOOT, isArmor: false, isFactory: true, startHex: "2320" },
    { id: "SUGRD1", name: "苏军守备队1", combat: 1, movement: 0, type: UNIT_TYPES.GARRISON, moveType: MOVE_TYPES.FOOT, isArmor: false, isGarrison: true, startHex: "2509" },
    { id: "SUGRD2", name: "苏军守备队2", combat: 1, movement: 0, type: UNIT_TYPES.GARRISON, moveType: MOVE_TYPES.FOOT, isArmor: false, isGarrison: true, startHex: "2508" },
    { id: "SUGRD3", name: "苏军守备队3", combat: 1, movement: 0, type: UNIT_TYPES.GARRISON, moveType: MOVE_TYPES.FOOT, isArmor: false, isGarrison: true, startHex: "2409" }
]

const SPECIAL_HEXES = {
    MOSCOW: "2510",
    TULA: "2320",
    SMOLENSK: "0113"
}

function createUnit(template, side) {
    return {
        id: template.id,
        name: template.name,
        combat: template.combat,
        movement: template.movement,
        movementRemaining: template.movement,
        type: template.type,
        moveType: template.moveType,
        side: side,
        hex: template.startHex || "0000",
        eliminated: false,
        moved: false,
        attacked: false,
        isConfused: false,
        isIsolated: false,
        isCutSupply: false,
        isUnknown: template.isUnknown || false,
        realStats: template.realCombat ? { combat: template.realCombat } : null,
        lossSteps: 0,
        isArmor: template.isArmor || false,
        isSupply: template.isSupply || false,
        isFactory: template.isFactory || false,
        isGarrison: template.isGarrison || false,
        isGuardCavalry: template.isGuardCavalry || false,
        consumeMode: false
    }
}

exports.GERMAN_UNITS = GERMAN_UNITS
exports.SOVIET_UNKNOWN_UNITS = SOVIET_UNKNOWN_UNITS
exports.SOVIET_KNOWN_UNITS = SOVIET_KNOWN_UNITS
exports.SPECIAL_HEXES = SPECIAL_HEXES
exports.createUnit = createUnit
