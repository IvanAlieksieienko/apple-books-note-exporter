# iBooks Notes Exporter (Node.js)

Export your notes and highlights from Apple iBooks to Markdown format.

This is a Node.js version of the original Go application, providing the same functionality with JavaScript/Node.js.

## Requirements

- Node.js >= 16.0.0
- macOS (with Apple iBooks installed)

## Installation

```bash
npm install
```

## Usage

### List all books with notes

```bash
node index.js books
```

This will display a table with:
- Book ID
- Number of notes/highlights
- Book title and author (shortened)

### Export notes from a specific book

```bash
node index.js export <BOOK_ID>
```

Example:
```bash
node index.js export ABC123DEF456
```

### Export with skipping first X notes

```bash
node index.js export <BOOK_ID> --skip-first-x-notes <NUMBER>
```

Example:
```bash
node index.js export ABC123DEF456 --skip-first-x-notes 5
```

This will skip the first 5 notes/highlights when exporting.

### Export with chapter grouping

```bash
node index.js export <BOOK_ID> --group-by-chapter
```

Example:
```bash
node index.js export ABC123DEF456 --group-by-chapter
```

This will group all notes and highlights by chapter/section based on their location in the book. The output will include `## Chapter/Section X` headers.

### Export with EPUB chapter titles

```bash
node index.js export <BOOK_ID> --group-by-chapter --epub-path <PATH_TO_EPUB>
```

Example:
```bash
node index.js export ABC123DEF456 --group-by-chapter --epub-path ~/Documents/MyBook.epub
```

This will parse the original EPUB file to extract the Table of Contents (TOC) and use actual chapter titles instead of just numbers. The headers will maintain the hierarchical structure from the book (e.g., `## Chapter 1`, `### Section 1.1`, `#### Subsection 1.1.1`).

**Note:** The `--epub-path` option requires `--group-by-chapter` to be effective.

### Customize highlight styles

You can customize how different highlight colors are formatted using the `--style` option. Each highlight color can have its own emoji, text formatting, and meaning.

**Default styles:**
- **Yellow (3)**: ⭐ Key concept, definition, or idea (normal)
- **Green (1)**: 💡 Example or explanation (italic)
- **Blue (2)**: 📚 Term, history context, or reference (normal)
- **Pink/Red (4)**: 🎯 Call to action / Practice (normal)
- **Purple (5)**: 💎 Greatest idea / Insight / Quote (bold)
- **Underline (0)**: 🔖 Key takeaway / Topic delimiter (bold)

**Custom style format:**
```
--style "styleNumber:emoji:format:meaning"
```

Where:
- `styleNumber`: 0-5 (0=underline, 1=green, 2=blue, 3=yellow, 4=pink, 5=purple)
- `emoji`: Any emoji character or empty
- `format`: One of `normal`, `bold`, `italic`, `bold-italic`
- `meaning`: (optional) Description of what this color means

**Examples:**

```bash
# Make yellow highlights bold with a star emoji
node index.js export ABC123 --style "3:⭐:bold:Key Concept"

# Make purple highlights extra special with custom formatting
node index.js export ABC123 --style "5:💎:bold-italic:Critical Insight"

# Configure multiple styles
node index.js export ABC123 \
  --style "3:⭐:bold:Key Concept" \
  --style "5:💎:bold-italic:Critical Quote" \
  --style "1:💡:italic:Example"

# Show legend at the beginning
node index.js export ABC123 --show-legend
```

**Style-specific output:**
- Purple highlights use `>>` (double quote marker) for emphasis
- Other highlights use `>` (single quote marker)
- Emojis appear before the text
- Bold formatting: `**text**`
- Italic formatting: `*text*`
- Bold-italic: `***text***`

### Combine options

You can combine multiple options:

```bash
node index.js export ABC123DEF456 --skip-first-x-notes 3 --group-by-chapter --epub-path ~/Documents/MyBook.epub --style "5:💎:bold:Quote" --show-legend
```

### Show version

```bash
node index.js --version
```

## Output Format

The export command outputs Markdown format to stdout:

```markdown
# Book Title — Author Name

> This is a highlighted text from the book
---

> Another highlight

This is my note about the highlight above
---
```

With `--group-by-chapter` option:

```markdown
# Book Title — Author Name

## Chapter/Section 1

> First highlight from chapter 1
---

> Second highlight from chapter 1
---

## Chapter/Section 2

> First highlight from chapter 2
---
```

With `--group-by-chapter --epub-path` options (using actual chapter titles):

```markdown
# Book Title — Author Name

## 1. Introduction

> First highlight from introduction
---

## 2. The Beginning

> First highlight from chapter 2
---

### 2.1. A Subsection

> Highlight from a subsection
---

## 3. The End

> Final highlight
---
```

With custom highlight styles:

```markdown
# Book Title — Author Name

> ⭐ **Key concept or definition**
---

> 💡 *This is an example or explanation in italics*
---

>> 💎 **Greatest insight or quote** (double quote, bold)

My personal note about this insight
---

> 🎯 Practice: Try this exercise
---

> 📚 Historical context or reference
---

> 🔖 **Key takeaway**
---
```

You can redirect the output to a file:

```bash
node index.js export ABC123DEF456 > my-notes.md
```

## Project Structure

```
nodejs/
├── db/
│   ├── connection.js    # Database connection logic
│   └── queries.js       # SQL queries
├── utils.js             # Utility functions (name parsing)
├── epubParser.js        # EPUB parser for extracting TOC
├── index.js             # Main CLI application
├── package.json         # Project dependencies
└── README.md           # This file
```

## Dependencies

- **better-sqlite3**: SQLite database driver
- **commander**: CLI framework
- **cli-table3**: Table formatting for terminal output
- **epub2**: EPUB file parser for extracting Table of Contents
- **jsdom**: DOM implementation for parsing EPUB content

## How It Works

1. Locates the iBooks SQLite databases on your Mac:
   - `~/Library/Containers/com.apple.iBooksX/Data/Documents/BKLibrary/*.sqlite`
   - `~/Library/Containers/com.apple.iBooksX/Data/Documents/AEAnnotation/*.sqlite`

2. Connects to both databases (attaching the annotations database)

3. Queries the databases for books and their notes/highlights

4. Formats the output as requested (table or Markdown)

## Author

Andrey Korchak <me@akorchak.software>

## License

MIT
