"use strict"

const WEATHER_CLEAR = "clear"
const WEATHER_RAIN = "rain"
const WEATHER_SNOW = "snow"
const WEATHER_FROZEN = "frozen"

function rollWeather() {
    const dice = Math.floor(Math.random() * 6) + 1
    if (dice <= 2) return WEATHER_CLEAR
    if (dice <= 4) return WEATHER_RAIN
    if (dice <= 5) return WEATHER_SNOW
    return WEATHER_FROZEN
}

function determineWeather(turn) {
    if (turn <= 3) return WEATHER_CLEAR
    return rollWeather()
}

function getWeatherName(weather) {
    const names = {
        "clear": "晴朗",
        "rain": "雨天",
        "snow": "雪天",
        "frozen": "冻结"
    }
    return names[weather] || weather
}

function getWeatherEffect(weather) {
    switch (weather) {
        case WEATHER_CLEAR:
            return { movement: 1, combat: 1, supply: 1 }
        case WEATHER_RAIN:
            return { movement: 0.5, combat: 1, supply: 1, noReaction: true }
        case WEATHER_SNOW:
            return { movement: 0.5, combat: 1, supply: 0.5, noArmorRaid: true }
        case WEATHER_FROZEN:
            return { movement: 1, combat: 1, supply: 1, frozen: true }
        default:
            return { movement: 1, combat: 1, supply: 1 }
    }
}

function isWeatherBlockingReaction(weather) {
    return weather === WEATHER_RAIN
}

function isWeatherBlockingArmorRaid(weather) {
    return weather === WEATHER_SNOW || weather === WEATHER_FROZEN
}

exports.WEATHER_CLEAR = WEATHER_CLEAR
exports.WEATHER_RAIN = WEATHER_RAIN
exports.WEATHER_SNOW = WEATHER_SNOW
exports.WEATHER_FROZEN = WEATHER_FROZEN
exports.rollWeather = rollWeather
exports.determineWeather = determineWeather
exports.getWeatherName = getWeatherName
exports.getWeatherEffect = getWeatherEffect
exports.isWeatherBlockingReaction = isWeatherBlockingReaction
exports.isWeatherBlockingArmorRaid = isWeatherBlockingArmorRaid
