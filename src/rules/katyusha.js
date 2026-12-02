"use strict"

function getHexNeighbors(hex) {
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

function canKatyushaShoot(unit) {
    if (unit.type !== "katyusha") return false
    if (unit.isConfused || unit.isIsolated || unit.isCutSupply) return false
    return true
}

function rollKatyusha() {
    return Math.floor(Math.random() * 10) + 1
}

function resolveKatyusha(katyusha, targetHex, units, terrain, logFn) {
    if (!canKatyushaShoot(katyusha)) {
        if (logFn) logFn(`${katyusha.name} 无法射击`)
        return { success: false }
    }

    const enemies = units.filter(u =>
        u.hex === targetHex &&
        u.side !== katyusha.side &&
        !u.eliminated
    )

    if (enemies.length === 0) {
        if (logFn) logFn(`${katyusha.name} 目标格子无敌人`)
        return { success: false }
    }

    const dice = rollKatyusha()

    if (logFn) {
        logFn(`喀秋莎: ${katyusha.name} 射击 ${targetHex}, 骰10=${dice} = E`)
    }

    const defender = enemies[0]
    defender.eliminated = true

    if (logFn) logFn(`${defender.name} 被喀秋莎炮火全灭`)

    return {
        success: true,
        dice: dice,
        defender: defender,
        attackerLoss: true,
        katyusha: katyusha
    }
}

function getKatyushaTargets(unit, units) {
    const neighbors = getHexNeighbors(unit.hex)
    const targets = []

    for (let hex of neighbors) {
        const enemies = units.filter(u =>
            u.hex === hex &&
            u.side !== unit.side &&
            !u.eliminated
        )
        if (enemies.length > 0) {
            targets.push(hex)
        }
    }

    return targets
}

exports.canKatyushaShoot = canKatyushaShoot
exports.rollKatyusha = rollKatyusha
exports.resolveKatyusha = resolveKatyusha
exports.getKatyushaTargets = getKatyushaTargets
