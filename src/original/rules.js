"use strict"

const GERMAN = "German"
const SOVIET = "Soviet"

var states = {}
var game = null
var view = null

exports.scenarios = ["Standard"]

exports.roles = [GERMAN, SOVIET]

const TURN_DATES = [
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

const TERRAIN = {
    plains: { moveCost: 1, defenseBonus: 0, attackBonus: 0 },
    forest: { moveCost: 2, defenseBonus: 1, attackBonus: 0 },
    swamp: { moveCost: 3, defenseBonus: 0, attackBonus: 0 },
    town: { moveCost: 1, defenseBonus: 2, attackBonus: 0, armorPenalty: true },
    city: { moveCost: 1, defenseBonus: 2, attackBonus: 0, armorPenalty: true },
    mountain: { moveCost: 3, defenseBonus: 2, attackBonus: 0 },
    position: { moveCost: 2, defenseBonus: 2, attackBonus: 0, forbidInfiltrate: true },
    road1: { moveCost: 0.5, isRoad: true, roadLevel: 1 },
    road2: { moveCost: 0.5, isRoad: true, roadLevel: 2 },
    river: { isBorder: true, attackPenalty: 0.5 },
    lake: { isBorder: true, isLake: true, noZOC: true }
}

const CRT = {
    "1:1_low": ["E/-", "L/1", "L/L", "-/1", "1/2", "-/2", "-/3", "-/3", "-/4", "-/4", "-/E", "-/E"],
    "3:2": ["L/1", "L/1", "1/-", "L/L", "-/L", "1/2", "-/2", "-/3", "-/3", "-/3", "-/L3", "-/E"],
    "2:1": ["L/1", "2/-", "1/1", "1/-", "-/1", "1/2", "1/2", "-/3", "-/3", "-/L2", "-/L2", "-/L4"],
    "3:1": ["L2/-", "L1/-", "L2/-", "L/-", "L/L", "L/L", "1/2", "-/2", "-/2", "-/2", "L2/-", "-/L3"],
    "4:1": ["L2/-", "L1/-", "L1/-", "L1/-", "1/1", "L/L", "-/1", "-/1", "1/2", "-/L1", "-/L1", "-/L3"],
    "5:1": ["L3/-", "L2/-", "L1/-", "L1/-", "L1/-", "-/1", "L/L", "-/1", "1/2", "1/L1", "-/3", "-"],
    "K": ["L1/-", "L/-", "-/R", "-/R", "-/R", "-/LR", "-/LR", "-/LR", "-/LR", "-/LR", "-/E", "-/E"],
    "6:1": ["LR/-", "L1/-", "L/-", "-/-", "-/R", "-/R", "-/LR", "-/LR", "-/LR", "-/LR", "-/LR", "-/E"],
    "7:1": ["L2/-", "LR/-", "-/-", "L/-", "-/-", "-/R", "-/R", "-/LR", "-/LR", "-/LR", "-/LR", "-/LR"],
    "8:1": ["LR/-", "L1/-", "L/-", "-/-", "-/R", "-/R", "-/LR", "-/LR", "-/LR", "-/LR", "-/LR", "-/E"],
    "9:1": ["L2/-", "LR/-", "-/-", "L/-", "-/-", "-/R", "-/R", "-/LR", "-/LR", "-/LR", "-/LR", "-/LR"],
    "10:1": ["L3/-", "L2/-", "L1/-", "L1/-", "L1/-", "-/1", "-/R", "-/R", "-/LR", "-/LR", "-/LR", "-/E"]
}

const CRT_COLUMN_MAP = {
    urban_swamp: [0, 0, 0, 0, 0, 0, 6, 0, 0, 0, 0, 0],
    forest_town: [0, 1, 2, 3, 4, 5, 6, 6, 6, 6, 6, 6],
    plains: [2, 2, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
}

function getTerrainCRTColumn(terrain, attackRatio, defenderRatio) {
    const ratio = attackRatio / defenderRatio
    let columnIndex
    if (ratio <= 0.33) columnIndex = 0
    else if (ratio <= 0.5) columnIndex = 1
    else if (ratio <= 0.67) columnIndex = 2
    else if (ratio <= 1) columnIndex = 3
    else if (ratio <= 1.5) columnIndex = 4
    else if (ratio <= 2) columnIndex = 5
    else if (ratio <= 3) columnIndex = 6
    else if (ratio <= 4) columnIndex = 7
    else if (ratio <= 5) columnIndex = 8
    else if (ratio <= 6) columnIndex = 9
    else if (ratio <= 8) columnIndex = 10
    else columnIndex = 11

    if (terrain.city || terrain.swamp) {
        return CRT_COLUMN_MAP.urban_swamp[columnIndex]
    } else if (terrain.forest || terrain.town) {
        return CRT_COLUMN_MAP.forest_town[columnIndex]
    } else {
        return CRT_COLUMN_MAP.plains[columnIndex]
    }
}

function getCRTResult(dice, terrain, attackRatio, defenderRatio) {
    const col = getTerrainCRTColumn(terrain, attackRatio, defenderRatio)
    const ratioKey = Object.keys(CRT)[col]
    const results = CRT[ratioKey]
    return results[dice - 1] || "-/-"
}

function parseCRTResult(result) {
    const parts = result.split("/")
    return {
        attacker: parts[0] || "-",
        defender: parts[1] || "-",
        attackerLoss: parts[0] === "L" || parts[0] === "L1" || parts[0] === "L2" || parts[0] === "L3" || parts[0] === "LR" || parts[0] === "E",
        defenderLoss: parts[1] === "L" || parts[1] === "L1" || parts[1] === "L2" || parts[1] === "L3" || parts[1] === "LR" || parts[1] === "E" || (parts[1] && !isNaN(parseInt(parts[1]))),
        attackerRetreat: parts[0] === "R" || parts[0] === "LR",
        defenderRetreat: parts[1] === "R" || parts[1] === "LR",
        attackerEliminated: parts[0] === "E",
        defenderEliminated: parts[1] === "E"
    }
}

function gen_action(action, argument) {
    if (!(action in view.actions))
        view.actions[action] = []
    view.actions[action].push(argument)
}

function log(msg) {
    game.log.push(msg)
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

function find_unit_in_hex(hex) {
    return game.units.find(u => u.hex === hex && !u.eliminated)
}

function find_all_units_in_hex(hex) {
    return game.units.filter(u => u.hex === hex && !u.eliminated)
}

function get_hex_neighbors(hex) {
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

function is_ezoc(hex, unit) {
    const neighbors = get_hex_neighbors(hex)
    for (let n of neighbors) {
        const enemies = find_all_units_in_hex(n)
        for (let enemy of enemies) {
            if (enemy.side !== unit.side && !enemy.isConfused && !enemy.isIsolated) {
                return true
            }
        }
    }
    return false
}

function get_terrain(hex) {
    if (!game.mapTiles) return TERRAIN.plains
    const tile = game.mapTiles.find(t => t.displayCoord === hex)
    if (!tile || !tile.data || !tile.data.layers) return TERRAIN.plains
    const layers = tile.data.layers
    if (layers.includes("city")) return TERRAIN.city
    if (layers.includes("town")) return TERRAIN.town
    if (layers.includes("mountain")) return TERRAIN.mountain
    if (layers.includes("forest")) return TERRAIN.forest
    if (layers.includes("swamp")) return TERRAIN.swamp
    if (layers.includes("position")) return TERRAIN.position
    if (layers.includes("road1")) return TERRAIN.road1
    if (layers.includes("road2")) return TERRAIN.road2
    if (layers.includes("river")) return TERRAIN.river
    if (layers.includes("lake")) return TERRAIN.lake
    return TERRAIN.plains
}

function get_unit_state(unit) {
    return {
        canMove: false,
        canAttack: false,
        moved: unit.moved || false,
        attacked: unit.attacked || false,
        disorganized: unit.isConfused || false,
        movementRemaining: unit.movementRemaining || 0
    }
}

exports.action = function (state, player, action, arg) {
    game = state
    let S = states[game.state]
    if (action in S)
        S[action](arg, player)
    else if (action === "end_phase") {
        if (states[game.state].done)
            states[game.state].done()
    }
    else if (action === "undo" && game.undo && game.undo.length > 0) {
        pop_undo()
    }
    else
        throw new Error("Invalid action: " + action)
    return game
}

states.setup = {
    prompt() {
        view.prompt = "游戏设置完成，点击开始"
    },
    start() {
        game.state = "german_supply"
        game.active = GERMAN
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
        game.state = "german_move"
        game.phase = "german_move"
        log("德军移动阶段开始")
    }
}

states.german_move = {
    prompt() {
        view.prompt = "德军移动阶段 - 点击单位然后点击目标格子移动"
    },
    move(hex, unitId) {
        push_undo()
        const unit = game.units.find(u => u.id === unitId)
        if (unit && unit.side === GERMAN && !unit.moved) {
            const cost = get_terrain(hex).moveCost
            if (unit.movementRemaining >= cost) {
                unit.hex = hex
                unit.movementRemaining -= cost
                unit.moved = true
                log(`${unit.name} 移动到 ${hex}`)
            }
        }
    },
    done() {
        push_undo()
        game.state = "german_combat"
        game.phase = "german_combat"
        for (let u of game.units) u.attacked = false
        log("德军战斗阶段开始")
    }
}

states.german_combat = {
    prompt() {
        view.prompt = "德军战斗阶段"
    },
    attack(targetHex, attackerId) {
        push_undo()
        const attacker = game.units.find(u => u.id === attackerId)
        if (!attacker || attacker.side !== GERMAN || attacker.attacked) return

        const defenders = find_all_units_in_hex(targetHex).filter(u => u.side === SOVIET)
        if (defenders.length === 0) return

        let attackPower = attacker.combat
        if (attacker.isCutSupply) attackPower = Math.floor(attackPower / 2)
        if (attacker.isIsolated) attackPower = Math.floor(attackPower / 4)
        if (attacker.isArmorPenalty) attackPower = Math.floor(attackPower / 2)

        const defender = defenders[0]
        let defensePower = defender.combat
        if (defender.isArmorPenalty) defensePower = Math.floor(defensePower / 2)

        const terrain = get_terrain(targetHex)
        if (terrain.position) defensePower += 2
        defensePower += terrain.defenseBonus

        const dice = Math.floor(Math.random() * 6) + 1
        const result = getCRTResult(dice, terrain, attackPower, defensePower)
        const parsed = parseCRTResult(result)

        log(`战斗: ${attacker.name} vs ${defender.name}, 攻${attackPower}vs守${defensePower}, 骰${dice} = ${result}`)

        if (parsed.defenderEliminated) {
            defender.eliminated = true
            log(`${defender.name} 被全灭`)
        } else if (parsed.defenderLoss) {
            defender.lossSteps = (defender.lossSteps || 0) + 1
            if (defender.lossSteps >= 3) {
                defender.eliminated = true
                log(`${defender.name} 损失过重被全灭`)
            } else {
                log(`${defender.name} 损失1点战力`)
            }
        }

        if (parsed.defenderRetreat) {
            defender.isConfused = true
            log(`${defender.name} 撤退并混乱`)
        }

        if (parsed.attackerEliminated) {
            attacker.eliminated = true
            log(`${attacker.name} 被全灭`)
        } else if (parsed.attackerLoss) {
            attacker.lossSteps = (attacker.lossSteps || 0) + 1
            if (attacker.lossSteps >= 3) {
                attacker.eliminated = true
                log(`${attacker.name} 损失过重被全灭`)
            } else {
                log(`${attacker.name} 损失1点战力`)
            }
        }

        if (parsed.attackerRetreat) {
            attacker.isConfused = true
            log(`${attacker.name} 撤退并混乱`)
        }

        attacker.attacked = true
    },
    done() {
        push_undo()
        game.state = "soviet_reaction"
        game.phase = "soviet_reaction"
        log("苏军反应移动阶段")
    }
}

states.soviet_reaction = {
    prompt() {
        view.prompt = "苏军反应移动阶段 (雨回合跳过)"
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
        view.prompt = "德军突破移动阶段 (移动力减半)"
    },
    done() {
        push_undo()
        game.state = "soviet_supply"
        game.active = SOVIET
        game.phase = "soviet_supply"
        for (let u of game.units) {
            u.moved = false
            u.attacked = false
            u.movementRemaining = u.movement
        }
        log("苏军补给判定阶段")
    }
}

states.soviet_supply = {
    prompt() {
        view.prompt = "苏军补给判定阶段"
    },
    done() {
        push_undo()
        game.state = "soviet_rocket"
        game.phase = "soviet_rocket"
        log("喀秋莎炮行动阶段")
    }
}

states.soviet_rocket = {
    prompt() {
        view.prompt = "喀秋莎炮行动阶段 (第7回合前跳过)"
    },
    done() {
        push_undo()
        game.state = "soviet_move"
        game.phase = "soviet_move"
        log("苏军移动阶段")
    }
}

states.soviet_move = {
    prompt() {
        view.prompt = "苏军移动阶段"
    },
    move(hex, unitId) {
        push_undo()
        const unit = game.units.find(u => u.id === unitId)
        if (unit && unit.side === SOVIET && !unit.moved) {
            const cost = get_terrain(hex).moveCost
            if (unit.movementRemaining >= cost) {
                unit.hex = hex
                unit.movementRemaining -= cost
                unit.moved = true
                log(`${unit.name} 移动到 ${hex}`)
            }
        }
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
        view.prompt = "德军反应移动阶段"
    },
    done() {
        push_undo()
        game.state = "soviet_combat"
        game.phase = "soviet_combat"
        for (let u of game.units) u.attacked = false
        log("苏军战斗阶段")
    }
}

states.soviet_combat = {
    prompt() {
        view.prompt = "苏军战斗阶段"
    },
    attack(targetHex, attackerId) {
        push_undo()
        const attacker = game.units.find(u => u.id === attackerId)
        if (!attacker || attacker.side !== SOVIET || attacker.attacked) return

        const defenders = find_all_units_in_hex(targetHex).filter(u => u.side === GERMAN)
        if (defenders.length === 0) return

        let attackPower = attacker.combat
        if (attacker.isCutSupply) attackPower = Math.floor(attackPower / 2)
        if (attacker.isIsolated) attackPower = Math.floor(attackPower / 4)
        if (attacker.isArmorPenalty) attackPower = Math.floor(attackPower / 2)

        const defender = defenders[0]
        let defensePower = defender.combat
        if (defender.isArmorPenalty) defensePower = Math.floor(defensePower / 2)

        const terrain = get_terrain(targetHex)
        if (terrain.position) defensePower += 2
        defensePower += terrain.defenseBonus

        const dice = Math.floor(Math.random() * 6) + 1
        const result = getCRTResult(dice, terrain, attackPower, defensePower)
        const parsed = parseCRTResult(result)

        log(`战斗: ${attacker.name} vs ${defender.name}, 攻${attackPower}vs守${defensePower}, 骰${dice} = ${result}`)

        if (parsed.defenderEliminated) {
            defender.eliminated = true
            log(`${defender.name} 被全灭`)
        } else if (parsed.defenderLoss) {
            defender.lossSteps = (defender.lossSteps || 0) + 1
            if (defender.lossSteps >= 3) {
                defender.eliminated = true
                log(`${defender.name} 损失过重被全灭`)
            } else {
                log(`${defender.name} 损失1点战力`)
            }
        }

        if (parsed.defenderRetreat) {
            defender.isConfused = true
            log(`${defender.name} 撤退并混乱`)
        }

        if (parsed.attackerEliminated) {
            attacker.eliminated = true
            log(`${attacker.name} 被全灭`)
        } else if (parsed.attackerLoss) {
            attacker.lossSteps = (attacker.lossSteps || 0) + 1
            if (attacker.lossSteps >= 3) {
                attacker.eliminated = true
                log(`${attacker.name} 损失过重被全灭`)
            } else {
                log(`${attacker.name} 损失1点战力`)
            }
        }

        if (parsed.attackerRetreat) {
            attacker.isConfused = true
            log(`${attacker.name} 撤退并混乱`)
        }

        attacker.attacked = true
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
        if (game.turn > 10) {
            game.state = "game_over"
            game.active = "None"
            check_victory()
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

function check_victory() {
    const sovietLosses = game.units.filter(u => u.side === SOVIET && u.eliminated).length
    const germanLosses = game.units.filter(u => u.side === GERMAN && u.eliminated).length

    if (sovietLosses >= 12) {
        game.victory = "德军战略胜利 - 苏联政府投降"
    } else if (germanLosses >= 10) {
        game.victory = "苏联军战略胜利 - 德军攻势被阻止"
    } else if (sovietLosses <= 3) {
        game.victory = "苏联军战役胜利"
    } else if (sovietLosses >= 10) {
        game.victory = "德军战术胜利"
    } else {
        game.victory = "双方平局"
    }
    log("游戏结束: " + game.victory)
}

states.game_over = {
    prompt() {
        view.prompt = game.victory
    }
}

exports.view = function (state, player) {
    game = state

    view = {
        log: game.log,
        prompt: null,
        active: game.active,
        turn: game.turn,
        turn_date: TURN_DATES[game.turn - 1] || `第 ${game.turn} 回合`,
        phase: game.phase,
        units: game.units || [],
        unitStates: {},
        mapTiles: game.mapTiles || [],
        actions: {}
    }

    for (let unit of game.units) {
        view.unitStates[unit.id] = get_unit_state(unit)
    }

    if (game.state === "game_over") {
        view.prompt = game.victory
    } else if (player !== game.active) {
        let inactive = states[game.state].inactive || game.state
        view.prompt = `等待 ${game.active} — ${inactive}`
    } else {
        states[game.state].prompt()
        if (game.undo && game.undo.length > 0)
            view.actions.undo = 1
        view.actions.end_phase = 1
    }

    return view
}

exports.setup = function (seed, scenario, options) {
    game = {
        seed: seed,
        state: "setup",
        log: [],
        undo: [],
        active: GERMAN,
        turn: 1,
        phase: "setup",
        weather: "clear",
        units: [],
        mapTiles: []
    }

    const fs = require('fs')
    const path = require('path')

    try {
        const mapPath = path.join(__dirname, 'map.json')
        const mapData = JSON.parse(fs.readFileSync(mapPath, 'utf8'))
        game.mapTiles = mapData.tiles || []
    } catch (e) {
        console.log("Failed to load map:", e)
    }

    try {
        const unitsPath = path.join(__dirname, 'units.json')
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
                isCutSupply: false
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
                isUnknown: u.isUnknown || false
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
