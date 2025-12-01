#!/usr/bin/env node

import { Command } from 'commander';
import Table from 'cli-table3';
import { getDBConnection } from './db/connection.js';
import { GET_ALL_BOOKS_QUERY, GET_BOOK_DATA_BY_ID, GET_NOTES_HIGHLIGHTS_BY_ID } from './db/queries.js';
import { getLastNames } from './utils.js';
import { parseEpubTOC, getChapterInfo, formatChapterTitle } from './epubParser.js';
import { buildStyleMap, formatHighlight, getQuoteMarker, printStyleLegend } from './highlightStyles.js';

const program = new Command();

/**
 * Get list of books with notes and highlights
 */
function getListOfBooks() {
    let db;
    try {
        db = getDBConnection();

        const rows = db.prepare(GET_ALL_BOOKS_QUERY).all();

        // Create and configure table
        const table = new Table({
            head: ['Book ID', '# notes', 'Title and Author'],
            colWidths: [40, 10, 50]
        });

        rows.forEach(row => {
            const { ZASSETID, ZTITLE, ZAUTHOR, note_count } = row;

            // Truncate title if needed
            let truncatedTitle = ZTITLE || '';
            if (truncatedTitle.length > 30) {
                truncatedTitle = truncatedTitle.substring(0, 30) + '...';
            }

            // Shortened author name(s)
            const standardizedAuthor = getLastNames(ZAUTHOR || '');

            // Add row to table
            table.push([
                ZASSETID,
                note_count,
                `${truncatedTitle} ${standardizedAuthor}`
            ]);
        });

        console.log(table.toString());
    } catch (error) {
        console.error('Error:', error.message);
        process.exit(1);
    } finally {
        if (db) {
            db.close();
        }
    }
}

/**
 * Export notes and highlights from a specific book
 * @param {string} bookId - The book ID to export
 * @param {object} options - Command options
 */
async function exportNotesAndHighlights(bookId, options) {
    let db;
    try {
        db = getDBConnection();

        const skipXNotes = options.skipFirstXNotes || 0;
        const groupByChapter = options.groupByChapter || false;
        const epubPath = options.epubPath;
        const showLegend = options.showLegend || false;

        // Build style map from CLI options
        const styleMap = buildStyleMap(options.style);

        // Show legend if requested
        if (showLegend) {
            printStyleLegend(styleMap);
        }

        console.log(bookId);

        // Parse EPUB if path is provided
        let epubData = null;
        if (epubPath) {
            try {
                console.log(`Parsing EPUB from: ${epubPath}`);
                epubData = await parseEpubTOC(epubPath);
                console.log(`EPUB parsed successfully. Found ${Object.keys(epubData.tocMap).length} TOC entries.\n`);
            } catch (err) {
                console.error(`Warning: Failed to parse EPUB: ${err.message}`);
                console.error('Continuing without EPUB TOC data...\n');
            }
        }

        // Get book metadata
        const book = db.prepare(GET_BOOK_DATA_BY_ID).get(bookId);

        if (!book) {
            console.error('Book is not found in iBooks!');
            process.exit(1);
        }

        // Render Markdown header
        console.log(`# ${book.ZTITLE} — ${book.ZAUTHOR}\n`);

        // Get notes and highlights
        const notes = db.prepare(GET_NOTES_HIGHLIGHTS_BY_ID).all(bookId, skipXNotes);

        if (groupByChapter) {
            // Group notes by chapter/section
            const notesByChapter = {};
            notes.forEach(note => {
                const chapter = note.ZPLLOCATIONRANGESTART || 0;
                if (!notesByChapter[chapter]) {
                    notesByChapter[chapter] = [];
                }
                notesByChapter[chapter].push(note);
            });

            // Sort chapters numerically
            const sortedChapters = Object.keys(notesByChapter).sort((a, b) => Number(a) - Number(b));

            // Output grouped by chapter
            sortedChapters.forEach(chapter => {
                const chapterNum = Number(chapter);
                let chapterTitle;

                if (epubData) {
                    // Try to get chapter info from EPUB TOC
                    const chapterInfo = getChapterInfo(epubData, chapterNum);
                    if (chapterInfo) {
                        chapterTitle = formatChapterTitle(chapterInfo, true);
                    } else {
                        chapterTitle = `## Chapter/Section ${chapter}`;
                    }
                } else {
                    chapterTitle = `## Chapter/Section ${chapter}`;
                }

                console.log(`\n${chapterTitle}\n`);

                notesByChapter[chapter].forEach(note => {
                    printNote(note, styleMap);
                });
            });
        } else {
            // Original behavior: output all notes in order
            notes.forEach(note => {
                printNote(note, styleMap);
            });
        }
    } catch (error) {
        console.error('Error:', error.message);
        process.exit(1);
    } finally {
        if (db) {
            db.close();
        }
    }
}

/**
 * Print a single note/highlight in Markdown format
 * @param {object} note - Annotation object
 * @param {Object} styleMap - Style configuration map
 */
function printNote(note, styleMap) {
    const { ZANNOTATIONSELECTEDTEXT, ZANNOTATIONNOTE, ZANNOTATIONSTYLE } = note;

    const styleNum = ZANNOTATIONSTYLE || 0;

    // Clean up text (remove newlines)
    const cleanText = ZANNOTATIONSELECTEDTEXT.replace(/\n/g, '');

    // Format highlight according to style
    const formattedHighlight = formatHighlight(cleanText, styleNum, styleMap);

    // Get appropriate quote marker
    const quoteMarker = getQuoteMarker(styleNum, styleMap);

    // Print formatted highlight
    // console.log(`${quoteMarker} ${formattedHighlight}`);
    console.log(`${formattedHighlight}`);

    // Print note if it exists
    if (ZANNOTATIONNOTE) {
        const noteText = ZANNOTATIONNOTE.replace(/\n/g, '');
        console.log(`\n> ${noteText}`);
    }

    // console.log('---\n\n');
    console.log('\n');
}

function debugTest() {
    let db;
    try {
        db = getDBConnection();

        // Check what tables exist in both databases
        console.log('\n=== Tables in main database (books) ===');
        const mainTables = db.prepare(`
            SELECT name FROM sqlite_master WHERE type='table' ORDER BY name
        `).all();
        console.log(mainTables.map(t => t.name));

        console.log('\n=== Tables in annotations database ===');
        const annoTables = db.prepare(`
            SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'a.%' OR name IN (SELECT name FROM a.sqlite_master WHERE type='table') ORDER BY name
        `).all();
        console.log(annoTables);

        // Try to get table names from attached database
        const annoTablesAlt = db.prepare(`
            SELECT name FROM a.sqlite_master WHERE type='table' ORDER BY name
        `).all();
        console.log('\nAnnotation tables (alt):');
        console.log(annoTablesAlt.map(t => t.name));

        // Get sample annotations with location info
        console.log('\n=== Sample annotations with location fields ===');
        const annotations = db.prepare(`
            SELECT
                *
            FROM a.ZAEANNOTATION
            WHERE ZANNOTATIONASSETID = '65F0339B683F74A9F781D91F287623E7'
            ORDER BY ZPLLOCATIONRANGESTART ASC
            `).all();
            // WHERE ZANNOTATIONASSETID = '7E831AE2B9AF7D4CFDC713576842A83E'

        annotations.forEach((ann, idx) => {
            console.log(`\n--- Annotation ${idx + 1} ---`);
            console.log(`ZPLLOCATIONRANGESTART: ${ann.ZPLLOCATIONRANGESTART}`);
            console.log(`ZPLLOCATIONRANGEEND: ${ann.ZPLLOCATIONRANGEEND}`);
            console.log(`ZANNOTATIONLOCATION: ${ann.ZANNOTATIONLOCATION}`);
            console.log(`Selected: ${ann.ZANNOTATIONSELECTEDTEXT?.substring(0, 50)}...`);
        });

    } catch (error) {
        console.error('Error:', error.message);
        console.error(error.stack);
        process.exit(1);
    } finally {
        if (db) {
            db.close();
        }
    }
}

// Configure CLI program
program
    .name('ibooks-notes-exporter')
    .description('Export your records from Apple iBooks')
    .version('v0.0.5');

// Books command
program
    .command('books')
    .description('Get list of the books with notes and highlights')
    .action(getListOfBooks);

// Export command
program
    .command('export')
    .description('Export all notes and highlights from book with [BOOK_ID]')
    .argument('<book_id>', 'The ID of the book to export')
    .option('--skip-first-x-notes <number>', 'Skip the first X notes', parseInt, 0)
    .option('--group-by-chapter', 'Group notes by chapter/section', true)
    .option('--epub-path <path>', 'Path to original EPUB file to extract chapter titles', '')
    .option('-s, --style <config>', 'Configure highlight style (format: "styleNum:emoji:format:meaning"). Can be used multiple times.', (value, previous) => {
        return previous ? [...previous, value] : [value];
    }, [])
    .option('--show-legend', 'Show legend of highlight color meanings at the beginning')
    .action(exportNotesAndHighlights);

// Parse command line arguments
program.parse();

// getListOfBooks();
// exportNotesAndHighlights('65F0339B683F74A9F781D91F287623E7', { skipFirstXNotes: 0, groupByChapter: true });
// exportNotesAndHighlights('7E831AE2B9AF7D4CFDC713576842A83E', { skipFirstXNotes: 0, groupByChapter: true });
// exportNotesAndHighlights('7E831AE2B9AF7D4CFDC713576842A83E', { skipFirstXNotes: 0, groupByChapter: true, epubPath: '/Users/ivan/Documents/Books/King_Denni-Torrans_1_Siyanie.217179.fb2.epub' });
// exportNotesAndHighlights('65F0339B683F74A9F781D91F287623E7', { skipFirstXNotes: 0, groupByChapter: true, epubPath: '/Users/ivan/Downloads/Levin_Probuzhdenie-tigra-iscelenie-travmy.260269.fb2.epub' });

// debugTest();