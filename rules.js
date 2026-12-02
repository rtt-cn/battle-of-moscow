"use strict"

const path = require('path')
const fs = require('fs')

const terrain = require('./src/rules/terrain')
const combat = require('./src/rules/combat')
const movement = require('./src/rules/movement')
const supply = require('./src/rules/supply')
const weather = require('./src/rules/weather')
const victory = require('./src/rules/victory')
const stack = require('./src/rules/stack')
const attrition = require('./src/rules/attrition')
const will = require('./src/rules/will')
const katyusha = require('./src/rules/katyusha')
const airsupport = require('./src/rules/airsupport')
const reinforce = require('./src/rules/reinforce')
const sled = require('./src/rules/sled')

const GERMAN = "German"
const SOVIET = "Soviet"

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
    game.log = save.log
}

function get_terrain(hex) {
    if (!game.mapTiles) return terrain.TERRAIN.plains
    const tile = game.mapTiles.find(t => t.displayCoord === hex)
    if (!tile || !tile.data || !tile.data.layers) return terrain.TERRAIN.plains
    return terrain.getTerrainByLayers(tile.data.layers)
}

function find_unit_in_hex(hex) {
    return game.units.find(u => u.hex === hex && !u.eliminated)
}

function find_all_units_in_hex(hex) {
    return game.units.filter(u => u.hex === hex && !u.eliminated)
}

function get_unit_state(unit) {
    return {
        canMove: !unit.moved && unit.movement > 0 && !unit.isConfused && !unit.isIsolated,
        canAttack: !unit.attacked && unit.combat > 0 && !unit.isConfused,
        moved: unit.moved || false,
        attacked: unit.attacked || false,
        disorganized: unit.isConfused || false,
        movementRemaining: unit.movementRemaining || 0
    }
}

const states = {}

states.setup = {
    prompt() {
        view.prompt = "游戏设置完成，点击开始"
    },
    start() {
        push_undo()
        game.state = "german_supply"
        game.active = GERMAN
        game.weather = weather.WEATHER_CLEAR
        log("游戏开始: 莫斯科攻防战 1941")
        log("第 1 回合: 德军补给阶段")
    }
}

states.german_supply = {
    prompt() {
        view.prompt = "德军补给判定阶段"
    },
    done() {
        push_undo()
        supply.updateSupplyStatus(game.units)
        game.weather = weather.determineWeather(game.turn)
        game.state = "german_move"
        game.phase = "german_move"
        log("德军移动阶段开始 - 天气: " + weather.getWeatherName(game.weather))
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
        if (!movement.canUnitMove(unit)) return

        view.selectedUnit = unitId
        view.validMoves = movement.getHexNeighbors(unit.hex)
        view.raidTargets = combat.canRaid(unit, game.weather) ? movement.getRaidTargets(unit, game.units) : []
    },
    move(targetHex, player) {
        if (player !== GERMAN) return
        if (!view.selectedUnit) return

        const unit = game.units.find(u => u.id === view.selectedUnit)
        if (!unit) return

        push_undo()

        const terrainHex = get_terrain(targetHex)
        if (!terrainHex.isBorder) {
            unit.hex = targetHex
            unit.moved = true
            unit.movementRemaining = 0
            log(`${unit.name} 移动到 ${targetHex}`)
        }

        view.selectedUnit = null
        view.validMoves = []
        view.raidTargets = []
    },
    raid(targetHex, player) {
        if (player !== GERMAN) return
        if (!view.selectedUnit) return

        const attacker = game.units.find(u => u.id === view.selectedUnit)
        if (!attacker) return

        const defenders = find_all_units_in_hex(targetHex).filter(u => u.side === SOVIET)
        if (defenders.length === 0) return

        push_undo()

        const defender = defenders[0]
        const terrainHex = get_terrain(targetHex)
        const raidResult = combat.resolveRaid(attacker, defender, terrainHex, log)

        applyCombatResult(attacker, defender, raidResult)
        attacker.attacked = true

        view.selectedUnit = null
        view.validMoves = []
        view.raidTargets = []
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
        if (!movement.canUnitAttack(unit)) return
        view.selectedUnit = unitId
    },
    attack(targetHex, player) {
        if (player !== GERMAN) return
        if (!view.selectedUnit) return

        const attacker = game.units.find(u => u.id === view.selectedUnit)
        if (!attacker) return

        const defenders = find_all_units_in_hex(targetHex).filter(u => u.side === SOVIET)
        if (defenders.length === 0) return

        push_undo()

        const defender = defenders[0]
        const terrainHex = get_terrain(targetHex)

        if (defender.isUnknown) {
            defender.isUnknown = false
            defender.combat = defender.realCombat || defender.combat
            log(`${defender.name} 翻面，真实战力: ${defender.combat}`)
        }

        const combatResult = combat.resolveCombat(attacker, defender, terrainHex, log)
        applyCombatResult(attacker, defender, combatResult)
        attacker.attacked = true

        view.selectedUnit = null
    },
    done() {
        push_undo()
        game.state = "german_reaction"
        game.phase = "german_reaction"
        log("德军反应移动阶段")
    }
}

states.german_reaction = {
    prompt() {
        const weatherEffect = weather.getWeatherEffect(game.weather)
        if (weatherEffect.noReaction) {
            view.prompt = "德军反应移动阶段 - 雨天无法反应"
        } else {
            view.prompt = "德军反应移动阶段"
        }
    },
    select(unitId, player) {
        if (player !== GERMAN) return
        if (weather.isWeatherBlockingReaction(game.weather)) return

        const unit = game.units.find(u => u.id === unitId)
        if (!unit || unit.side !== GERMAN) return
        if (!movement.canReactionMove(unit, game.weather)) return

        view.selectedUnit = unitId
        view.validMoves = movement.getHexNeighbors(unit.hex)
    },
    move(targetHex, player) {
        if (player !== GERMAN) return
        if (!view.selectedUnit) return
        push_undo()

        const unit = game.units.find(u => u.id === view.selectedUnit)
        if (unit) {
            const terrainHex = get_terrain(targetHex)
            if (!terrainHex.isBorder) {
                unit.hex = targetHex
                unit.moved = true
                log(`${unit.name} 反应移动到 ${targetHex}`)
            }
        }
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
        supply.updateSupplyStatus(game.units)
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
        if (!movement.canUnitMove(unit)) return

        view.selectedUnit = unitId
        view.validMoves = movement.getHexNeighbors(unit.hex)
        view.raidTargets = combat.canRaid(unit, game.weather) ? movement.getRaidTargets(unit, game.units) : []
    },
    move(targetHex, player) {
        if (player !== SOVIET) return
        if (!view.selectedUnit) return

        const unit = game.units.find(u => u.id === view.selectedUnit)
        if (!unit) return

        push_undo()

        const terrainHex = get_terrain(targetHex)
        if (!terrainHex.isBorder) {
            unit.hex = targetHex
            unit.moved = true
            unit.movementRemaining = 0
            log(`${unit.name} 移动到 ${targetHex}`)
        }

        view.selectedUnit = null
        view.validMoves = []
        view.raidTargets = []
    },
    raid(targetHex, player) {
        if (player !== SOVIET) return
        if (!view.selectedUnit) return

        const attacker = game.units.find(u => u.id === view.selectedUnit)
        if (!attacker) return

        const defenders = find_all_units_in_hex(targetHex).filter(u => u.side === GERMAN)
        if (defenders.length === 0) return

        push_undo()

        const defender = defenders[0]
        const terrainHex = get_terrain(targetHex)
        const raidResult = combat.resolveRaid(attacker, defender, terrainHex, log)

        applyCombatResult(attacker, defender, raidResult)
        attacker.attacked = true
        attacker.isConfused = true

        view.selectedUnit = null
        view.validMoves = []
        view.raidTargets = []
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
        if (!movement.canUnitAttack(unit)) return
        view.selectedUnit = unitId
    },
    attack(targetHex, player) {
        if (player !== SOVIET) return
        if (!view.selectedUnit) return

        const attacker = game.units.find(u => u.id === view.selectedUnit)
        if (!attacker) return

        const defenders = find_all_units_in_hex(targetHex).filter(u => u.side === GERMAN)
        if (defenders.length === 0) return

        push_undo()

        const defender = defenders[0]
        const terrainHex = get_terrain(targetHex)
        const combatResult = combat.resolveCombat(attacker, defender, terrainHex, log)

        applyCombatResult(attacker, defender, combatResult)
        attacker.attacked = true

        view.selectedUnit = null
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
        game.turn++

        if (victory.isGameOver(game)) {
            const result = victory.determineVictory(game)
            game.state = "game_over"
            game.active = "None"
            game.victory = result.winner === "soviet" ? "苏联军胜利" : (result.winner === "german" ? "德军胜利" : "平局")
            log("游戏结束: " + game.victory)
        } else {
            game.state = "german_supply"
            game.active = GERMAN
            for (let u of game.units) {
                u.moved = false
                u.attacked = false
                u.movementRemaining = u.movement
                u.isConfused = false
            }
            log(`第 ${game.turn} 回合: 德军补给阶段`)
        }
    }
}

states.game_over = {
    prompt() {
        view.prompt = game.victory || "游戏结束"
    }
}

function applyCombatResult(attacker, defender, result) {
    if (result.defenderEliminated) {
        defender.eliminated = true
        log(`${defender.name} 被全灭`)
    } else if (result.defenderLoss) {
        defender.lossSteps = (defender.lossSteps || 0) + result.defenderLossSteps
        if (defender.lossSteps >= 3) {
            defender.eliminated = true
            log(`${defender.name} 损失过重被全灭`)
        } else {
            log(`${defender.name} 损失${result.defenderLossSteps}点战力`)
        }
    }

    if (result.defenderRetreat) {
        defender.isConfused = true
        log(`${defender.name} 撤退并混乱`)
    }

    if (result.attackerEliminated) {
        attacker.eliminated = true
        log(`${attacker.name} 被全灭`)
    } else if (result.attackerLoss) {
        attacker.lossSteps = (attacker.lossSteps || 0) + result.attackerLossSteps
        if (attacker.lossSteps >= 3) {
            attacker.eliminated = true
            log(`${attacker.name} 损失过重被全灭`)
        } else {
            log(`${attacker.name} 损失${result.attackerLossSteps}点战力`)
        }
    }

    if (result.attackerRetreat) {
        attacker.isConfused = true
        log(`${attacker.name} 撤退并混乱`)
    }
}

exports.scenarios = ["Standard"]
exports.roles = [GERMAN, SOVIET]

exports.setup = function(seed, scenario, options) {
    game = {
        seed: seed,
        state: "setup",
        log: [],
        undo: [],
        active: GERMAN,
        turn: 1,
        phase: "setup",
        weather: weather.WEATHER_CLEAR,
        units: [],
        mapTiles: [],
        lossMarkers: 0
    }

    try {
        const mapPath = path.join(__dirname, 'src/data/map.json')
        const mapData = JSON.parse(fs.readFileSync(mapPath, 'utf8'))
        game.mapTiles = mapData.tiles || []
    } catch (e) {
        console.log("Failed to load map:", e)
    }

    try {
        const unitsPath = path.join(__dirname, 'src/data/units.json')
        const unitsData = JSON.parse(fs.readFileSync(unitsPath, 'utf8'))

        for (let u of unitsData.german || []) {
            game.units.push({
                id: u.id,
                name: u.name,
                image: u.image,
                combat: u.combat,
                movement: u.movement,
                movementRemaining: u.movement,
                type: u.type,
                side: GERMAN,
                hex: u.startHex || "0000",
                eliminated: false,
                moved: false,
                attacked: false,
                isConfused: false,
                isIsolated: false,
                isCutSupply: false,
                isUnknown: false
            })
        }

        for (let u of unitsData.soviet || []) {
            game.units.push({
                id: u.id,
                name: u.name,
                image: u.image,
                combat: u.combat,
                movement: u.movement,
                movementRemaining: u.movement,
                type: u.type,
                side: SOVIET,
                hex: u.startHex || "0000",
                eliminated: false,
                moved: false,
                attacked: false,
                isConfused: false,
                isIsolated: false,
                isCutSupply: false,
                isUnknown: u.isUnknown || false,
                realCombat: u.realCombat || u.combat
            })
        }
    } catch (e) {
        console.log("Failed to load units:", e)
    }

    log("莫斯科攻防战 1941")
    log("第 1 回合准备中...")
    game.state = "german_supply"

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
    }
    return game
}

exports.view = function(state, player) {
    game = state

    view = {
        log: game.log,
        prompt: null,
        active: game.active,
        turn: game.turn,
        turn_date: victory.getTurnDate(game.turn),
        weather: weather.getWeatherName(game.weather),
        phase: game.phase,
        units: game.units || [],
        unitStates: {},
        mapTiles: game.mapTiles || [],
        actions: {},
        selectedUnit: null,
        validMoves: [],
        raidTargets: []
    }

    for (let unit of game.units) {
        view.unitStates[unit.id] = get_unit_state(unit)
    }

    if (game.state === "game_over") {
        view.prompt = game.victory
    } else if (player !== game.active) {
        view.prompt = `等待 ${game.active}`
    } else {
        states[game.state].prompt()
        if (game.undo && game.undo.length > 0) {
            view.actions.undo = 1
        }
        view.actions.end_phase = 1
    }

    return view
}
