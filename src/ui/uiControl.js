"use strict"

function setupUIControls(game, view, actions) {
    setupTopBar()
    setupUnitSelection()
    setupMapClicks()
    setupPhaseButtons()
    setupAlertButton()
}

function setupTopBar() {
    const topBar = document.getElementById('top-bar')
    if (!topBar) return

    topBar.innerHTML = `
        <div id="turn-info"></div>
        <div id="weather-info"></div>
        <div id="prompt"></div>
        <div id="buttons"></div>
    `
}

function updateTurnDisplay(game) {
    const turnInfo = document.getElementById('turn-info')
    if (turnInfo) {
        turnInfo.textContent = `第 ${game.turn} 回合`
    }

    const weatherInfo = document.getElementById('weather-info')
    if (weatherInfo) {
        weatherInfo.textContent = `天气: ${getWeatherName(game.weather)}`
    }

    const promptEl = document.getElementById('prompt')
    if (promptEl && view.prompt) {
        promptEl.textContent = view.prompt
    }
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

function setupUnitSelection() {
    document.addEventListener('click', function(e) {
        const unitEl = e.target.closest('.unit')
        if (unitEl) {
            const unitId = unitEl.dataset.unitId
            if (unitId && typeof onUnitClick === 'function') {
                onUnitClick(unitId)
            }
        }
    })
}

function setupMapClicks() {
    document.addEventListener('click', function(e) {
        const hexEl = e.target.closest('.hex')
        if (hexEl) {
            const coord = hexEl.dataset.coord
            if (coord && typeof onHexClick === 'function') {
                onHexClick(coord)
            }
        }
    })
}

function setupPhaseButtons() {
    const buttonsEl = document.getElementById('buttons')
    if (!buttonsEl) return

    buttonsEl.innerHTML = `
        <button id="btn-end-phase">结束阶段</button>
        <button id="btn-undo">撤销</button>
        <button id="btn-alert">提醒</button>
        <button id="btn-hide-units">隐藏单位</button>
    `

    document.getElementById('btn-end-phase').addEventListener('click', function() {
        if (typeof onEndPhase === 'function') {
            onEndPhase()
        }
    })

    document.getElementById('btn-undo').addEventListener('click', function() {
        if (typeof onUndo === 'function') {
            onUndo()
        }
    })

    document.getElementById('btn-alert').addEventListener('click', function() {
        if (typeof onToggleAlert === 'function') {
            onToggleAlert()
        }
    })

    document.getElementById('btn-hide-units').addEventListener('click', function() {
        toggleUnitsVisibility()
    })
}

function setupAlertButton() {
    let alertMode = false

    window.toggleAlertMode = function() {
        alertMode = !alertMode
        const btn = document.getElementById('btn-alert')
        if (btn) {
            btn.classList.toggle('active', alertMode)
        }
        document.body.classList.toggle('alert-mode', alertMode)
    }

    window.onToggleAlert = function() {
        toggleAlertMode()
    }
}

function toggleUnitsVisibility() {
    const units = document.querySelectorAll('.unit')
    const isHidden = document.body.classList.toggle('units-hidden')
    const btn = document.getElementById('btn-hide-units')
    if (btn) {
        btn.textContent = isHidden ? '显示单位' : '隐藏单位'
    }
}

function showValidMoves(hexes) {
    clearHighlights()
    for (let hex of hexes) {
        const hexEl = document.querySelector(`[data-coord="${hex}"]`)
        if (hexEl) {
            hexEl.classList.add('valid-move')
        }
    }
}

function clearHighlights() {
    const highlighted = document.querySelectorAll('.valid-move, .selected')
    highlighted.forEach(el => {
        el.classList.remove('valid-move')
        el.classList.remove('selected')
    })
}

function highlightUnit(unitId) {
    const unitEl = document.querySelector(`[data-unit-id="${unitId}"]`)
    if (unitEl) {
        unitEl.classList.add('selected')
    }
}

function showAlertMarker(hexCoord, isOwn) {
    const hexEl = document.querySelector(`[data-coord="${hexCoord}"]`)
    if (!hexEl) return

    let marker = hexEl.querySelector('.alert-marker')
    if (!marker) {
        marker = document.createElement('div')
        marker.className = 'alert-marker'
        hexEl.appendChild(marker)
    }

    marker.className = 'alert-marker ' + (isOwn ? 'alert-own' : 'alert-opponent')
    marker.dataset.coord = hexCoord
}

function clearAlertMarker(hexCoord) {
    const hexEl = document.querySelector(`[data-coord="${hexCoord}"]`)
    if (!hexEl) return

    const marker = hexEl.querySelector('.alert-marker')
    if (marker) {
        marker.remove()
    }
}

function showCombatResult(result, attacker, defender) {
    const logEl = document.getElementById('combat-log')
    if (!logEl) return

    const entry = document.createElement('div')
    entry.className = 'combat-entry'
    entry.innerHTML = `
        <span class="combat-attacker">${attacker.name}</span>
        <span class="combat-vs">vs</span>
        <span class="combat-defender">${defender.name}</span>
        <span class="combat-result">${result}</span>
    `

    logEl.appendChild(entry)
    logEl.scrollTop = logEl.scrollHeight
}

function updateActionPrompt(prompt) {
    const promptEl = document.getElementById('prompt')
    if (promptEl) {
        promptEl.textContent = prompt
    }
}

function enableButton(buttonId, enabled) {
    const btn = document.getElementById(buttonId)
    if (btn) {
        btn.disabled = !enabled
        btn.classList.toggle('disabled', !enabled)
    }
}

function showMessage(message, type) {
    const messageEl = document.getElementById('message')
    if (!messageEl) return

    messageEl.textContent = message
    messageEl.className = 'message message-' + (type || 'info')

    setTimeout(function() {
        messageEl.textContent = ''
        messageEl.className = 'message'
    }, 3000)
}

exports.setupUIControls = setupUIControls
exports.updateTurnDisplay = updateTurnDisplay
exports.setupUnitSelection = setupUnitSelection
exports.setupMapClicks = setupMapClicks
exports.setupPhaseButtons = setupPhaseButtons
exports.showValidMoves = showValidMoves
exports.clearHighlights = clearHighlights
exports.highlightUnit = highlightUnit
exports.showAlertMarker = showAlertMarker
exports.clearAlertMarker = clearAlertMarker
exports.showCombatResult = showCombatResult
exports.updateActionPrompt = updateActionPrompt
exports.enableButton = enableButton
exports.showMessage = showMessage
