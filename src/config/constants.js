"use strict"

const GERMAN = "German"
const SOVIET = "Soviet"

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

const WEATHER_CLEAR = "clear"
const WEATHER_RAIN = "rain"
const WEATHER_SNOW = "snow"
const WEATHER_FROZEN = "frozen"

const MAX_TURNS = 10

const SCENARIOS = ["Standard"]

const ROLES = [GERMAN, SOVIET]

const DICE_6_MAX = 6
const DICE_10_MAX = 10

const VICTORY_SOVIET_STRATEGIC = "soviet_strategic"
const VICTORY_GERMAN_STRATEGIC = "german_strategic"
const VICTORY_SOVIET_CAMPAIGN = "soviet_campaign"
const VICTORY_GERMAN_TACTICAL = "german_tactical"
const VICTORY_DRAW = "draw"

const UNIT_TYPES = {
    ARMOR: "armor",
    MECHANIZED: "mechanized",
    INFANTRY: "infantry",
    GARRISON: "garrison",
    HQ: "hq",
    FACTORY: "factory",
    KATYUSHA: "katyusha",
    CAVALRY: "cavalry",
    SNIPER: "sniper",
    SUPPLY: "supply"
}

const UNIT_CLASSES = {
    COMBAT: "combat",
    NON_COMBAT: "nonCombat"
}

const MOVE_TYPES = {
    VEHICLE: "vehicle",
    FOOT: "foot"
}

const PHASES = {
    SETUP: "setup",
    GERMAN_SUPPLY: "german_supply",
    GERMAN_MOVE: "german_move",
    GERMAN_COMBAT: "german_combat",
    SOVIET_REACTION: "soviet_reaction",
    GERMAN_BREAKTHROUGH: "german_breakthrough",
    SOVIET_SUPPLY: "soviet_supply",
    SOVIET_KATYUSHA: "soviet_katyusha",
    SOVIET_MOVE: "soviet_move",
    GERMAN_REACTION: "german_reaction",
    SOVIET_COMBAT: "soviet_combat",
    SOVIET_BREAKTHROUGH: "soviet_breakthrough",
    GAME_OVER: "game_over"
}

const RESULT_SYMBOLS = {
    LOSS: "L",
    RETREAT: "R",
    LOSS_RETREAT: "LR",
    ELIMINATED: "E",
    NO_EFFECT: "-"
}

exports.GERMAN = GERMAN
exports.SOVIET = SOVIET
exports.TURN_DATES = TURN_DATES
exports.WEATHER_CLEAR = WEATHER_CLEAR
exports.WEATHER_RAIN = WEATHER_RAIN
exports.WEATHER_SNOW = WEATHER_SNOW
exports.WEATHER_FROZEN = WEATHER_FROZEN
exports.MAX_TURNS = MAX_TURNS
exports.SCENARIOS = SCENARIOS
exports.ROLES = ROLES
exports.DICE_6_MAX = DICE_6_MAX
exports.DICE_10_MAX = DICE_10_MAX
exports.UNIT_TYPES = UNIT_TYPES
exports.UNIT_CLASSES = UNIT_CLASSES
exports.MOVE_TYPES = MOVE_TYPES
exports.PHASES = PHASES
exports.RESULT_SYMBOLS = RESULT_SYMBOLS
