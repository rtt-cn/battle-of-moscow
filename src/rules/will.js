"use strict"

const MAX_WILL_MARKERS = 12
const STRATEGIC_VICTORY_THRESHOLD = 10

function createWillMarkers() {
    const markers = []
    for (let i = 0; i < MAX_WILL_MARKERS; i++) {
        const threshold = (i + 1) * 2
        markers.push({
            id: i,
            threshold: threshold,
            revealed: false,
            active: false
        })
    }
    return markers
}

function drawWillMarker(markers) {
    const inactive = markers.filter(m => !m.active)
    if (inactive.length === 0) return null

    const randomIndex = Math.floor(Math.random() * inactive.length)
    const marker = inactive[randomIndex]
    marker.active = true
    return marker
}

function getCurrentThreshold(markers) {
    const active = markers.find(m => m.active)
    return active ? active.threshold : MAX_WILL_MARKERS
}

function checkSurrender(markers, lossMarkers) {
    const threshold = getCurrentThreshold(markers)
    return lossMarkers >= threshold
}

function revealWillMarker(markers) {
    const active = markers.find(m => m.active && !m.revealed)
    if (active) {
        active.revealed = true
        return active
    }
    return null
}

function getWillMarkerStatus(markers) {
    const active = markers.find(m => m.active)
    return {
        currentThreshold: active ? active.threshold : null,
        isRevealed: active ? active.revealed : false,
        remainingMarkers: markers.filter(m => !m.active).length
    }
}

function createLossMarkers() {
    return {
        total: 0,
        fromGarrisons: 0,
        fromMorale: 0,
        add: function(amount) {
            this.total += amount
        },
        remove: function(amount) {
            this.total = Math.max(0, this.total - amount)
        },
        reset: function() {
            this.total = 0
            this.fromGarrisons = 0
            this.fromMorale = 0
        }
    }
}

function calculateLossMarkers(units) {
    let total = 0

    const destroyedGarrisons = units.filter(u =>
        u.side === "German" &&
        u.eliminated &&
        u.type === "garrison"
    ).length
    total += destroyedGarrisons

    return total
}

exports.MAX_WILL_MARKERS = MAX_WILL_MARKERS
exports.STRATEGIC_VICTORY_THRESHOLD = STRATEGIC_VICTORY_THRESHOLD
exports.createWillMarkers = createWillMarkers
exports.drawWillMarker = drawWillMarker
exports.getCurrentThreshold = getCurrentThreshold
exports.checkSurrender = checkSurrender
exports.revealWillMarker = revealWillMarker
exports.getWillMarkerStatus = getWillMarkerStatus
exports.createLossMarkers = createLossMarkers
exports.calculateLossMarkers = calculateLossMarkers
