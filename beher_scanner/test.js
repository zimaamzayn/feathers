const { scanLine, analyzeVerse } = require('./script.js');
const behers = require('./behers.js');

// Mock DOM if needed, but here we can just test the logic
global.behers = behers;

function test() {
    console.log("Running Tests...");

    // Test case 1: simple words
    const test1 = scanLine("दिल"); // di (1) l (1) -> dil (2) due to final consonant rule
    console.log("Test 'दिल':", test1.map(s => s.weight).join(''));

    // Test case 2: 'mihrab'
    const test2 = scanLine("मिहराब");
    console.log("Test 'मिहराब':", test2.map(s => s.weight).join(''));

    // Test case 3: 'dial'
    const test3 = scanLine("डायल");
    console.log("Test 'डायल':", test3.map(s => s.weight).join(''));

    // Test case 4: A full line
    // "कर चले हम फ़िदा जान-ओ-तन साथियों"
    // kar (2) cha (1) le (2) ham (2) fi (1) da (2) jan (2) o (2) tan (2) sa (2) thi (2) yo (2)
    const line1 = "कर चले हम फ़िदा";
    const scanLine1 = scanLine(line1);
    console.log(`Test '${line1}':`, scanLine1.map(s => s.weight).join(''));

    // Test case 5: Beher matching
    const analysis = analyzeVerse("दिल-ए-नादाँ तुझे हुआ क्या है");
    console.log("Analysis Result:", analysis[0].match ? analysis[0].match.name : "No match");
}

try {
    test();
} catch (e) {
    console.error("Test failed:", e);
}
