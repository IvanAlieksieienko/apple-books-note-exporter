import Database from 'better-sqlite3';
import { homedir } from 'os';
import { join } from 'path';
import { readdirSync, existsSync } from 'fs';

/**
 * Find a file with .sqlite extension in the given directory
 * @param {string} path - Directory path to search
 * @returns {string} - Filename with .sqlite extension
 */
function findByExt(path) {
  const files = readdirSync(path);
  const sqliteFile = files.find(file => file.endsWith('.sqlite'));
  return sqliteFile || '';
}

/**
 * Get database connection to iBooks databases
 * @returns {Database} - SQLite database connection
 */
export function getDBConnection() {
  const home = homedir();

  const annotationDbSearchPath = join(home, 'Library/Containers/com.apple.iBooksX/Data/Documents/AEAnnotation');
  const booksDbSearchPath = join(home, 'Library/Containers/com.apple.iBooksX/Data/Documents/BKLibrary');

  const annotationsFname = findByExt(annotationDbSearchPath);
  const booksFname = findByExt(booksDbSearchPath);

  const annotationDbPath = join(annotationDbSearchPath, annotationsFname);
  const bookDbPath = join(booksDbSearchPath, booksFname);

  // Check if databases exist
  if (!existsSync(annotationDbPath)) {
    throw new Error('iBooks annotation database not found.');
  }
  if (!existsSync(bookDbPath)) {
    throw new Error('iBooks books database not found.');
  }

  // Open the main database (books)
  const db = new Database(bookDbPath, { readonly: true });

  // Attach the annotations database
  db.exec(`ATTACH DATABASE '${annotationDbPath}' AS a`);

  return db;
}
