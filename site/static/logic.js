// Grading and spaced repetition of the browser version. This is the same logic
// as in app.py, and tests/test_site.py checks that the two agree.
const Logic = (() => {
    const ARTICLES = new Set(['el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas']);
    const VOWELS = new Set('aeiou');
    const REVIEW_DAYS = [1, 3, 7, 14, 30, 60];
    const FIRST_KNOWN_STEP = 2; // a flashcard known at first sight starts from 7 days

    const accepted = question => [question.answer].flat();

    // Lowercase, compose Unicode, and ignore punctuation and extra whitespace.
    const normalize = s => s.normalize('NFC').toLowerCase()
        .replace(/[\p{P}\p{S}]/gu, ' ').split(/\s+/).filter(Boolean).join(' ');

    const stripAccents = s => [...s].map(c => [...c.normalize('NFD')][0]).join('');

    // Levenshtein distance where swapping two adjacent letters is one edit.
    const editDistance = (a, b) => {
        const d = [...Array(a.length + 1)].map((_, i) =>
            [...Array(b.length + 1)].map((_, j) => (i * j === 0 ? i + j : 0)));
        for (let i = 1; i <= a.length; i++) {
            for (let j = 1; j <= b.length; j++) {
                d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1,
                    d[i - 1][j - 1] + (a[i - 1] !== b[j - 1] ? 1 : 0));
                if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
                    d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
                }
            }
        }
        return d[a.length][b.length];
    };

    // Accept one slip in a word unless it looks like another inflected form.
    // The rules are explained at is_word_typo in app.py.
    const isWordTypo = (typed, target) => {
        if (target.length < 3 || editDistance(typed, target) !== 1) return false;
        if (typed.length === target.length
            && [...typed].sort().join('') === [...target].sort().join('')) return true;
        if (target.length < 4) return false;
        let start = 0;
        while (start < Math.min(typed.length, target.length) && typed[start] === target[start]) start++;
        if (typed.length > target.length && start && typed[start] === typed[start - 1]
            && !VOWELS.has(typed[start])) return true; // doubled consonant
        const changed = [];
        if (typed.length >= target.length) changed.push(typed[start]);
        if (typed.length <= target.length) changed.push(target[start]);
        if (changed.length === 2 && changed.includes('b') && changed.includes('v')) return true; // same sound
        if (changed.some(c => VOWELS.has(c))) {
            return target.length >= 7 && typed.endsWith(target.slice(-4));
        }
        return typed.endsWith(target.slice(-3));
    };

    // True if every difference is a typo and at least 90 % matches.
    const isClose = (typed, target) => {
        if (typed.replaceAll(' ', '') === target.replaceAll(' ', '')) return true;
        const a = typed.split(' ').filter(Boolean);
        const b = target.split(' ').filter(Boolean);
        const matches90 = editDistance(typed, target) * 10 <= Math.max(typed.length, target.length);
        if (Math.abs(a.length - b.length) === 1) {
            const [longer, shorter] = a.length > b.length ? [a, b] : [b, a];
            return matches90 && longer.some((word, i) => ARTICLES.has(word)
                && longer.filter((_, j) => j !== i)
                    .every((x, j) => x === shorter[j] || isWordTypo(x, shorter[j])));
        }
        if (a.length !== b.length) return false;
        const different = a.map((x, i) => [x, b[i]]).filter(([x, y]) => x !== y);
        return different.every(([x, y]) => isWordTypo(x, y)) && (matches90 || different.length === 1);
    };

    // Returns 'correct', 'accent', 'typo' or 'wrong'. Only 'wrong' gives no point.
    const checkAnswer = (question, userAnswer) => {
        if (question.type === 'multiple_choice') {
            return accepted(question).some(a => a.trim() === userAnswer.trim()) ? 'correct' : 'wrong';
        }
        let answers = accepted(question).map(normalize);
        let typed = normalize(userAnswer);
        if (answers.includes(typed)) return 'correct';
        answers = answers.map(stripAccents);
        typed = stripAccents(typed);
        if (answers.includes(typed)) return 'accent';
        return answers.some(a => isClose(typed, a)) ? 'typo' : 'wrong';
    };

    // The accepted answer closest to what the user wrote.
    const bestAnswer = (question, userAnswer) => {
        const typed = normalize(userAnswer);
        let best = null;
        let shortest = Infinity;
        for (const answer of accepted(question)) {
            const distance = editDistance(normalize(answer), typed);
            if (distance < shortest) [best, shortest] = [answer, distance];
        }
        return best;
    };

    // Split the answer into [text, missed] parts to highlight what was missed.
    const diffAnswer = (answer, userAnswer) => {
        if (!userAnswer) return [[answer, false]];
        const a = [...answer.normalize('NFC')];
        const b = [...userAnswer.normalize('NFC').toLowerCase()];
        const same = (i, j) => a[i].toLowerCase() === b[j];
        // Longest common subsequence, counted from the end.
        const l = [...Array(a.length + 1)].map(() => Array(b.length + 1).fill(0));
        for (let i = a.length - 1; i >= 0; i--) {
            for (let j = b.length - 1; j >= 0; j--) {
                l[i][j] = same(i, j) ? l[i + 1][j + 1] + 1 : Math.max(l[i + 1][j], l[i][j + 1]);
            }
        }
        const parts = [];
        const add = (text, missed) => {
            const last = parts.at(-1);
            if (last && last[1] === missed) last[0] += text;
            else parts.push([text, missed]);
        };
        let i = 0;
        let j = 0;
        while (i < a.length) {
            if (j < b.length && same(i, j)) { add(a[i], false); i++; j++; }
            else if (j < b.length && l[i][j + 1] >= l[i + 1][j]) j++;
            // Punctuation is not graded, so do not highlight it either.
            else { add(a[i], /[\p{L}\p{N}]/u.test(a[i])); i++; }
        }
        return parts;
    };

    // Spanish text to read aloud: the full sentence when the blank can be filled.
    const spokenText = (question, answer) => {
        let text = question.question;
        const blanks = text.split('___').length - 1;
        const parts = blanks > 1 ? answer.split(' / ') : [answer];
        if (question.type === 'translation' || !blanks || parts.length !== blanks
            || text.includes('→') || /^(Käännä|Muodosta)/.test(text)) return answer;
        for (const part of parts) text = text.replace('___', () => part);
        // Drop the hint in parentheses and any Finnish note after it.
        text = text.replace(/\s*\([^)]*\)(\s*—.*)?/g, '');
        // Some answers repeat a word of the question: "No ___" + "no hagáis".
        text = text.replace(
            /(^|[^\p{L}\p{N}_])([\p{L}\p{N}_]+(?: [\p{L}\p{N}_]+){0,3}) \2(?![\p{L}\p{N}_])/giu, '$1$2');
        return text.replaceAll('¿¿', '¿').replaceAll('¡¡', '¡').trim();
    };

    const shuffle = list => {
        const result = [...list];
        for (let i = result.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [result[i], result[j]] = [result[j], result[i]];
        }
        return result;
    };

    const isoDate = date => [date.getFullYear(), date.getMonth() + 1, date.getDate()]
        .map(n => String(n).padStart(2, '0')).join('-');

    const addDays = (day, count) => {
        const [y, m, d] = day.split('-').map(Number);
        return new Date(Date.UTC(y, m - 1, d + count)).toISOString().slice(0, 10);
    };

    const questionKey = (topicId, question) => `q/${topicId}/${question.question}`;
    const wordKey = (deckId, word) => `w/${deckId}/${word.fi}`;

    // Update the schedule after an answer. See record_review in app.py.
    const recordReview = (progress, key, right, today, firstStep = null) => {
        const items = progress.review ??= {};
        const entry = items[key];
        let step;
        if (!right) step = 0;
        else if (!entry) step = firstStep;
        else if (entry.due <= today) step = entry.step + 1;
        else return progress;
        if (step === null) return progress;
        if (step >= REVIEW_DAYS.length) delete items[key];
        else items[key] = { step, due: addDays(today, REVIEW_DAYS[step]) };
        return progress;
    };

    const setWordKnown = (progress, deckId, index, known) => {
        const entry = progress[`flash_${deckId}`] ??= {};
        const indices = new Set(entry.known_indices);
        if (known) indices.add(index);
        else indices.delete(index);
        entry.known_indices = [...indices].sort((a, b) => a - b);
        entry.known = indices.size;
    };

    // Keys to review today, oldest first and otherwise mixed.
    const dueKeys = (progress, today) => {
        const mix = key => [...key].reduce((h, c) => Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0, 2166136261);
        return Object.entries(progress.review ?? {})
            .filter(([, entry]) => entry.due <= today)
            .sort(([a, x], [b, y]) => x.due.localeCompare(y.due) || mix(a) - mix(b))
            .map(([key]) => key);
    };

    // The next day with something to review, in Finnish, or null.
    const nextReviewDay = (progress, today) => {
        const day = Object.values(progress.review ?? {}).map(e => e.due).filter(d => d > today).sort()[0];
        if (!day) return null;
        if (day === addDays(today, 1)) return 'huomenna';
        const [, m, d] = day.split('-').map(Number);
        return `${d}.${m}.`;
    };

    return {
        FIRST_KNOWN_STEP, accepted, normalize, checkAnswer, bestAnswer, diffAnswer, spokenText, shuffle,
        isoDate, addDays, questionKey, wordKey, recordReview, setWordKnown, dueKeys, nextReviewDay,
    };
})();

if (typeof module !== 'undefined') module.exports = Logic;
