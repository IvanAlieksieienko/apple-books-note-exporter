/**
 * Highlight style definitions and formatting
 *
 * iBooks highlight styles:
 * 0 - Underline
 * 1 - Green
 * 2 - Blue
 * 3 - Yellow
 * 4 - Pink/Red
 * 5 - Purple
 */

/**
 * Default style configurations
 */
export const DEFAULT_STYLES = {
  0: {
    name: 'underline',
    emoji: '🔖',
    format: 'bold',
    meaning: 'Key takeaway / Topic delimiter'
  },
  1: {
    name: 'green',
    emoji: '💡',
    format: 'italic',
    meaning: 'Example or explanation'
  },
  2: {
    name: 'blue',
    emoji: '📚',
    format: 'normal',
    meaning: 'Term, history context, or reference'
  },
  3: {
    name: 'yellow',
    emoji: '⭐',
    format: 'normal',
    meaning: 'Key concept, definition, or idea'
  },
  4: {
    name: 'pink',
    emoji: '🎯',
    format: 'normal',
    meaning: 'Call to action / Practice'
  },
  5: {
    name: 'purple',
    emoji: '💎',
    format: 'bold-italic',
    meaning: 'Greatest idea / Insight / Quote'
  }
};

/**
 * Parse style configuration from command line option
 * Format: "style:emoji:format" or "style:emoji:format:meaning"
 * Example: "3:⭐:bold:Important concept"
 *
 * @param {string} configString - Configuration string
 * @returns {Object} - Style configuration object
 */
export function parseStyleConfig(configString) {
  const parts = configString.split(':');

  if (parts.length < 3) {
    throw new Error('Style config must be in format "styleNumber:emoji:format" or "styleNumber:emoji:format:meaning"');
  }

  const styleNum = parseInt(parts[0]);
  if (isNaN(styleNum) || styleNum < 0 || styleNum > 5) {
    throw new Error('Style number must be between 0 and 5');
  }

  const emoji = parts[1] || '';
  const format = parts[2];
  const meaning = parts.slice(3).join(':') || '';

  if (!['normal', 'bold', 'italic', 'bold-italic'].includes(format)) {
    throw new Error('Format must be one of: normal, bold, italic, bold-italic');
  }

  return {
    styleNum,
    config: {
      emoji,
      format,
      meaning
    }
  };
}

/**
 * Build style map from CLI options
 * @param {Array<string>} styleConfigs - Array of style configuration strings
 * @returns {Object} - Style map (number -> config)
 */
export function buildStyleMap(styleConfigs) {
  const styleMap = { ...DEFAULT_STYLES };

  if (styleConfigs && styleConfigs.length > 0) {
    styleConfigs.forEach(configString => {
      try {
        const { styleNum, config } = parseStyleConfig(configString);
        styleMap[styleNum] = {
          ...styleMap[styleNum],
          ...config
        };
      } catch (err) {
        console.error(`Warning: Invalid style config "${configString}": ${err.message}`);
      }
    });
  }

  return styleMap;
}

/**
 * Format highlight text according to style configuration
 * @param {string} text - The highlight text
 * @param {number} styleNum - The style number (0-5)
 * @param {Object} styleMap - The style configuration map
 * @returns {string} - Formatted text
 */
export function formatHighlight(text, styleNum, styleMap) {
  const style = styleMap[styleNum] || styleMap[3]; // Default to yellow if unknown

  let formatted = text;

  // Apply text formatting
  switch (style.format) {
    case 'bold':
      formatted = `**${formatted}**`;
      break;
    case 'italic':
      formatted = `*${formatted}*`;
      break;
    case 'bold-italic':
      formatted = `***${formatted}***`;
      break;
    case 'normal':
    default:
      // No additional formatting
      break;
  }

  // Add emoji prefix if configured
  const emojiPrefix = style.emoji ? `${style.emoji} ` : '';

  return `${emojiPrefix}${formatted}`;
}

/**
 * Get quote marker based on style
 * Some styles should be double-quoted (bold quotes)
 * @param {number} styleNum - The style number
 * @param {Object} styleMap - The style configuration map
 * @returns {string} - Quote marker ('>' or '>>')
 */
export function getQuoteMarker(styleNum, styleMap) {
  const style = styleMap[styleNum] || styleMap[3];

  // Purple (greatest insights) get double quote marker
  if (styleNum === 5 || style.format === 'bold') {
    return '>>';
  }

  return '>';
}

/**
 * Print style legend
 * @param {Object} styleMap - The style configuration map
 */
export function printStyleLegend(styleMap) {
  console.log('\n=== Highlight Color Meanings ===\n');

  Object.entries(styleMap).forEach(([styleNum, config]) => {
    const emoji = config.emoji || '';
    const format = config.format || 'normal';
    const meaning = config.meaning || '';
    const name = config.name || `Style ${styleNum}`;

    console.log(`${emoji} ${name.toUpperCase()} (${format}): ${meaning}`);
  });

  console.log('\n');
}
