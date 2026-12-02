"use strict"

const REINFORCEMENT_TURNS = {
    3: ["GE10SS", "GE11Pz", "GE17Pz"],
    5: ["GE19Pz", "GE20Pz"],
    7: ["GE1Inf", "GE2Inf"],
    9: ["GE113Inf", "GE258Inf", "GE293Inf"]
}

const SOVIET_REINFORCEMENTS = {
    2: [{ id: "SUR1", name: "苏军增援1", combat: 3, movement: 6, type: "infantry" }],
    4: [{ id: "SUR2", name: "苏军增援2", combat: 3, movement: 6, type: "infantry" }],
    6: [{ id: "SUR3", name: "苏军增援3", combat: 4, movement: 8, type: "armor" }],
    8: [{ id: "SUR4", name: "苏军增援4", combat: 4, movement: 8, type: "armor" }]
}

function getGermanReinforcements(turn) {
    return REINFORCEMENT_TURNS[turn] || []
}

function getSovietReinforcements(turn) {
    return SOVIET_REINFORCEMENTS[turn] || []
}

function createReinforcementUnit(template, side, startHex) {
    return {
        id: template.id,
        name: template.name,
        combat: template.combat,
        movement: template.movement,
        movementRemaining: template.movement,
        type: template.type,
        side: side,
        hex: startHex,
        eliminated: false,
        moved: false,
        attacked: false,
        isConfused: false,
        isIsolated: false,
        isCutSupply: false,
        isReinforcement: true,
        reinforcementTurn: game ? game.turn : 0
    }
}

function addReinforcements(game, logFn) {
    const germanReins = getGermanReinforcements(game.turn)
    const sovietReins = getSovietReinforcements(game.turn)

    const germanTemplates = {
        "GE10SS": { id: "GE10SS", name: "党卫军第10福尔克装甲师", combat: 4, movement: 10, type: "armor" },
        "GE11Pz": { id: "GE11Pz", name: "德军第11装甲师", combat: 4, movement: 10, type: "armor" },
        "GE17Pz": { id: "GE17Pz", name: "德军第17装甲师", combat: 4, movement: 10, type: "armor" },
        "GE19Pz": { id: "GE19Pz", name: "德军第19装甲师", combat: 4, movement: 10, type: "armor" },
        "GE20Pz": { id: "GE20Pz", name: "德军第20装甲师", combat: 3, movement: 10, type: "armor" },
        "GE1Inf": { id: "GE1Inf", name: "德军第1步兵师", combat: 3, movement: 6, type: "infantry" },
        "GE2Inf": { id: "GE2Inf", name: "德军第2步兵师", combat: 3, movement: 6, type: "infantry" },
        "GE113Inf": { id: "GE113Inf", name: "德军第113步兵师", combat: 3, movement: 6, type: "infantry" },
        "GE258Inf": { id: "GE258Inf", name: "德军第258步兵师", combat: 3, movement: 6, type: "infantry" },
        "GE293Inf": { id: "GE293Inf", name: "德军第293步兵师", combat: 3, movement: 6, type: "infantry" }
    }

    for (let id of germanReins) {
        if (germanTemplates[id]) {
            const template = germanTemplates[id]
            const unit = createReinforcementUnit(template, "German", "0000")
            game.units.push(unit)
            if (logFn) logFn(`德军增援: ${template.name}`)
        }
    }

    for (let template of sovietReins) {
        const unit = createReinforcementUnit(template, "Soviet", "3100")
        game.units.push(unit)
        if (logFn) logFn(`苏军增援: ${template.name}`)
    }
}

function canReceiveReinforcements(game) {
    return game.turn >= 2
}

function getNextReinforcementTurn(side, turn) {
    if (side === "German") {
        for (let t of Object.keys(REINFORCEMENT_TURNS).map(Number).sort((a, b) => a - b)) {
            if (t > turn) return t
        }
        return null
    } else {
        for (let t of Object.keys(SOVIET_REINFORCEMENTS).map(Number).sort((a, b) => a - b)) {
            if (t > turn) return t
        }
        return null
    }
}

exports.REINFORCEMENT_TURNS = REINFORCEMENT_TURNS
exports.SOVIET_REINFORCEMENTS = SOVIET_REINFORCEMENTS
exports.getGermanReinforcements = getGermanReinforcements
exports.getSovietReinforcements = getSovietReinforcements
exports.createReinforcementUnit = createReinforcementUnit
exports.addReinforcements = addReinforcements
exports.canReceiveReinforcements = canReceiveReinforcements
exports.getNextReinforcementTurn = getNextReinforcementTurn
