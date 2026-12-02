"use strict"

/* global view, player, send_action, action_button */

let mapData = null
let unitsData = null
let hexElements = {}
let unitElements = {}
let mapImage = null
let coordToTileMap = null
let mapRendered = false

console.log("=== play.js 已加载 (莫斯科保卫战版本) ===");

let ui = {
    german_score: document.getElementById("german_score"),
    soviet_score: document.getElementById("soviet_score"),
    map: document.getElementById("map"),
    prompt: document.getElementById("prompt"),
    log: document.getElementById("log"),
}

function buildCoordMap() {
    if (!mapData || coordToTileMap) return
    coordToTileMap = new Map()
    for (let tile of mapData.tiles) {
        const coord = tile.coordID || tile.displayCoord
        if (coord) {
            coordToTileMap.set(coord, tile)
        }
    }
}

function loadGameData(renderMapAfterLoad = true) {
    Promise.all([
        fetch('mainmap.json').then(r => r.json()),
        fetch('src/data/german_units.json').then(r => r.json()),
        fetch('src/data/soviet_units.json').then(r => r.json())
    ])
    .then(([map, germanUnits, sovietUnits]) => {
        mapData = map
        unitsData = { german: germanUnits, soviet: sovietUnits }
        buildCoordMap()
        if (renderMapAfterLoad) {
            renderMap()
        }
        if (view) {
            renderUnits()
            highlightHexes()
            highlightUnits()
        }
    })
    .catch(error => {
        console.error('Error loading game data:', error)
    })
}

function hexToPixel(q, r, radius, offX, offY) {
    const sqrt3 = Math.sqrt(3)
    const x = radius * (3/2 * q) + offX
    const y = radius * sqrt3 * (r + q/2) + offY
    return { x, y }
}

function coordToHex(coord) {
    if (!coordToTileMap) return null
    const tile = coordToTileMap.get(coord)
    if (tile) {
        return { q: tile.q, r: tile.r }
    }
    return null
}

function renderMap() {
    if (!mapData || !ui.map) return
    if (mapRendered) return

    mapRendered = true

    ui.map.innerHTML = ''
    hexElements = {}

    const { baseRadius: hexRadius, gOffX, gOffY, tiles } = mapData

    mapImage = document.createElement('img')
    mapImage.src = 'Map 150 Q12.jpg?t=' + Date.now()
    mapImage.style.display = 'block'
    mapImage.style.position = 'absolute'
    mapImage.style.top = '0'
    mapImage.style.left = '0'
    mapImage.style.width = '100%'
    mapImage.style.height = '100%'
    mapImage.onerror = function() {
        console.error('地图图片加载失败')
        this.style.display = 'none'
    }

    mapImage.onload = function() {
        ui.map.style.width = mapImage.naturalWidth + 'px'
        ui.map.style.height = mapImage.naturalHeight + 'px'
        const mapwrap = document.getElementById('mapwrap')
        if (mapwrap) {
            mapwrap.style.width = mapImage.naturalWidth + 'px'
            mapwrap.style.height = mapImage.naturalHeight + 'px'
        }
        console.log(`地图图片尺寸: ${mapImage.naturalWidth}x${mapImage.naturalHeight}`)
    }
    mapImage.onerror = function() {
        console.error('Failed to load map image:', mapImage.src)
    }
    ui.map.appendChild(mapImage)

    const grid = document.createElement('div')
    grid.className = 'hex-grid'

    const hexWidth = hexRadius * Math.sqrt(3)
    const hexHeight = hexRadius * 2

    tiles.forEach(tile => {
        const { q, r, coordID, displayCoord, layers } = tile
        const pos = hexToPixel(q, r, hexRadius, gOffX, gOffY)

        const cityCoord = displayCoord || coordID

        const hex = document.createElement('div')
        hex.className = 'hex'
        hex.dataset.q = q
        hex.dataset.r = r
        hex.dataset.coord = cityCoord

        hex.style.width = hexWidth + 'px'
        hex.style.height = hexHeight + 'px'
        hex.style.left = (pos.x - hexWidth / 2) + 'px'
        hex.style.top = (pos.y - hexHeight / 2) + 'px'

        const tileLayers = layers || []

        // TODO: 地形显示已注释
        // if (tileLayers.includes('lake')) {
        //     hex.classList.add('terrain-lake')
        // } else if (tileLayers.includes('forest')) {
        //     hex.classList.add('terrain-forest')
        // } else if (tileLayers.includes('wetland')) {
        //     hex.classList.add('terrain-wetland')
        // } else if (tileLayers.includes('mountain')) {
        //     hex.classList.add('terrain-mountain')
        // } else if (tileLayers.includes('city')) {
        //     hex.classList.add('terrain-city')
        // } else if (tileLayers.includes('town')) {
        //     hex.classList.add('terrain-town')
        // } else if (tileLayers.includes('supply')) {
        //     hex.classList.add('terrain-supply')
        // }

        hex.addEventListener('click', () => onHexClick(cityCoord))

        grid.appendChild(hex)
        hexElements[`${q},${r}`] = hex
    })

    ui.map.appendChild(grid)

    // TODO: 格边地形显示已注释
    /*
    const edges = mapData.edges || []
    if (edges.length > 0) {
        const edgeLayer = document.createElement('div')
        edgeLayer.className = 'edge-layer'
        edgeLayer.style.position = 'absolute'
        edgeLayer.style.top = '0'
        edgeLayer.style.left = '0'
        edgeLayer.style.width = '100%'
        edgeLayer.style.height = '100%'
        edgeLayer.style.pointerEvents = 'none'
        edgeLayer.style.zIndex = '5'

        edges.forEach(edge => {
            if (!edge || !Array.isArray(edge) || edge.length < 2) return

            const hexPair = edge[0]
            const typesObj = edge[1]

            let types = []
            if (typesObj && typeof typesObj === 'object') {
                if (Array.isArray(typesObj.value)) {
                    types = typesObj.value
                } else if (Array.isArray(typesObj)) {
                    types = typesObj
                } else if (typesObj.types) {
                    types = typesObj.types
                }
            }

            if (types.length === 0) return

            const [hex1, hex2] = hexPair.split('|')
            const [q1, r1] = hex1.split(',').map(Number)
            const [q2, r2] = hex2.split(',').map(Number)

            const c1 = hexToPixel(q1, r1, hexRadius, gOffX, gOffY)
            const c2 = hexToPixel(q2, r2, hexRadius, gOffX, gOffY)

            const midX = (c1.x + c2.x) / 2
            const midY = (c1.y + c2.y) / 2

            const dx = c2.x - c1.x
            const dy = c2.y - c1.y
            const len = Math.sqrt(dx*dx + dy*dy)
            const nx = -dy / len
            const ny = dx / len

            const svgNS = "http://www.w3.org/2000/svg"

            types.forEach(edgeType => {
                const svg = document.createElementNS(svgNS, "svg")
                svg.setAttribute("class", "edge-svg")
                svg.style.position = "absolute"
                svg.style.top = "0"
                svg.style.left = "0"
                svg.style.width = "100%"
                svg.style.height = "100%"
                svg.style.pointerEvents = "none"
                svg.style.zIndex = "4"

                const line = document.createElementNS(svgNS, "line")

                if (edgeType === 'river' || edgeType === 'lake') {
                    const edgeLen = hexRadius * Math.sqrt(3)
                    line.setAttribute("x1", midX + nx * edgeLen / 2)
                    line.setAttribute("y1", midY + ny * edgeLen / 2)
                    line.setAttribute("x2", midX - nx * edgeLen / 2)
                    line.setAttribute("y2", midY - ny * edgeLen / 2)
                } else {
                    line.setAttribute("x1", c1.x)
                    line.setAttribute("y1", c1.y)
                    line.setAttribute("x2", c2.x)
                    line.setAttribute("y2", c2.y)
                }

                const edgeColors = {
                    'river': '#0277bd',
                    'road1': '#ffeb3b',
                    'road2': '#ff9800',
                    'lake': '#00acc1',
                    'railway': '#e91e63'
                }
                const edgeWidths = {
                    'river': 5,
                    'road1': 4,
                    'road2': 3.5,
                    'lake': 5,
                    'railway': 4
                }

                line.setAttribute("stroke", edgeColors[edgeType] || '#333')
                line.setAttribute("stroke-width", edgeWidths[edgeType] || 3)
                line.setAttribute("stroke-linecap", "round")

                if (edgeType === 'railway') {
                    line.setAttribute("stroke-dasharray", "8,4")
                }

                svg.appendChild(line)
                edgeLayer.appendChild(svg)
            })
        })

        ui.map.appendChild(edgeLayer)
    }
    */

    console.log(`地图渲染完成: ${tiles.length} 个格子`)
}

function renderUnits() {
    if (!view || !view.units) return
    if (!mapData) return

    const { baseRadius: hexRadius, gOffX, gOffY } = mapData
    const hexWidth = hexRadius * Math.sqrt(3)
    const size = hexWidth * 0.6

    const currentUnitIds = new Set(view.units.map(u => u.id))
    for (let id in unitElements) {
        if (!currentUnitIds.has(id)) {
            unitElements[id].remove()
            delete unitElements[id]
        }
    }

    const hexGroups = {}
    view.units.forEach(unit => {
        if (!hexGroups[unit.hex]) hexGroups[unit.hex] = []
        hexGroups[unit.hex].push(unit)
    })

    function getStackOffset(index, total) {
        if (total <= 1) return { x: 0, y: 0 }
        const spacing = size * 0.5
        const startOffset = ((total - 1) * spacing) / 2
        return {
            x: 0,
            y: startOffset - index * spacing
        }
    }

    view.units.forEach((unit, unitIndex) => {
        const hexCoord = coordToHex(unit.hex)
        if (!hexCoord) return

        const pos = hexToPixel(hexCoord.q, hexCoord.r, hexRadius, gOffX, gOffY)
        let unitEl = unitElements[unit.id]

        const hexUnits = hexGroups[unit.hex] || []
        const stackIndex = hexUnits.indexOf(unit)
        const offset = getStackOffset(stackIndex, hexUnits.length)

        if (!unitEl) {
            unitEl = document.createElement('div')
            unitEl.className = 'unit ' + (unit.side === 'German' ? 'unit-german' : 'unit-soviet')
            unitEl.dataset.id = unit.id
            unitEl.dataset.side = unit.side
            unitEl.style.position = 'absolute'
            unitEl.style.zIndex = '10'

            const img = document.createElement('img')
            const imgSrc = 'images/' + getUnitImage(unit.id)
            img.src = imgSrc
            img.draggable = false
            img.style.width = '100%'
            img.style.height = '100%'
            img.onerror = function() {
                this.style.display = 'none'
            }

            const stats = document.createElement('div')
            stats.className = 'unit-stats'
            stats.textContent = `${unit.combat}-${unit.movement}`

            unitEl.appendChild(img)
            unitEl.appendChild(stats)

            unitEl.addEventListener('click', (e) => {
                e.stopPropagation()
                onUnitClick(unit.id)
            })

            ui.map.appendChild(unitEl)
            unitElements[unit.id] = unitEl
        }

        unitEl.classList.toggle('disorganized', !!unit.disorganized)
        unitEl.style.width = size + 'px'
        unitEl.style.height = size + 'px'
        unitEl.style.left = (pos.x - size / 2 + offset.x) + 'px'
        unitEl.style.top = (pos.y - size / 2 + offset.y) + 'px'
    })
}

function getUnitImage(unit) {
    if (!unitsData) return '1-1.jpg'

    let id = typeof unit === 'string' ? unit : unit.id

    let image = null

    if (unitsData.german) {
        const german = unitsData.german.find(u => u.id === id)
        if (german) image = german.image
    }

    if (!image && unitsData.soviet) {
        const soviet = unitsData.soviet.find(u => u.id === id)
        if (soviet) image = soviet.image
    }

    return image || '1-1.jpg'
}

function onHexClick(coord) {
    if (view && view.actions) {
        if (view.actions.move && Array.isArray(view.actions.move)) {
            for (let moveArg of view.actions.move) {
                const [hex, cost] = moveArg.split(':')
                if (hex === coord) {
                    send_action('move', moveArg)
                    return
                }
            }
        }
        if (view.actions.target && Array.isArray(view.actions.target) && view.actions.target.includes(coord)) {
            send_action('target', coord)
            return
        }
    }
}

function onUnitClick(id) {
    try {
        if (!view) return
        const actions = view.actions
        if (!actions) return

        if (Array.isArray(actions.unit) && actions.unit.includes(id)) {
            send_action('unit', id)
            return
        }

        const unit = view.units.find(u => u.id === id)
        if (unit) {
            const hex = unit.hex

            if (Array.isArray(actions.move)) {
                const matched = actions.move.find(moveArg => {
                    const [targetHex] = moveArg.split(":")
                    return targetHex === hex
                })
                if (matched) {
                    send_action('move', matched)
                    return
                }
            }
        }
    } catch (e) {
        console.error('onUnitClick error:', e)
    }
}

function highlightHexes() {
    if (!view || !mapData) return

    const highlightSet = new Set()
    const targetSet = new Set()

    if (view.actions) {
        if (view.actions.move && Array.isArray(view.actions.move)) {
            view.actions.move.forEach(moveArg => {
                const [hex] = moveArg.split(':')
                highlightSet.add(hex)
            })
        }

        if (view.actions.target && Array.isArray(view.actions.target)) {
            view.actions.target.forEach(hex => targetSet.add(hex))
        }
    }

    for (let key in hexElements) {
        const hexEl = hexElements[key]
        const coord = hexEl.dataset.coord
        hexEl.classList.toggle('highlight', highlightSet.has(coord))
        hexEl.classList.toggle('attack-target', targetSet.has(coord))
    }
}

function highlightUnits() {
    if (!view || !view.actions) return

    const selectableSet = new Set(view.actions.unit || [])

    for (let id in unitElements) {
        const unitEl = unitElements[id]
        const isSelectable = selectableSet.has(id)
        unitEl.classList.toggle('selectable', isSelectable)
    }
}

function on_init() {
    loadGameData()
}

function updateStatusBar() {
    if (!view) return

    const turnDisplay = document.getElementById('turn-display')
    const phaseDisplay = document.getElementById('phase-display')
    const weatherDisplay = document.getElementById('weather-display')

    if (turnDisplay && view.turn) {
        const yearText = view.year || '1941'
        turnDisplay.textContent = `第 ${view.turn} 回合`
    }

    if (phaseDisplay && view.phase) {
        const phaseNames = {
            'german_move': '德军移动',
            'german_combat': '德军战斗',
            'soviet_move': '苏军移动',
            'soviet_combat': '苏军战斗',
            'german_supply': '德军补给',
            'soviet_supply': '苏军补给'
        }
        phaseDisplay.textContent = phaseNames[view.phase] || view.phase
    }

    if (weatherDisplay && view.weather) {
        const weatherNames = {
            'clear': '晴天',
            'rain': '雨天',
            'snow': '雪天',
            'frozen': '冻结天'
        }
        weatherDisplay.textContent = weatherNames[view.weather] || view.weather
    }

    const germanSupply = document.getElementById('german-supply')
    const germanArmorRepair = document.getElementById('german-armor-repair')
    const germanTrack = document.getElementById('german-track')

    if (germanSupply && view.german !== undefined) {
        germanSupply.textContent = view.german.supply || '-'
    }
    if (germanArmorRepair && view.german !== undefined) {
        germanArmorRepair.textContent = view.german.armorRepair || '-'
    }
    if (germanTrack && view.german !== undefined) {
        germanTrack.textContent = view.german.trackLoss || '-'
    }

    const sovietWill = document.getElementById('soviet-will')
    const sovietRevealed = document.getElementById('soviet-revealed')
    const sovietReserve = document.getElementById('soviet-reserve')

    if (sovietWill && view.soviet !== undefined) {
        sovietWill.textContent = view.soviet.will || '-'
    }
    if (sovietRevealed && view.soviet !== undefined) {
        sovietRevealed.textContent = view.soviet.revealed || '-'
    }
    if (sovietReserve && view.soviet !== undefined) {
        sovietReserve.textContent = view.soviet.reserve || '-'
    }

    const germanLosses = document.getElementById('german-losses')
    const sovietLosses = document.getElementById('soviet-losses')

    if (germanLosses && view.losses !== undefined) {
        germanLosses.textContent = view.losses.german || 0
    }
    if (sovietLosses && view.losses !== undefined) {
        sovietLosses.textContent = view.losses.soviet || 0
    }

    const confusedDisplay = document.getElementById('confused-display')
    if (confusedDisplay && view.units) {
        const confusedCount = view.units.filter(u => u.isConfused).length
        confusedDisplay.textContent = confusedCount > 0 ? `${confusedCount}个` : '-'
    }

    const cutsupplyDisplay = document.getElementById('cutsupply-display')
    if (cutsupplyDisplay && view.units) {
        const cutCount = view.units.filter(u => u.isCutSupply).length
        cutsupplyDisplay.textContent = cutCount > 0 ? `${cutCount}个` : '-'
    }

    const isolatedDisplay = document.getElementById('isolated-display')
    if (isolatedDisplay && view.units) {
        const isoCount = view.units.filter(u => u.isIsolated).length
        isolatedDisplay.textContent = isoCount > 0 ? `${isoCount}个` : '-'
    }

    const supplylineDisplay = document.getElementById('supplyline-display')
    if (supplylineDisplay) {
        supplylineDisplay.textContent = view.supplyLineStatus || '-'
    }

    const germanAssaultDisplay = document.getElementById('german-assault-display')
    if (germanAssaultDisplay) {
        germanAssaultDisplay.textContent = view.germanAssault || '-'
    }

    const sovietSnowDisplay = document.getElementById('soviet-snow-display')
    if (sovietSnowDisplay) {
        sovietSnowDisplay.textContent = view.sovietSnow || '-'
    }

    const airSupportDisplay = document.getElementById('air-support-display')
    if (airSupportDisplay) {
        airSupportDisplay.textContent = view.airSupport || '-'
    }

    const fortDisplay = document.getElementById('fort-display')
    if (fortDisplay) {
        fortDisplay.textContent = view.fortCount || '-'
    }

    const roadCutDisplay = document.getElementById('road-cut-display')
    if (roadCutDisplay) {
        roadCutDisplay.textContent = view.roadCut || '-'
    }

    const riverDisplay = document.getElementById('river-display')
    if (riverDisplay) {
        riverDisplay.textContent = view.riverStatus || '-'
    }
}

function on_update() {
    if (!view) return

    if (view.german_score !== undefined)
        ui.german_score.textContent = view.german_score
    if (view.soviet_score !== undefined)
        ui.soviet_score.textContent = view.soviet_score

    if (!mapData) {
        loadGameData()
    } else {
        renderUnits()
        highlightHexes()
        highlightUnits()
    }

    updateStatusBar()

    let turnInfo = document.getElementById("turn_info")
    if (turnInfo && view.turn) {
        turnInfo.innerHTML = `<div class="turn_header">1941年</div><div class="turn_number">第 ${view.turn} 回合</div><div class="turn_date">${view.turn_date || ''}</div>`
    }

    const actionsDiv = document.getElementById("actions")
    if (actionsDiv) {
        actionsDiv.replaceChildren()
    }

    if (view && view.actions) {
        if (view.active === player) {
            action_button("done", "结束")
        }

        if (view.active === player) {
            if (view.actions.roll) {
                action_button("roll", "掷骰进攻")
            }
            if (view.actions.select_all) {
                action_button("select_all", "全选")
            }
            if (view.actions.cancel) {
                action_button("cancel", "取消")
            }
            if (view.actions.finish) {
                action_button("finish", "完成")
            }
        }
    }
}

function on_log(text) {
    let p = document.createElement("div")
    p.textContent = text
    return p
}

function toggle_weather_dialog() {
    const dialog = document.getElementById('weather_dialog')
    if (dialog) {
        dialog.hidden = !dialog.hidden
        if (!dialog.hidden) updateWeatherDialog()
    }
}

function toggle_units_dialog() {
    const dialog = document.getElementById('units_dialog')
    if (dialog) {
        dialog.hidden = !dialog.hidden
        if (!dialog.hidden) updateUnitsDialog()
    }
}

function toggle_losses_dialog() {
    const dialog = document.getElementById('losses_dialog')
    if (dialog) {
        dialog.hidden = !dialog.hidden
        if (!dialog.hidden) updateLossesDialog()
    }
}

function toggle_supply_dialog() {
    const dialog = document.getElementById('supply_dialog')
    if (dialog) {
        dialog.hidden = !dialog.hidden
        if (!dialog.hidden) updateSupplyDialog()
    }
}

function toggle_faction_dialog() {
    const dialog = document.getElementById('faction_dialog')
    if (dialog) {
        dialog.hidden = !dialog.hidden
        if (!dialog.hidden) updateFactionDialog()
    }
}

function updateWeatherDialog() {
    const content = document.getElementById('weather_content')
    if (!content || !view) return

    const phaseNames = {
        'german_move': '德军移动',
        'german_combat': '德军战斗',
        'soviet_move': '苏军移动',
        'soviet_combat': '苏军战斗',
        'german_supply': '德军补给判定',
        'soviet_supply': '苏军补给判定'
    }

    const weatherNames = {
        'clear': '晴天',
        'rain': '雨天',
        'snow': '雪天',
        'frozen': '冻结天'
    }

    const weather = view.weather || 'clear'
    let weatherEffect = ''
    if (weather === 'snow') {
        weatherEffect = '德军装甲移动力减半 / 履带损耗生效'
    } else if (weather === 'frozen') {
        weatherEffect = '河流可通行 / 二级道路特权恢复'
    } else if (weather === 'rain') {
        weatherEffect = '德军装甲移动力减半'
    }

    content.innerHTML = `
        <div class="dialog-section">
            <h3>当前状态</h3>
            <p>回合: ${view.turn || '-'} | 阶段: ${phaseNames[view.phase] || '-'}</p>
            <p>天气: ${weatherNames[weather] || weather}</p>
            ${weatherEffect ? `<p class="weather-effect">${weatherEffect}</p>` : ''}
        </div>
        <div class="dialog-section">
            <h3>近3回合日志</h3>
            <div class="log-entries">${getRecentWeatherLogs()}</div>
        </div>
    `
}

function getRecentWeatherLogs() {
    if (!view || !view.weatherLog) return '<p>无记录</p>'
    const logs = view.weatherLog.slice(-3)
    return logs.map(log => `<p>${log}</p>`).join('') || '<p>无记录</p>'
}

function updateUnitsDialog() {
    const content = document.getElementById('units_content')
    if (!content || !view) return

    const germanUnits = (view.units || []).filter(u => u.side === 'German')
    const sovietUnits = (view.units || []).filter(u => u.side === 'Soviet')

    content.innerHTML = `
        <div class="units-columns">
            <div class="units-column german">
                <h3>德军单位 (${germanUnits.length})</h3>
                ${germanUnits.map(u => createUnitRow(u)).join('')}
            </div>
            <div class="units-column soviet">
                <h3>苏军单位 (${sovietUnits.length})</h3>
                ${sovietUnits.map(u => createUnitRow(u)).join('')}
            </div>
        </div>
    `

    content.querySelectorAll('.unit-row').forEach(row => {
        row.addEventListener('click', () => {
            const coord = row.dataset.coord
            panToHex(coord)
        })
    })
}

function createUnitRow(unit) {
    const statusTags = []
    if (unit.isConfused) statusTags.push('混乱')
    if (unit.isIsolated) statusTags.push('孤立')
    if (unit.isCutSupply) statusTags.push('断补')
    if (unit.isUnknown) statusTags.push('未知')
    if (unit.isSnowSled) statusTags.push('雪橇')
    if (unit.isRepairDone) statusTags.push('维修完成')

    return `
        <div class="unit-row" data-coord="${unit.hex}">
            <span class="unit-coord">${unit.hex}</span>
            <span class="unit-name">${unit.name}</span>
            <span class="unit-stats">${unit.combat}-${unit.defense}-${unit.movement}</span>
            ${statusTags.length ? `<span class="unit-tags">${statusTags.join(',')}</span>` : ''}
        </div>
    `
}

function panToHex(coord) {
    const hexEl = document.querySelector(`[data-coord="${coord}"]`)
    if (hexEl) {
        hexEl.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' })
    }
}

function updateLossesDialog() {
    const content = document.getElementById('losses_content')
    if (!content || !view) return

    const germanLosses = view.losses?.german || 0
    const sovietLosses = view.losses?.soviet || 0
    const germanEliminated = view.eliminated?.german || {}
    const sovietEliminated = view.eliminated?.soviet || {}

    let ruleEffect = ''
    if (sovietLosses >= 10) {
        ruleEffect = '苏军累计损失≥10：德军攻击战力比右移2列'
    }

    content.innerHTML = `
        <div class="losses-columns">
            <div class="losses-column german">
                <h3>德军战损</h3>
                <p>累计损失: <strong>${germanLosses}</strong> 点</p>
                <p>全灭单位:</p>
                <ul>${Object.entries(germanEliminated).map(([type, count]) => `<li>${type}: ${count}</li>`).join('')}</ul>
            </div>
            <div class="losses-column soviet">
                <h3>苏军战损</h3>
                <p>累计损失: <strong>${sovietLosses}</strong> 点</p>
                <p>全灭单位:</p>
                <ul>${Object.entries(sovietEliminated).map(([type, count]) => `<li>${type}: ${count}</li>`).join('')}</ul>
            </div>
        </div>
        ${ruleEffect ? `<div class="rule-effect">${ruleEffect}</div>` : ''}
        <div class="losses-log">
            <h3>回合战损日志</h3>
            ${getLossesLog()}
        </div>
    `
}

function getLossesLog() {
    if (!view || !view.lossesLog) return '<p>无记录</p>'
    return view.lossesLog.slice(-5).map(log => `<p>${log}</p>`).join('')
}

function updateSupplyDialog() {
    const content = document.getElementById('supply_content')
    if (!content || !view) return

    const germanUnits = (view.units || []).filter(u => u.side === 'German')
    const sovietUnits = (view.units || []).filter(u => u.side === 'Soviet')

    const germanCutSupply = germanUnits.filter(u => u.isCutSupply)
    const germanIsolated = germanUnits.filter(u => u.isIsolated)
    const sovietCutSupply = sovietUnits.filter(u => u.isCutSupply)
    const sovietIsolated = sovietUnits.filter(u => u.isIsolated)

    content.innerHTML = `
        <div class="supply-columns">
            <div class="supply-column german">
                <h3>德军补给状态</h3>
                <div class="supply-section">
                    <h4>断补单位 (${germanCutSupply.length})</h4>
                    ${germanCutSupply.map(u => `<p class="unit-info" data-coord="${u.hex}">${u.hex}: ${u.name} → 攻击力减半</p>`).join('') || '<p>无</p>'}
                </div>
                <div class="supply-section">
                    <h4>孤立单位 (${germanIsolated.length})</h4>
                    ${germanIsolated.map(u => `<p class="unit-info" data-coord="${u.hex}">${u.hex}: ${u.name}</p>`).join('') || '<p>无</p>'}
                </div>
            </div>
            <div class="supply-column soviet">
                <h3>苏军补给状态</h3>
                <div class="supply-section">
                    <h4>断补单位 (${sovietCutSupply.length})</h4>
                    ${sovietCutSupply.map(u => `<p class="unit-info" data-coord="${u.hex}">${u.hex}: ${u.name}</p>`).join('') || '<p>无</p>'}
                </div>
                <div class="supply-section">
                    <h4>孤立单位 (${sovietIsolated.length})</h4>
                    ${sovietIsolated.map(u => `<p class="unit-info" data-coord="${u.hex}">${u.hex}: ${u.name}</p>`).join('') || '<p>无</p>'}
                </div>
            </div>
        </div>
    `

    content.querySelectorAll('.unit-info[data-coord]').forEach(el => {
        el.addEventListener('click', () => panToHex(el.dataset.coord))
    })
}

function toggle_eliminated_dialog() {
    const dialog = document.getElementById('eliminated_dialog')
    if (dialog) {
        dialog.hidden = !dialog.hidden
        if (!dialog.hidden) updateEliminatedDialog()
    }
}

function updateEliminatedDialog() {
    const content = document.getElementById('eliminated_content')
    if (!content || !view) return

    const eliminated = view.eliminated_units || { german: [], soviet: [] }
    const germanUnits = eliminated.german || []
    const sovietUnits = eliminated.soviet || []

    let html = ''

    html += `
        <div class="side-section">
            <div class="side-title german-title">德军 (${germanUnits.length})</div>
    `
    if (germanUnits.length > 0) {
        html += `<div class="eliminated-units german-units">`
        germanUnits.forEach(u => {
            if (typeof u === 'object' && u.image) {
                html += `<div class="eliminated-unit" title="${u.fullName || u.name}">
                    <img src="images/${u.image}" class="unit-thumb" alt="${u.name}">
                    <span class="unit-name">${u.name}</span>
                </div>`
            } else {
                html += `<div class="eliminated-unit text-only" title="${typeof u === 'object' ? (u.fullName || u.name) : u}">
                    <span class="unit-name-only">${typeof u === 'object' ? (u.fullName || u.name) : u}</span>
                </div>`
            }
        })
        html += `</div>`
    } else {
        html += '<div class="empty-msg">无</div>'
    }
    html += '</div>'

    html += `
        <div class="side-section">
            <div class="side-title soviet-title">苏军 (${sovietUnits.length})</div>
    `
    if (sovietUnits.length > 0) {
        html += `<div class="eliminated-units soviet-units">`
        sovietUnits.forEach(u => {
            if (typeof u === 'object' && u.image) {
                html += `<div class="eliminated-unit" title="${u.fullName || u.name}">
                    <img src="images/${u.image}" class="unit-thumb" alt="${u.name}">
                    <span class="unit-name">${u.name}</span>
                </div>`
            } else {
                html += `<div class="eliminated-unit text-only" title="${typeof u === 'object' ? (u.fullName || u.name) : u}">
                    <span class="unit-name-only">${typeof u === 'object' ? (u.fullName || u.name) : u}</span>
                </div>`
            }
        })
        html += `</div>`
    } else {
        html += '<div class="empty-msg">无</div>'
    }
    html += '</div>'

    content.innerHTML = html
}

function updateFactionDialog() {
    const content = document.getElementById('faction_content')
    if (!content || !view) return

    const germanUnits = (view.units || []).filter(u => u.side === 'German')
    const sovietUnits = (view.units || []).filter(u => u.side === 'Soviet')

    const armorDivisions = germanUnits.filter(u => u.type === 'armor')
    const unknownUnits = sovietUnits.filter(u => u.isUnknown)
    const revealedUnits = sovietUnits.filter(u => !u.isUnknown && u.type !== 'hq')
    const snowSledUnits = sovietUnits.filter(u => u.isSnowSled)
    const reserveUnits = sovietUnits.filter(u => u.isReserve)

    content.innerHTML = `
        <div class="faction-columns">
            <div class="faction-column german">
                <h3>德军专属</h3>
                <div class="faction-section">
                    <h4>装甲师 (${armorDivisions.length})</h4>
                    ${armorDivisions.map(u => `<p class="unit-info" data-coord="${u.hex}">${u.hex}: ${u.name} (${u.combat}-${u.defense}-${u.movement})</p>`).join('') || '<p>无</p>'}
                </div>
            </div>
            <div class="faction-column soviet">
                <h3>苏军专属</h3>
                <div class="faction-section">
                    <h4>未知战力单位</h4>
                    <p>未翻面: ${unknownUnits.length} | 已翻面: ${revealedUnits.length}</p>
                    ${revealedUnits.slice(0, 5).map(u => `<p class="unit-info" data-coord="${u.hex}">${u.hex}: ${u.name} (${u.combat}-${u.defense}-${u.movement})</p>`).join('') || '<p>无</p>'}
                </div>
                <div class="faction-section">
                    <h4>战意标记</h4>
                    <p>可用: ${view.soviet?.will || 0} | 已消耗: ${view.soviet?.willUsed || 0}</p>
                </div>
                <div class="faction-section">
                    <h4>雪橇单位 (${snowSledUnits.length})</h4>
                    ${snowSledUnits.map(u => `<p class="unit-info" data-coord="${u.hex}">${u.hex}: ${u.name}</p>`).join('') || '<p>无</p>'}
                </div>
                <div class="faction-section">
                    <h4>再编成单位 (${reserveUnits.length})</h4>
                    ${reserveUnits.map(u => `<p class="unit-info" data-coord="${u.hex}">${u.hex}: ${u.name}</p>`).join('') || '<p>无</p>'}
                </div>
            </div>
        </div>
    `

    content.querySelectorAll('.unit-info[data-coord]').forEach(el => {
        el.addEventListener('click', () => panToHex(el.dataset.coord))
    })
}

window.on_init = on_init
window.on_update = on_update
window.on_log = on_log