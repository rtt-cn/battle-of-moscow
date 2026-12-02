"use strict"

function renderMap(game, view) {
    const mapContainer = document.getElementById('map-container')
    if (!mapContainer) return

    mapContainer.innerHTML = ''

    if (!game.mapTiles) return

    for (let tile of game.mapTiles) {
        const hexElement = createHexElement(tile, game, view)
        mapContainer.appendChild(hexElement)
    }
}

function createHexElement(tile, game, view) {
    const hex = document.createElement('div')
    hex.className = 'hex'
    hex.dataset.coord = tile.displayCoord

    const terrain = getTerrainDisplay(tile)
    hex.classList.add('terrain-' + terrain)

    if (tile.data && tile.data.layers) {
        for (let layer of tile.data.layers) {
            hex.classList.add('layer-' + layer)
        }
    }

    hex.style.left = tile.x + 'px'
    hex.style.top = tile.y + 'px'

    renderUnitsInHex(hex, tile.displayCoord, game)

    return hex
}

function renderUnitsInHex(hexElement, coord, game) {
    const units = game.units.filter(u => u.hex === coord && !u.eliminated)

    for (let unit of units) {
        const unitElement = createUnitElement(unit)
        hexElement.appendChild(unitElement)
    }
}

function createUnitElement(unit) {
    const unitEl = document.createElement('div')
    unitEl.className = 'unit unit-' + unit.side.toLowerCase()
    unitEl.dataset.unitId = unit.id

    if (unit.isUnknown) {
        unitEl.classList.add('unit-unknown')
    }

    if (unit.isConfused) {
        unitEl.classList.add('unit-confused')
    }

    if (unit.isIsolated) {
        unitEl.classList.add('unit-isolated')
    }

    if (unit.isCutSupply) {
        unitEl.classList.add('unit-cut-supply')
    }

    unitEl.innerHTML = `
        <div class="unit-name">${unit.name}</div>
        <div class="unit-combat">${unit.isUnknown ? '?' : unit.combat}</div>
    `

    return unitEl
}

function getTerrainDisplay(tile) {
    if (!tile.data || !tile.data.layers) return 'plains'

    const layers = tile.data.layers
    if (layers.includes('city')) return 'city'
    if (layers.includes('town')) return 'town'
    if (layers.includes('forest')) return 'forest'
    if (layers.includes('swamp')) return 'swamp'
    if (layers.includes('mountain')) return 'mountain'
    if (layers.includes('position')) return 'position'
    if (layers.includes('road1') || layers.includes('road2')) return 'road'
    if (layers.includes('river')) return 'river'
    if (layers.includes('lake')) return 'lake'

    return 'plains'
}

function renderViewUpdate(view, game) {
    if (view.prompt) {
        const promptEl = document.getElementById('prompt')
        if (promptEl) {
            promptEl.textContent = view.prompt
        }
    }

    if (view.selectedUnit) {
        const unit = game.units.find(u => u.id === view.selectedUnit)
        if (unit) {
            highlightUnit(unit)
        }
    }

    if (view.validMoves) {
        for (let hex of view.validMoves) {
            highlightHex(hex, 'valid-move')
        }
    }

    if (view.alertHex) {
        showAlertMarker(view.alertHex, view.alertSide)
    }
}

function highlightUnit(unit) {
    const unitEl = document.querySelector(`[data-unit-id="${unit.id}"]`)
    if (unitEl) {
        unitEl.classList.add('selected')
    }
}

function highlightHex(hexCoord, className) {
    const hexEl = document.querySelector(`[data-coord="${hexCoord}"]`)
    if (hexEl) {
        hexEl.classList.add(className)
    }
}

function showAlertMarker(hexCoord, isOwn) {
    const hexEl = document.querySelector(`[data-coord="${hexCoord}"]`)
    if (!hexEl) return

    const marker = document.createElement('div')
    marker.className = 'alert-marker ' + (isOwn ? 'alert-own' : 'alert-opponent')
    marker.dataset.coord = hexCoord
    hexEl.appendChild(marker)
}

function clearHighlights() {
    const highlighted = document.querySelectorAll('.valid-move, .selected, .alert-marker')
    highlighted.forEach(el => el.classList.remove('valid-move', 'selected'))
}

function updateUnitDisplay(unitEl, unit) {
    const combatEl = unitEl.querySelector('.unit-combat')
    if (combatEl) {
        combatEl.textContent = unit.isUnknown ? '?' : unit.combat
    }

    unitEl.classList.toggle('unit-confused', unit.isConfused)
    unitEl.classList.toggle('unit-isolated', unit.isIsolated)
    unitEl.classList.toggle('unit-cut-supply', unit.isCutSupply)
}

function renderZOC(game) {
    const zocHexes = new Set()

    for (let unit of game.units) {
        if (unit.eliminated) continue
        if (!getUnitZOCFlag(unit)) continue

        const neighbors = getHexNeighbors(unit.hex)
        for (let neighbor of neighbors) {
            zocHexes.add(neighbor)
        }
    }

    return zocHexes
}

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

function getUnitZOCFlag(unit) {
    if (unit.isConfused) return false
    if (unit.isIsolated) return false
    if (unit.type === 'supply' || unit.type === 'hq' || unit.type === 'factory' || unit.type === 'katyusha') return false
    if (unit.type === 'garrison') return true
    if (unit.combat === 0) return false
    return true
}

exports.renderMap = renderMap
exports.createHexElement = createHexElement
exports.createUnitElement = createUnitElement
exports.renderUnitsInHex = renderUnitsInHex
exports.renderViewUpdate = renderViewUpdate
exports.highlightUnit = highlightUnit
exports.highlightHex = highlightHex
exports.showAlertMarker = showAlertMarker
exports.clearHighlights = clearHighlights
exports.updateUnitDisplay = updateUnitDisplay
exports.renderZOC = renderZOC
