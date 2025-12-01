/**
 * Check if a word is an honorific title
 * @param {string} word - Word to check
 * @returns {boolean} - True if word is an honorific
 */
function isHonorific(word) {
  if (word.length > 3) return false;
  if (word.length === 0) return false;

  const firstChar = word.charCodeAt(0);
  const isUpperCase = firstChar >= 65 && firstChar <= 90; // A-Z

  const lastChar = word[word.length - 1];
  return isUpperCase && (lastChar === '.' || lastChar === ',');
}

/**
 * Extract the last name from a full name
 * @param {string} name - Full name
 * @returns {string} - Last name in parentheses
 */
export function getLastName(name) {
  // Split the input string into words
  const words = name.trim().split(/\s+/);

  // Search backwards from the end of the string for the first non-title word
  let lastName = '';
  for (let i = words.length - 1; i >= 0; i--) {
    if (!isHonorific(words[i])) {
      lastName = words[i];
      break;
    }
  }

  // Remove any trailing commas or periods from the last name
  lastName = lastName.replace(/[,.]$/, '');

  // Return the last name in parentheses
  return `(${lastName})`;
}

/**
 * Extract last names from multiple authors separated by " & "
 * @param {string} names - Author names separated by " & "
 * @returns {string} - Formatted last names
 */
export function getLastNames(names) {
  // Split the input string into individual names
  const nameList = names.split(' & ');

  // If there is only one name, just return the last name
  if (nameList.length === 1) {
    return getLastName(nameList[0]);
  }

  // If there are two names, combine the last names with "&"
  if (nameList.length === 2) {
    return `${getLastName(nameList[0])} & ${getLastName(nameList[1])}`;
  }

  // If there are more than two names, combine all last names with "&"
  const lastNames = nameList.map(name => getLastName(name));
  return lastNames.join(' & ');
}
