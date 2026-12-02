"use strict"

const GERMAN = "German"
const SOVIET = "Soviet"

var states = {}
var game = null
var view = null

function log(msg) {
    if (game && game.log) {
        game.log.push(msg)
    }
    console.log(msg)
}

function push_undo() {
    if (!game.undo) game.undo = []
    const save = {
        state: game.state,
        phase: game.phase,
        active: game.active,
        turn: game.turn,
        units: JSON.parse(JSON.stringify(game.units)),
        weather: game.weather,
        lossMarkers: game.lossMarkers,
        log: game.log.slice(-20)
    }
    game.undo.push(save)
    if (game.undo.length > 20) game.undo.shift()
}

function pop_undo() {
    let save = game.undo.pop()
    game.state = save.state
    game.phase = save.phase
    game.active = save.active
    game.turn = save.turn
    game.units = save.units
    game.weather = save.weather
    game.lossMarkers = save.lossMarkers
    game.log = save.log
}

const {
    GERMAN_UNITS,
    SOVIET_UNKNOWN_UNITS,
    SOVIET_KNOWN_UNITS,
    SPECIAL_HEXES,
    createUnit
} = require('./config/unitData')

const {
    setupInitialUnits,
    drawSovietWillMarker,
    updateSupplyStatus
} = require('./rules/setupRules')

const {
    determineWeather,
    advanceTurn,
    resetUnitActions,
    determineVictory,
    isGameOver,
    getTurnDate
} = require('./rules/turnRules')

const {
    resolveCombat,
    canRaidAction,
    isArmorWorn
} = require('./rules/combatRules')

const {
    getHexNeighbors,
    isEnemyZOC,
    calculateMoveCost
} = require('./rules/movementRules')

const {
    canUnitMove,
    canUnitAttack,
    canUnitAct,
    getUnitZOCFlag
} = require('./rules/unitRules')

const {
    getTerrainByLayers
} = require('./config/terrainData')

const {
    getTerrainCRTColumn,
    getCRTResult,
    parseCRTResult
} = require('./rules/combatRules')

function find_unit_in_hex(hex) {
    return game.units.find(u => u.hex === hex && !u.eliminated)
}

function find_all_units_in_hex(hex) {
    return game.units.filter(u => u.hex === hex && !u.eliminated)
}

function get_terrain(hex) {
    if (!game.mapTiles) return { id: "plains", moveCost: 1, defenseBonus: 0, attackBonus: 0, armorPenalty: false }
    const tile = game.mapTiles.find(t => t.displayCoord === hex)
    if (!tile || !tile.data || !tile.data.layers) return { id: "plains", moveCost: 1, defenseBonus: 0, attackBonus: 0, armorPenalty: false }
    return getTerrainByLayers(tile.data.layers)
}

exports.scenarios = ["Standard"]
exports.roles = [GERMAN, SOVIET]

exports.init = function(role, mapData) {
    game = {
        turn: 1,
        phase: "setup",
        state: "setup",
        active: GERMAN,
        units: [],
        weather: "clear",
        lossMarkers: 0,
        willMarkers: [],
        sovietWillRevealed: false,
        log: [],
        undo: [],
        mapTiles: mapData.tiles || []
    }

    view = {
        prompt: "游戏设置完成，点击开始",
        selectedUnit: null,
        validMoves: [],
        alertHex: null,
        alertSide: null,
        actions: {}
    }

    for (let template of GERMAN_UNITS) {
        game.units.push(createUnit(template, GERMAN))
    }

    for (let template of SOVIET_KNOWN_UNITS) {
        game.units.push(createUnit(template, SOVIET))
    }

    for (let i = 0; i < 12; i++) {
        drawSovietWillMarker(game)
    }

    return game
}

exports.action = function(state, player, action, arg) {
    game = state
    let S = states[game.state]
    if (action in S) {
        S[action](arg, player)
    } else if (action === "end_phase") {
        if (states[game.state].done) {
            states[game.state].done()
        }
    } else if (action === "undo" && game.undo && game.undo.length > 0) {
        pop_undo()
    } else {
        throw new Error("Invalid action: " + action)
    }
    return game
}

states.setup = {
    prompt() {
        view.prompt = "游戏设置完成，点击开始"
    },
    start() {
        game.state = "german_supply"
        game.active = GERMAN
        game.weather = determineWeather(game.turn)
        log("游戏开始: 莫斯科攻防战 1941")
        log("第 1 回合: " + getTurnDate(game.turn) + " 德军补给阶段")
    }
}

states.german_supply = {
    prompt() {
        view.prompt = "德军补给判定阶段"
    },
    done() {
        push_undo()
        updateSupplyStatus(game)
        game.state = "german_move"
        game.phase = "german_move"
        log("德军移动阶段开始")
    }
}

states.german_move = {
    prompt() {
        view.prompt = "德军移动阶段 - 点击单位然后点击目标格子移动"
    },
    select(unitId, player) {
        if (player !== GERMAN) return
        const unit = game.units.find(u => u.id === unitId)
        if (!unit || unit.side !== GERMAN) return
        if (!canUnitMove(unit)) {
            log(`${unit.name} 无法移动`)
            return
        }

        view.selectedUnit = unitId
        const unitHex = unit.hex
        const neighbors = getHexNeighbors(unitHex)
        const validMoves = []

        for (let hex of neighbors) {
            const terrain = get_terrain(hex)
            if (terrain.isBorder) continue
            const cost = calculateMoveCost(unit, unitHex, hex, terrain, game.weather, false)
            if (cost <= unit.movementRemaining) {
                validMoves.push(hex)
            }
        }

        view.validMoves = validMoves
    },
    move(targetHex, player) {
        if (player !== GERMAN) return
        if (!view.selectedUnit) return

        const unit = game.units.find(u => u.id === view.selectedUnit)
        if (!unit) return

        const hexIndex = view.validMoves.indexOf(targetHex)
        if (hexIndex === -1) return

        const terrain = get_terrain(targetHex)
        const cost = calculateMoveCost(unit, unit.hex, targetHex, terrain, game.weather, false)

        push_undo()

        unit.hex = targetHex
        unit.movementRemaining -= cost
        unit.moved = true

        log(`${unit.name} 移动到 ${targetHex}，剩余移动力 ${unit.movementRemaining}`)

        view.selectedUnit = null
        view.validMoves = []
    },
    done() {
        push_undo()
        game.state = "german_combat"
        game.phase = "german_combat"
        log("德军战斗阶段开始")
    }
}

states.german_combat = {
    prompt() {
        view.prompt = "德军战斗阶段 - 点击己方单位攻击敌人"
    },
    select(unitId, player) {
        if (player !== GERMAN) return
        const unit = game.units.find(u => u.id === unitId)
        if (!unit || unit.side !== GERMAN) return
        if (!canUnitAttack(unit)) {
            log(`${unit.name} 无法攻击`)
            return
        }

        view.selectedUnit = unitId
    },
    attack(targetHex, player) {
        if (player !== GERMAN) return
        if (!view.selectedUnit) return

        const attacker = game.units.find(u => u.id === view.selectedUnit)
        if (!attacker) return

        const defenders = find_all_units_in_hex(targetHex).filter(u => u.side === SOVIET)
        if (defenders.length === 0) {
            log("目标格子没有苏联单位")
            return
        }

        push_undo()

        const defender = defenders[0]
        const terrain = get_terrain(targetHex)

        const result = resolveCombat(attacker, defender, targetHex, terrain, log)

        attacker.attacked = true

        view.selectedUnit = null
        view.validMoves = []
    },
    done() {
        push_undo()
        game.state = "german_breakthrough"
        game.phase = "german_breakthrough"
        log("德军突破移动阶段")
    }
}

states.german_breakthrough = {
    prompt() {
        view.prompt = "德军突破移动阶段"
    },
    done() {
        push_undo()
        game.state = "soviet_supply"
        game.phase = "soviet_supply"
        game.active = SOVIET
        log("苏军补给阶段")
    }
}

states.soviet_supply = {
    prompt() {
        view.prompt = "苏军补给判定阶段"
    },
    done() {
        push_undo()
        updateSupplyStatus(game)
        game.state = "soviet_move"
        game.phase = "soviet_move"
        log("苏军移动阶段开始")
    }
}

states.soviet_move = {
    prompt() {
        view.prompt = "苏军移动阶段 - 点击单位然后点击目标格子移动"
    },
    select(unitId, player) {
        if (player !== SOVIET) return
        const unit = game.units.find(u => u.id === unitId)
        if (!unit || unit.side !== SOVIET) return
        if (!canUnitMove(unit)) {
            log(`${unit.name} 无法移动`)
            return
        }

        view.selectedUnit = unitId
        const unitHex = unit.hex
        const neighbors = getHexNeighbors(unitHex)
        const validMoves = []

        for (let hex of neighbors) {
            const terrain = get_terrain(hex)
            if (terrain.isBorder) continue
            const cost = calculateMoveCost(unit, unitHex, hex, terrain, game.weather, false)
            if (cost <= unit.movementRemaining) {
                validMoves.push(hex)
            }
        }

        view.validMoves = validMoves
    },
    move(targetHex, player) {
        if (player !== SOVIET) return
        if (!view.selectedUnit) return

        const unit = game.units.find(u => u.id === view.selectedUnit)
        if (!unit) return

        const hexIndex = view.validMoves.indexOf(targetHex)
        if (hexIndex === -1) return

        const terrain = get_terrain(targetHex)
        const cost = calculateMoveCost(unit, unit.hex, targetHex, terrain, game.weather, false)

        push_undo()

        unit.hex = targetHex
        unit.movementRemaining -= cost
        unit.moved = true

        log(`${unit.name} 移动到 ${targetHex}，剩余移动力 ${unit.movementRemaining}`)

        view.selectedUnit = null
        view.validMoves = []
    },
    done() {
        push_undo()
        game.state = "soviet_combat"
        game.phase = "soviet_combat"
        log("苏军战斗阶段开始")
    }
}

states.soviet_combat = {
    prompt() {
        view.prompt = "苏军战斗阶段 - 点击己方单位攻击敌人"
    },
    select(unitId, player) {
        if (player !== SOVIET) return
        const unit = game.units.find(u => u.id === unitId)
        if (!unit || unit.side !== SOVIET) return
        if (!canUnitAttack(unit)) {
            log(`${unit.name} 无法攻击`)
            return
        }

        view.selectedUnit = unitId
    },
    attack(targetHex, player) {
        if (player !== SOVIET) return
        if (!view.selectedUnit) return

        const attacker = game.units.find(u => u.id === view.selectedUnit)
        if (!attacker) return

        const defenders = find_all_units_in_hex(targetHex).filter(u => u.side === GERMAN)
        if (defenders.length === 0) {
            log("目标格子没有德军单位")
            return
        }

        push_undo()

        const defender = defenders[0]
        const terrain = get_terrain(targetHex)

        const result = resolveCombat(attacker, defender, targetHex, terrain, log)

        attacker.attacked = true

        view.selectedUnit = null
        view.validMoves = []
    },
    done() {
        push_undo()
        game.state = "soviet_breakthrough"
        game.phase = "soviet_breakthrough"
        log("苏军突破移动阶段")
    }
}

states.soviet_breakthrough = {
    prompt() {
        view.prompt = "苏军突破移动阶段"
    },
    done() {
        push_undo()

        if (isGameOver(game)) {
            const victory = determineVictory(game)
            game.state = "game_over"
            game.victory = victory
            log("游戏结束: " + victory.winner)
            return
        }

        advanceTurn(game)
        resetUnitActions(game)
        log("第 " + game.turn + " 回合: " + getTurnDate(game.turn))
        log("德军补给阶段")
    }
}

states.game_over = {
    prompt() {
        view.prompt = game.victory ? `游戏结束: ${game.victory.winner}` : "游戏结束"
    }
}

exports.game = function() { return game }
exports.view = function() { return view }
