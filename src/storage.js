"use strict"

function saveGame(game, slot) {
    const saveData = {
        version: 1,
        timestamp: Date.now(),
        slot: slot,
        game: game
    }

    try {
        const key = 'rtt_moscow_save_' + slot
        localStorage.setItem(key, JSON.stringify(saveData))
        return true
    } catch (e) {
        console.error('Failed to save game:', e)
        return false
    }
}

function loadGame(slot) {
    try {
        const key = 'rtt_moscow_save_' + slot
        const data = localStorage.getItem(key)
        if (!data) return null

        const saveData = JSON.parse(data)
        if (saveData.version !== 1) {
            console.warn('Save file version mismatch')
            return null
        }

        return saveData.game
    } catch (e) {
        console.error('Failed to load game:', e)
        return null
    }
}

function deleteSave(slot) {
    try {
        const key = 'rtt_moscow_save_' + slot
        localStorage.removeItem(key)
        return true
    } catch (e) {
        console.error('Failed to delete save:', e)
        return false
    }
}

function listSaves() {
    const saves = []
    try {
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i)
            if (key && key.startsWith('rtt_moscow_save_')) {
                const slot = key.replace('rtt_moscow_save_', '')
                const data = localStorage.getItem(key)
                if (data) {
                    const saveData = JSON.parse(data)
                    saves.push({
                        slot: slot,
                        timestamp: saveData.timestamp,
                        turn: saveData.game.turn,
                        phase: saveData.game.phase
                    })
                }
            }
        }
    } catch (e) {
        console.error('Failed to list saves:', e)
    }
    return saves
}

function hasSave(slot) {
    const key = 'rtt_moscow_save_' + slot
    return localStorage.getItem(key) !== null
}

function exportSave(game) {
    try {
        const exportData = JSON.stringify(game)
        const blob = new Blob([exportData], { type: 'application/json' })
        const url = URL.createObjectURL(blob)

        const a = document.createElement('a')
        a.href = url
        a.download = 'moscow_save_' + Date.now() + '.json'
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)

        return true
    } catch (e) {
        console.error('Failed to export save:', e)
        return false
    }
}

function importSave(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = function(e) {
            try {
                const game = JSON.parse(e.target.result)
                resolve(game)
            } catch (err) {
                reject(err)
            }
        }
        reader.onerror = function() {
            reject(new Error('Failed to read file'))
        }
        reader.readAsText(file)
    })
}

exports.saveGame = saveGame
exports.loadGame = loadGame
exports.deleteSave = deleteSave
exports.listSaves = listSaves
exports.hasSave = hasSave
exports.exportSave = exportSave
exports.importSave = importSave
