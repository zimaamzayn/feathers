/**
 * Beher Scanner for Devanagari Hindi/Urdu
 */

const SHORT = "1";
const LONG = "2";

/**
 * Scans a single line of Devanagari text and returns its vazn (weights).
 * @param {string} text
 * @returns {Array} Array of objects containing syllable and weight
 */
function scanLine(text) {
    text = text.trim();
    if (!text) return [];

    const isVowel = (char) => /[अआइईउऊएऐओऔऋ]/.test(char);
    const isShortVowel = (char) => /[अइउऋ]/.test(char);
    const isLongVowel = (char) => /[आइईऊएऐओऔ]/.test(char);
    const isShortMatra = (char) => /[िुृ]/.test(char);
    const isLongMatra = (char) => /[ाीूेैोौ]/.test(char);
    const isConsonant = (char) => /[क-हक़-य़]/.test(char);
    const isAnusvar = (char) => /[ंः]/.test(char);
    const isVirama = (char) => /्/.test(char);
    const isNukta = (char) => /़/.test(char);

    // Handle punctuation like hyphens in "दिल-ए-नादाँ"
    text = text.replace(/-/g, ' ');

    let words = text.split(/\s+/);
    let allSyllables = [];

    words.forEach(word => {
        // Remove trailing punctuation from word for cleaner processing
        word = word.replace(/[.,!?;:()]/g, '');
        if (!word) return;

        // Special cases
        if (word === 'डायल') {
            allSyllables.push({ text: 'डायल', weight: LONG, type: 'special' });
            return;
        }
        if (word === 'मिहराब') {
            allSyllables.push({ text: 'मि', weight: SHORT, type: 'special' });
            allSyllables.push({ text: 'ह', weight: LONG, type: 'special' });
            allSyllables.push({ text: 'राब', weight: LONG, type: 'special' });
            return;
        }

        let wordSyllables = [];
        let j = 0;
        while (j < word.length) {
            let char = word[j];
            let syllable = { text: char, weight: SHORT, type: 'consonant' };

            if (isVowel(char)) {
                syllable.type = 'vowel';
                syllable.weight = isShortVowel(char) ? SHORT : LONG;
                j++;
            } else if (isConsonant(char)) {
                syllable.type = 'consonant';
                syllable.weight = SHORT;
                j++;
                if (j < word.length && isNukta(word[j])) {
                    syllable.text += word[j];
                    j++;
                }
                if (j < word.length && (isShortMatra(word[j]) || isLongMatra(word[j]))) {
                    syllable.text += word[j];
                    syllable.weight = isLongMatra(word[j]) ? LONG : SHORT;
                    j++;
                }
            } else {
                j++;
                continue;
            }

            if (j < word.length && isAnusvar(word[j])) {
                syllable.text += word[j];
                syllable.weight = LONG;
                j++;
            }

            // Conjunct handling
            if (j < word.length && isVirama(word[j])) {
                if (wordSyllables.length > 0) {
                    wordSyllables[wordSyllables.length - 1].weight = LONG;
                    wordSyllables[wordSyllables.length - 1].text += syllable.text + word[j];
                } else {
                    syllable.text += word[j];
                    wordSyllables.push(syllable);
                    j++;
                    continue;
                }
                j++;
                continue;
            }

            if (wordSyllables.length > 0 && wordSyllables[wordSyllables.length - 1].text.endsWith('्')) {
                let pending = wordSyllables.pop();
                syllable.text = pending.text + syllable.text;
            }

            wordSyllables.push(syllable);
        }

        // Urdu/Rekhta final consonant rule
        if (wordSyllables.length >= 2) {
            let last = wordSyllables[wordSyllables.length - 1];
            let secondLast = wordSyllables[wordSyllables.length - 2];
            if (last.type === 'consonant' && last.text.length <= 2 && !/[ाीूेैोौ]/.test(last.text)) {
                 secondLast.weight = LONG;
                 secondLast.text += last.text;
                 wordSyllables.pop();
            }
        }

        allSyllables.push(...wordSyllables);
    });

    return allSyllables;
}

/**
 * Matches input text against known behers
 * @param {string} text
 * @returns {Array} Analysis results
 */
function analyzeVerse(text) {
    const lines = text.split('\n').filter(l => l.trim());
    return lines.map(line => {
        const syllables = scanLine(line);
        const baseVazn = syllables.map(s => s.weight).join('');

        let match = null;
        let usedVazn = baseVazn;

        // Try to match against each beher
        if (typeof behers !== 'undefined') {
            behers.forEach(beher => {
                if (baseVazn === beher.pattern) {
                    match = beher;
                    usedVazn = baseVazn;
                } else if (baseVazn.length === beher.pattern.length) {
                    let possible = true;
                    for(let i=0; i<baseVazn.length; i++) {
                        if (baseVazn[i] === '1' && beher.pattern[i] === '2') {
                            possible = false;
                            break;
                        }
                    }
                    if (possible) {
                        match = beher;
                        usedVazn = beher.pattern;
                    }
                }
            });
        }

        return {
            line,
            syllables,
            baseVazn,
            usedVazn,
            match
        };
    });
}

// UI Logic
function handleInput() {
    const inputElement = document.getElementById('verseInput');
    if (!inputElement) return;
    const input = inputElement.value;
    const resultsDiv = document.getElementById('results');
    if (!resultsDiv) return;
    resultsDiv.innerHTML = '';

    const analysis = analyzeVerse(input);

    analysis.forEach(res => {
        const lineDiv = document.createElement('div');
        lineDiv.className = 'line-result';

        const lineTextDiv = document.createElement('div');
        lineTextDiv.className = 'line-text';
        lineTextDiv.textContent = res.line;
        lineDiv.appendChild(lineTextDiv);

        const vaznDisplayDiv = document.createElement('div');
        vaznDisplayDiv.className = 'vazn-display';

        res.syllables.forEach((s, idx) => {
            const isDropped = res.usedVazn && res.usedVazn[idx] === '1' && s.weight === '2';
            const weightClass = isDropped ? 'weight-dropped' : (s.weight === '2' ? 'weight-long' : 'weight-short');

            const syllableSpan = document.createElement('span');
            syllableSpan.className = `syllable-box ${weightClass}`;
            syllableSpan.title = s.text;
            syllableSpan.textContent = s.weight;
            vaznDisplayDiv.appendChild(syllableSpan);
        });
        lineDiv.appendChild(vaznDisplayDiv);

        const infoDiv = document.createElement('div');
        if (res.match) {
            infoDiv.className = 'beher-name';
            infoDiv.textContent = `Beher: ${res.match.name} (${res.match.arkan})`;
        } else {
            infoDiv.className = 'beher-unknown';
            infoDiv.textContent = `Beher: Not identified. Vazn: ${res.baseVazn}`;
        }
        lineDiv.appendChild(infoDiv);

        resultsDiv.appendChild(lineDiv);
    });
}

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { scanLine, analyzeVerse };
}
