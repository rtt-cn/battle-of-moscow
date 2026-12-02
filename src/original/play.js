"use strict"

let ui = {
    german_score: null,
    soviet_score: null,
    turn_info: null,
    prompt: null,
    log: null,
    map: null,
    mapwrap: null
}

let selectedUnit = null
let mapTiles = []
let hexSize = 45

function on_init() {
    ui.german_score = document.getElementById("german_score")
    ui.soviet_score = document.getElementById("soviet_score")
    ui.turn_info = document.getElementById("turn_info")
    ui.log = document.getElementById("log")
    ui.map = document.getElementById("map")
    ui.mapwrap = document.getElementById("mapwrap")
    ui.prompt = document.getElementById("prompt")

    if (ui.map && window.mapData) {
        mapTiles = window.mapData.tiles || []
        renderMap()
    }

    console.log("莫斯科保卫战模块初始化")
}

function renderMap() {
    if (!ui.map || !mapTiles.length) return

    ui.map.innerHTML = ""

    const firstTile = mapTiles[0]
    if (firstTile && firstTile.scale) {
        hexSize = window.mapData.hexRadius || 45
    }

    for (let tile of mapTiles) {
        const hex = createHex(tile)
        ui.map.appendChild(hex)
    }

    console.log(`地图渲染完成: ${mapTiles.length} 个格子`)
}

function createHex(tile) {
    const hex = document.createElement("div")
    hex.className = "hex"
    hex.dataset.coord = tile.displayCoord
    hex.dataset.q = tile.q
    hex.dataset.r = tile.r

    const pos = hexToPixel(tile.q, tile.r)

    hex.style.left = pos.x + "px"
    hex.style.top = pos.y + "px"
    hex.style.width = hexSize * 2 + "px"
    hex.style.height = Math.sqrt(3) * hexSize + "px"

    if (tile.data && tile.data.layers) {
        hex.classList.add(...tile.data.layers)
    }

    if (tile.data && tile.data.customLabel) {
        const label = document.createElement("div")
        label.className = "hex-label"
        label.textContent = tile.data.customLabel
        hex.appendChild(label)
    }

    hex.addEventListener("click", () => onHexClick(tile.displayCoord))

    return hex
}

function hexToPixel(q, r) {
    const x = hexSize * (3/2 * q)
    const y = hexSize * (Math.sqrt(3)/2 * q + Math.sqrt(3) * r)
    return { x, y }
}

function onHexClick(coord) {
    console.log(`点击格子: ${coord}`)

    if (selectedUnit) {
        send_action("move", coord, selectedUnit)
        selectedUnit = null
        clearUnitSelection()
    } else {
        const units = window.viewData?.units?.filter(u => u.hex === coord && !u.eliminated)
        if (units && units.length > 0) {
            selectUnit(units[0])
        }
    }
}

function selectUnit(unit) {
    clearUnitSelection()
    selectedUnit = unit.id

    const hexEl = document.querySelector(`[data-coord="${unit.hex}"]`)
    if (hexEl) {
        hexEl.classList.add("selected")
    }

    updatePrompt(`已选择 ${unit.name}，点击目标格子移动`)
}

function clearUnitSelection() {
    document.querySelectorAll(".hex.selected").forEach(el => {
        el.classList.remove("selected")
    })
    selectedUnit = null
}

function updatePrompt(text) {
    if (ui.prompt) {
        ui.prompt.textContent = text
    }
}

function renderUnits() {
    if (!ui.map) return

    document.querySelectorAll(".unit-token").forEach(el => el.remove())

    const units = window.viewData?.units || []

    for (let unit of units) {
        if (unit.eliminated) continue

        const hexEl = document.querySelector(`[data-coord="${unit.hex}"]`)
        if (hexEl) {
            const token = createUnitToken(unit)
            hexEl.appendChild(token)
        }
    }
}

function createUnitToken(unit) {
    const token = document.createElement("div")
    token.className = `unit-token unit-${unit.side.toLowerCase()}`
    token.dataset.unitId = unit.id

    const nameEl = document.createElement("div")
    nameEl.className = "unit-name"
    nameEl.textContent = unit.name

    const statsEl = document.createElement("div")
    statsEl.className = "unit-stats"
    let statsText = `⚔${unit.combat} `
    if (unit.isUnknown) statsText += "?"
    statsText += `↗${unit.movement}`
    statsEl.textContent = statsText

    token.appendChild(nameEl)
    token.appendChild(statsEl)

    if (unit.isConfused) token.classList.add("confused")
    if (unit.isIsolated) token.classList.add("isolated")

    token.addEventListener("click", (e) => {
        e.stopPropagation()
        if (!unit.moved && unit.side === window.viewData?.active) {
            selectUnit(unit)
        }
    })

    return token
}

function on_update() {
    if (!window.viewData) return

    const view = window.viewData

    if (ui.turn_info && view.turn_date) {
        ui.turn_info.textContent = view.turn_date
    }

    if (ui.turn_info) {
        ui.turn_info.className = view.turn?.startsWith("soviet") ? "turn_soviet" : ""
    }

    if (ui.log && view.log) {
        ui.log.innerHTML = ""
        for (let msg of view.log.slice(-20)) {
            let p = document.createElement("p")
            p.textContent = msg
            ui.log.appendChild(p)
        }
        ui.log.scrollTop = ui.log.scrollHeight
    }

    if (ui.german_score && view.german_score !== undefined) {
        ui.german_score.textContent = view.german_score
    }
    if (ui.soviet_score && view.soviet_score !== undefined) {
        ui.soviet_score.textContent = view.soviet_score
    }

    if (ui.prompt && view.prompt) {
        ui.prompt.textContent = view.prompt
    }

    renderUnits()

    document.querySelectorAll(".role").forEach(el => {
        el.classList.remove("present")
    })

    if (view.players) {
        for (let p of view.players) {
            const roleEl = document.getElementById(`role_${p.role}`)
            if (roleEl) {
                roleEl.classList.add("present")
                const userEl = roleEl.querySelector(".role_user")
                if (userEl) userEl.textContent = p.name || ""
            }
        }
    }

    console.log("莫斯科保卫战更新:", view.phase, view.turn)
}

window.on_init = on_init
window.on_update = on_update
