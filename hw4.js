const fs = require('fs');
const path = require('path');
const readline = require('readline');

#!/usr/bin/env node
/**
 * hw4.js - Simple CLI Notes App
 *
 * Usage:
 *   node hw4.js add "title" "body"      Add a note
 *   node hw4.js list                    List all notes
 *   node hw4.js read "title"            Print a note body
 *   node hw4.js remove "title"          Remove a note
 *   node hw4.js edit "title" "newBody"  Edit a note
 *   node hw4.js search "query"          Search titles/bodies
 *   node hw4.js clear                   Remove all notes (asks for confirmation)
 *   node hw4.js help                    Print this help
 *
 * Notes are stored in a JSON file next to this script (notes.json).
 */


const DATA_FILE = path.join(__dirname, 'notes.json');

function ensureDataFile() {
    if (!fs.existsSync(DATA_FILE)) {
        fs.writeFileSync(DATA_FILE, '[]', 'utf8');
    }
}

function loadNotes() {
    ensureDataFile();
    try {
        const raw = fs.readFileSync(DATA_FILE, 'utf8');
        return JSON.parse(raw);
    } catch (e) {
        console.error('Failed to read notes data:', e.message);
        return [];
    }
}

function saveNotes(notes) {
    try {
        fs.writeFileSync(DATA_FILE, JSON.stringify(notes, null, 2), 'utf8');
    } catch (e) {
        console.error('Failed to save notes:', e.message);
    }
}

function addNote(title, body) {
    if (!title) {
        console.error('Error: title is required for add.');
        return;
    }
    const notes = loadNotes();
    if (notes.find(n => n.title === title)) {
        console.error('Error: a note with that title already exists.');
        return;
    }
    notes.push({ title, body: body || '' , created: new Date().toISOString()});
    saveNotes(notes);
    console.log(`Added note "${title}".`);
}

function listNotes() {
    const notes = loadNotes();
    if (notes.length === 0) {
        console.log('No notes.');
        return;
    }
    console.log(`Notes (${notes.length}):`);
    for (const n of notes) {
        console.log(`- ${n.title} (${n.created ? n.created.split('T')[0] : 'unknown'})`);
    }
}

function readNote(title) {
    if (!title) {
        console.error('Error: title is required for read.');
        return;
    }
    const notes = loadNotes();
    const note = notes.find(n => n.title === title);
    if (!note) {
        console.error('Note not found:', title);
        return;
    }
    console.log(`Title: ${note.title}\nCreated: ${note.created || 'unknown'}\n\n${note.body}`);
}

function removeNote(title) {
    if (!title) {
        console.error('Error: title is required for remove.');
        return;
    }
    const notes = loadNotes();
    const filtered = notes.filter(n => n.title !== title);
    if (filtered.length === notes.length) {
        console.error('Note not found:', title);
        return;
    }
    saveNotes(filtered);
    console.log(`Removed note "${title}".`);
}

function editNote(title, newBody) {
    if (!title) {
        console.error('Error: title is required for edit.');
        return;
    }
    const notes = loadNotes();
    const note = notes.find(n => n.title === title);
    if (!note) {
        console.error('Note not found:', title);
        return;
    }
    note.body = newBody || '';
    note.updated = new Date().toISOString();
    saveNotes(notes);
    console.log(`Edited note "${title}".`);
}

function searchNotes(query) {
    if (!query) {
        console.error('Error: query is required for search.');
        return;
    }
    const notes = loadNotes();
    const q = query.toLowerCase();
    const results = notes.filter(n =>
        (n.title && n.title.toLowerCase().includes(q)) ||
        (n.body && n.body.toLowerCase().includes(q))
    );
    if (results.length === 0) {
        console.log('No matching notes.');
        return;
    }
    console.log(`Found ${results.length} result(s):`);
    for (const n of results) {
        console.log(`- ${n.title}`);
    }
}

function confirm(prompt) {
    return new Promise(resolve => {
        const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
        rl.question(prompt + ' (y/N): ', ans => {
            rl.close();
            resolve(/^y(es)?$/i.test(ans));
        });
    });
}

async function clearNotes() {
    const ok = await confirm('Are you sure you want to delete ALL notes?');
    if (!ok) {
        console.log('Aborted.');
        return;
    }
    saveNotes([]);
    console.log('All notes removed.');
}

function printHelp() {
    const help = `
Usage:
    node hw4.js add "title" "body"      Add a note
    node hw4.js list                    List all notes
    node hw4.js read "title"            Print a note body
    node hw4.js remove "title"          Remove a note
    node hw4.js edit "title" "newBody"  Edit a note
    node hw4.js search "query"          Search titles/bodies
    node hw4.js clear                   Remove all notes (asks for confirmation)
    node hw4.js help                    Print this help
`;
    console.log(help.trim());
}

async function main(argv) {
    const [, , cmd, ...rest] = argv;
    switch ((cmd || 'help').toLowerCase()) {
        case 'add':
            addNote(rest[0], rest[1]);
            break;
        case 'list':
            listNotes();
            break;
        case 'read':
            readNote(rest[0]);
            break;
        case 'remove':
        case 'rm':
            removeNote(rest[0]);
            break;
        case 'edit':
            editNote(rest[0], rest[1]);
            break;
        case 'search':
            searchNotes(rest[0]);
            break;
        case 'clear':
            await clearNotes();
            break;
        case 'help':
        default:
            printHelp();
            break;
    }
}

main(process.argv).catch(err => {
    console.error('Unexpected error:', err && err.message ? err.message : String(err));
    process.exit(1);
});