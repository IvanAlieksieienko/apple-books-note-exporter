import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const EPub = require('epub');
import { promisify } from 'util';

/**
 * Parse EPUB file and extract Table of Contents
 * @param {string} epubPath - Path to the EPUB file
 * @returns {Promise<Object>} - TOC structure with chapters and their hierarchy
 */
export async function parseEpubTOC(epubPath) {
  return new Promise((resolve, reject) => {
    try {
      const epub = new EPub(epubPath);

      epub.on('error', (err) => {
        reject(new Error(`Failed to parse EPUB: ${err.message}`));
      });

      epub.on('end', () => {
        try {
          const toc = epub.toc;
          const flow = epub.flow;

          // Build a mapping of chapter IDs to TOC entries
          const tocMap = buildTOCMap(toc, flow);

          resolve({
            toc: toc,
            flow: flow,
            tocMap: tocMap,
            metadata: {
              title: epub.metadata.title,
              creator: epub.metadata.creator,
              description: epub.metadata.description
            }
          });
        } catch (err) {
          reject(new Error(`Failed to process TOC: ${err.message}`));
        }
      });

      epub.parse();
    } catch (err) {
      reject(new Error(`Failed to open EPUB file: ${err.message}`));
    }
  });
}

/**
 * Build a hierarchical map of TOC entries
 * @param {Array} toc - Table of contents from epub
 * @param {Array} flow - Flow array from epub
 * @returns {Object} - Map of chapter indices to TOC entries
 */
function buildTOCMap(toc, flow) {
  const tocMap = {};

  // Create a map of href to flow index
  const hrefToIndex = {};
  flow.forEach((item, index) => {
    // Extract the base href (without anchors)
    const baseHref = item.href.split('#')[0];
    if (!hrefToIndex[baseHref]) {
      hrefToIndex[baseHref] = [];
    }
    hrefToIndex[baseHref].push(index);
  });

  // Process TOC entries recursively
  function processTOCEntries(entries, level = 0, parentPath = '') {
    entries.forEach((entry, index) => {
      const currentPath = parentPath ? `${parentPath}.${index + 1}` : `${index + 1}`;

      // Extract base href
      const baseHref = entry.href ? entry.href.split('#')[0] : null;

      if (baseHref && hrefToIndex[baseHref]) {
        // Map all flow indices for this href
        hrefToIndex[baseHref].forEach(flowIndex => {
          if (!tocMap[flowIndex]) {
            tocMap[flowIndex] = {
              title: entry.title,
              level: level,
              path: currentPath,
              href: entry.href,
              order: entry.order
            };
          }
        });
      }

      // Process sub-items recursively
      if (entry.sub && entry.sub.length > 0) {
        processTOCEntries(entry.sub, level + 1, currentPath);
      }
    });
  }

  if (toc && toc.length > 0) {
    processTOCEntries(toc);
  }

  return tocMap;
}

/**
 * Extract chapter ID from EPUB CFI location string
 * @param {string} cfi - EPUB CFI string (e.g., "epubcfi(/6/28[id36]!/4/2/2[id7]/94/1,:1048,:1186)")
 * @returns {string|null} - Extracted chapter ID or null
 */
export function extractChapterIdFromCFI(cfi) {
  if (!cfi) return null;

  // Try to extract the first bracketed ID from the CFI
  const match = cfi.match(/\[([^\]]+)\]/);
  if (match && match[1]) {
    return match[1];
  }

  return null;
}

/**
 * Get chapter information for a given flow index
 * @param {Object} tocData - TOC data from parseEpubTOC
 * @param {number} chapterIndex - Chapter index (ZPLLOCATIONRANGESTART)
 * @returns {Object|null} - Chapter info or null
 */
export function getChapterInfo(tocData, chapterIndex) {
  if (!tocData || !tocData.tocMap) return null;

  return tocData.tocMap[chapterIndex] || null;
}

/**
 * Format chapter title with hierarchy
 * @param {Object} chapterInfo - Chapter info from getChapterInfo
 * @param {boolean} includeNumbers - Whether to include chapter numbers
 * @returns {string} - Formatted chapter title
 */
export function formatChapterTitle(chapterInfo, includeNumbers = true) {
  if (!chapterInfo) return null;

  const indent = '#'.repeat(chapterInfo.level + 2); // Start at h2 (##)
  const numberPart = includeNumbers ? `${chapterInfo.path}. ` : '';

  return `${indent} ${numberPart}${chapterInfo.title}`;
}
