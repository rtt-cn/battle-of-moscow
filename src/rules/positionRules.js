"use strict"

function getPositionDefenseBonus(unit, terrain) {
    if (terrain.id === "position") {
        return 2
    }
    return 0
}

function canInfiltratePosition(unit, terrain) {
    if (terrain.id === "position") {
        return false
    }
    return true
}

function getPositionMoveCost(unit, terrain) {
    if (terrain.id === "position") {
        if (unit.moveType === "vehicle") {
            return terrain.moveCost + 2
        } else {
            return terrain.moveCost + 1
        }
    }
    return terrain.moveCost
}

exports.getPositionDefenseBonus = getPositionDefenseBonus
exports.canInfiltratePosition = canInfiltratePosition
exports.getPositionMoveCost = getPositionMoveCost
