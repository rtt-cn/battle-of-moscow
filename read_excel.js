const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

function getUnitType(typeStr) {
    const type = typeStr || '';
    if (type.includes('步兵') || type.includes('Inf')) return 'infantry';
    if (type.includes('摩托化') || type.includes('MotInf')) return 'mechanized';
    if (type.includes('装甲') || type.includes('Pz')) return 'armor';
    if (type.includes('骑兵') || type.includes('Cav')) return 'cavalry';
    if (type.includes('指挥') || type.includes('HQ')) return 'hq';
    if (type.includes('Kat') || type.includes('火箭')) return 'katyusha';
    if (type.includes('工兵') || type.includes('Engineer')) return 'engineer';
    if (type.includes('伞兵') || type.includes('Para')) return 'paratrooper';
    if (type.includes('滑雪') || type.includes('Ski')) return 'ski';
    if (type.includes('民兵') || type.includes('Militia')) return 'militia';
    if (type.includes('工厂') || type.includes('Factory')) return 'factory';
    if (type.includes('要塞') || type.includes('Garrison')) return 'garrison';
    if (type.includes('游击') || type.includes('Part')) return 'partisian';
    return 'infantry';
}

function parseGermanUnitName(filename, army, unitNum, typeStr) {
    const filenameLower = filename.toLowerCase();

    if (filenameLower.includes('ss')) return `SS${typeStr}`;
    if (filenameLower.includes('pzdiv') || filenameLower.includes('pzkg')) return `${unitNum}装甲师`;
    if (filenameLower.includes('motinf') || filenameLower.includes('mi')) return `${unitNum}摩托化步兵`;
    if (filenameLower.includes('infregt') || filenameLower.includes('fir')) return `${unitNum}步兵团`;
    if (filenameLower.includes('cavdiv')) return `${unitNum}骑兵师`;
    if (filenameLower.includes('pzbde')) return `${unitNum}装甲旅`;
    if (filenameLower.includes('supply')) return `${army}补给线`;
    if (filenameLower.includes('outofsupply')) return '补给中断';

    return `${army}-${unitNum}`;
}

function isReducedForm(filename) {
    return filename.includes('-r.png') || filename.includes('-r.');
}

function extractGermanUnitFromRow(row) {
    if (!row || row.length < 6) return null;

    const filename = row[1] || '';
    if (!filename || !filename.includes('.png')) return null;

    const scale = row[2] || '';
    const typeStr = row[3] || '';
    const army = row[4] || '';
    const unitNum = row[5] || '';
    const frontCombat = row[6] || '';
    const backCombat = row[7] || '';
    const note = row[row.length - 1] || '';

    let frontAtk = 0, frontDef = 0, frontMov = 0;
    let backAtk = 0, backDef = 0, backMov = 0;

    if (typeof frontCombat === 'number') {
        const str = String(frontCombat);
        if (str.length === 5) {
            frontAtk = parseInt(str[0]);
            frontDef = parseInt(str[1]);
            frontMov = parseInt(str.substring(2)) / 100;
        } else if (str.length === 4) {
            frontAtk = parseInt(str[0]);
            frontDef = parseInt(str[1]);
            frontMov = parseInt(str.substring(2)) / 10;
        }
    } else if (typeof frontCombat === 'string' && frontCombat.includes('-')) {
        const parts = frontCombat.split('-');
        frontAtk = parseInt(parts[0]) || 0;
        frontDef = parseInt(parts[1]) || 0;
        frontMov = parseInt(parts[2]) || 0;
    }

    if (typeof backCombat === 'number') {
        const str = String(backCombat);
        if (str.length === 5) {
            backAtk = parseInt(str[0]);
            backDef = parseInt(str[1]);
            backMov = parseInt(str.substring(2)) / 100;
        } else if (str.length === 4) {
            backAtk = parseInt(str[0]);
            backDef = parseInt(str[1]);
            backMov = parseInt(str.substring(2)) / 10;
        }
    } else if (typeof backCombat === 'string' && backCombat.includes('-')) {
        const parts = backCombat.split('-');
        backAtk = parseInt(parts[0]) || 0;
        backDef = parseInt(parts[1]) || 0;
        backMov = parseInt(parts[2]) || 0;
    }

    const unitType = getUnitType(typeStr);
    const isReduced = isReducedForm(filename);
    const name = parseGermanUnitName(filename, army, unitNum, typeStr);

    return {
        name,
        image: filename,
        combat: frontAtk,
        defense: frontDef,
        movement: Math.round(frontMov),
        type: unitType,
        side: 'German',
        army: army,
        unitNum: unitNum,
        scale: scale,
        frontStats: { attack: frontAtk, defense: frontDef, movement: Math.round(frontMov) },
        backStats: { attack: backAtk, defense: backDef, movement: Math.round(backMov) },
        isReduced: isReduced,
        note: note,
        isUnknown: false
    };
}

function extractSovietUnitFromRow(row) {
    if (!row || row.length < 6) return null;

    const filename = row[1] || '';
    if (!filename || !filename.includes('.png')) return null;

    const scale = row[2] || '';
    const typeStr = row[3] || '';
    const unitNum = row[4] || '';
    const frontCombat = row[5] || '';
    const backCombat = row[6] || '';
    const note = row[row.length - 1] || '';

    let frontAtk = 0, frontDef = 0, frontMov = 0;
    let backAtk = 0, backDef = 0, backMov = 0;

    if (typeof frontCombat === 'number') {
        const str = String(frontCombat);
        if (str.length === 5) {
            frontAtk = parseInt(str[0]);
            frontDef = parseInt(str[1]);
            frontMov = parseInt(str.substring(2)) / 100;
        } else if (str.length === 4) {
            frontAtk = parseInt(str[0]);
            frontDef = parseInt(str[1]);
            frontMov = parseInt(str.substring(2)) / 10;
        }
    } else if (typeof frontCombat === 'string' && frontCombat.includes('-')) {
        const parts = frontCombat.split('-');
        if (parts[0].startsWith('(')) {
            frontAtk = parseInt(parts[0].replace('(', ''));
            frontDef = parseInt(parts[1]);
            frontMov = parseInt(parts[2]) || 0;
        } else {
            frontAtk = parseInt(parts[0]) || 0;
            frontDef = parseInt(parts[1]) || 0;
            frontMov = parseInt(parts[2]) || 0;
        }
    }

    if (typeof backCombat === 'number') {
        const str = String(backCombat);
        if (str.length === 5) {
            backAtk = parseInt(str[0]);
            backDef = parseInt(str[1]);
            backMov = parseInt(str.substring(2)) / 100;
        } else if (str.length === 4) {
            backAtk = parseInt(str[0]);
            backDef = parseInt(str[1]);
            backMov = parseInt(str.substring(2)) / 10;
        }
    } else if (typeof backCombat === 'string' && backCombat.includes('-')) {
        const parts = backCombat.split('-');
        if (parts[0].startsWith('(')) {
            backAtk = parseInt(parts[0].replace('(', ''));
            backDef = parseInt(parts[1]);
            backMov = parseInt(parts[2]) || 0;
        } else {
            backAtk = parseInt(parts[0]) || 0;
            backDef = parseInt(parts[1]) || 0;
            backMov = parseInt(parts[2]) || 0;
        }
    }

    const unitType = getUnitType(typeStr);
    const isReduced = isReducedForm(filename);
    const isUnknown = note.includes('未知') || filename.includes('-u-');

    let name = '';
    const filenameLower = filename.toLowerCase();
    if (filenameLower.includes('cavdiv')) name = `${unitNum}骑兵师`;
    else if (filenameLower.includes('hq-army')) name = `${unitNum}集团军指挥部`;
    else if (filenameLower.includes('tk-div')) name = `${unitNum}坦克师`;
    else if (filenameLower.includes('tk-bde')) name = `${unitNum}坦克旅`;
    else if (filenameLower.includes('inf-div')) name = `${unitNum}步兵师`;
    else if (filenameLower.includes('kat-bn')) name = `${unitNum}火箭炮营`;
    else if (filenameLower.includes('ski-bn')) name = `${unitNum}滑雪营`;
    else if (filenameLower.includes('part-bde')) name = `${unitNum}游击旅`;
    else if (filenameLower.includes('para-bde')) name = `${unitNum}空降旅`;
    else name = `${typeStr}${unitNum}`;

    return {
        name,
        image: filename,
        combat: frontAtk,
        defense: frontDef,
        movement: Math.round(frontMov),
        type: unitType,
        side: 'Soviet',
        unitNum: unitNum,
        scale: scale,
        frontStats: { attack: frontAtk, defense: frontDef, movement: Math.round(frontMov) },
        backStats: { attack: backAtk, defense: backDef, movement: Math.round(backMov) },
        isReduced: isReduced,
        note: note,
        isUnknown: isUnknown
    };
}

function processGermanUnits(rawRows) {
    const units = [];
    let baseIndex = 1;

    for (let i = 0; i < rawRows.length; i++) {
        const unit = extractGermanUnitFromRow(rawRows[i]);
        if (!unit) continue;
        if (unit.combat === 0 && unit.defense === 0 && unit.type === 'infantry') continue;

        if (unit.isReduced) {
            unit.id = `GE${baseIndex}R`;
            units.push(unit);
        } else {
            unit.id = `GE${baseIndex}`;
            const reducedUnit = { ...unit };
            const filenameParts = unit.image.replace('.png', '').split('-');
            reducedUnit.image = filenameParts.slice(0, -1).join('-') + '-r.png';
            reducedUnit.id = `GE${baseIndex}R`;
            reducedUnit.isReduced = true;
            units.push(unit);
            units.push(reducedUnit);
            baseIndex++;
        }
    }
    return units;
}

function processSovietUnits(rawRows) {
    const units = [];
    let baseIndex = 1;

    for (let i = 0; i < rawRows.length; i++) {
        const unit = extractSovietUnitFromRow(rawRows[i]);
        if (!unit) continue;
        if (unit.combat === 0 && unit.defense === 0 && unit.type === 'infantry') continue;

        if (unit.isReduced) {
            unit.id = `SU${baseIndex}R`;
            units.push(unit);
        } else {
            unit.id = `SU${baseIndex}`;
            const reducedUnit = { ...unit };
            const filenameParts = unit.image.replace('.png', '').split('-');
            reducedUnit.image = filenameParts.slice(0, -1).join('-') + '-r.png';
            reducedUnit.id = `SU${baseIndex}R`;
            reducedUnit.isReduced = true;
            units.push(unit);
            units.push(reducedUnit);
            baseIndex++;
        }
    }
    return units;
}

function readGermanExcel(filePath) {
    const workbook = XLSX.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    return XLSX.utils.sheet_to_json(worksheet, { header: 1 });
}

function readSovietExcel(filePath) {
    const workbook = XLSX.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    return XLSX.utils.sheet_to_json(worksheet, { header: 1 });
}

const germanPath = path.join(__dirname, '莫斯科攻防战德军.xlsx');
const sovietPath = path.join(__dirname, '莫斯科攻防战苏军.xlsx');
const germanOutputPath = path.join(__dirname, 'src', 'data', 'german_units.json');
const sovietOutputPath = path.join(__dirname, 'src', 'data', 'soviet_units.json');

const germanRaw = fs.existsSync(germanPath) ? readGermanExcel(germanPath) : [];
const sovietRaw = fs.existsSync(sovietPath) ? readSovietExcel(sovietPath) : [];

const germanUnits = processGermanUnits(germanRaw.slice(1));
const sovietUnits = processSovietUnits(sovietRaw.slice(1));

console.log(`German units: ${germanUnits.length}`);
console.log(`Soviet units: ${sovietUnits.length}`);

console.log("\n=== Sample German Units ===");
germanUnits.slice(0, 6).forEach((u, i) => {
    console.log(`${i + 1}. ${u.id}: ${u.name} (${u.isReduced ? 'Reduced' : 'Full'})`);
    console.log(`   Type: ${u.type}, Image: ${u.image}`);
    console.log(`   Combat: ${u.combat}, Defense: ${u.defense}, Movement: ${u.movement}`);
});

console.log("\n=== Sample Soviet Units ===");
sovietUnits.slice(0, 12).forEach((u, i) => {
    console.log(`${i + 1}. ${u.id}: ${u.name} (${u.isReduced ? 'Reduced' : 'Full'})`);
    console.log(`   Type: ${u.type}, Image: ${u.image}`);
    console.log(`   isUnknown: ${u.isUnknown}`);
});

fs.writeFileSync(germanOutputPath, JSON.stringify(germanUnits, null, 2), 'utf8');
fs.writeFileSync(sovietOutputPath, JSON.stringify(sovietUnits, null, 2), 'utf8');
console.log(`\nGerman units saved to: ${germanOutputPath}`);
console.log(`Soviet units saved to: ${sovietOutputPath}`);