"use strict"

function getSupplyRange(unit) {
    if (unit.type === "supply") return unit.supplyRange || 8
    if (unit.type === "hq") return 5
    return 0
}

function checkSupplyLine(unit, units) {
    if (unit.side === "German") {
        return checkGermanSupply(unit, units)
    } else {
        return checkSovietSupply(unit, units)
    }
}

function checkGermanSupply(unit, units) {
    if (unit.type === "supply") return true

    const supplySources = ["0000", "0100", "0200", "0300"]

    for (let source of supplySources) {
        if (unit.hex.startsWith(source.substring(0, 2))) {
            const dist = hexDistance(unit.hex, source)
            if (dist <= 8) return true
        }
    }

    const supplyUnits = units.filter(u => u.side === "German" && u.type === "supply" && !u.eliminated)
    for (let su of supplyUnits) {
        const dist = hexDistance(unit.hex, su.hex)
        if (dist <= 8) return true
    }

    return false
}

function checkSovietSupply(unit, units) {
    if (unit.type === "garrison" || unit.type === "factory") return true
    if (unit.type === "hq") return true
    if (unit.hex.startsWith("31")) return true

    const hqUnits = units.filter(u => u.side === "Soviet" && u.type === "hq" && !u.eliminated)
    for (let hq of hqUnits) {
        const dist = hexDistance(unit.hex, hq.hex)
        const range = getSupplyRange(hq)
        if (dist <= range) return true
    }

    return false
}

function hexDistance(hex1, hex2) {
    const q1 = parseInt(hex1.slice(0, 2))
    const r1 = parseInt(hex1.slice(2, 4))
    const q2 = parseInt(hex2.slice(0, 2))
    const r2 = parseInt(hex2.slice(2, 4))
    return Math.max(Math.abs(q1 - q2), Math.abs(r1 - r2), Math.abs((q1 + r1) - (q2 + r2)))
}

function updateSupplyStatus(units) {
    for (let unit of units) {
        if (unit.eliminated) continue
        if (unit.type === "supply" || unit.type === "hq" || unit.type === "factory" || unit.type === "garrison") continue

        const hasSupply = checkSupplyLine(unit, units)

        if (hasSupply) {
            unit.isCutSupply = false
            unit.isIsolated = false
        } else {
            if (!unit.isCutSupply) {
                unit.isCutSupply = true
            } else {
                unit.isIsolated = true
            }
        }
    }
}

exports.getSupplyRange = getSupplyRange
exports.checkSupplyLine = checkSupplyLine
exports.checkGermanSupply = checkGermanSupply
exports.checkSovietSupply = checkSovietSupply
exports.hexDistance = hexDistance
exports.updateSupplyStatus = updateSupplyStatus
