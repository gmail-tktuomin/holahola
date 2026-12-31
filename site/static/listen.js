// Listening exercise: hear a word or a sentence and write it down. A round has
// ROUND random items. The page has <div id="listening">, whose data-list is the
// address of all listening exercises.
function startListening(items) {
    const ROUND = 8;
    const root = document.querySelector('#listening');
    const speaker = document.querySelector('#speaker');
    const HEADINGS = {
        correct: '¡Muy bien!', accent: 'Oikein – tarkista aksentit', typo: 'Oikein – pieni kirjoitusvirhe',
    };
    const STYLES = { correct: 'ok', accent: 'near', typo: 'near', wrong: 'bad' };
    let round = [];
    let results = [];

    const top = () => [
        make('div', { className: 'top' },
            make('span', {}, 'Kuuntele ja kirjoita'), make('span', {}, `${results.length + 1}/${round.length}`)),
    ];
    const listenButton = (item, className, text) => make('button', {
        type: 'button', className, onclick: () => Speech.say(item.es),
    }, speaker.content.cloneNode(true), text);

    const ask = () => {
        const item = round[results.length];
        const field = makeSpanishField('field', 'Kirjoita, mitä kuulit');
        field.placeholder = 'Kirjoita, mitä kuulit';
        const play = listenButton(item, 'btn listen', 'Kuuntele');
        play.addEventListener('click', () => field.focus());
        const form = make('form', {}, play, field, makeAccentKeys(field),
            make('div', { className: 'acts' },
                make('button', { className: 'btn' }, 'Tarkista'),
                make('button', { className: 'btn ghost', formNoValidate: true, value: 'skip' }, 'En tiedä')));
        form.addEventListener('submit', e => {
            e.preventDefault();
            grade(item, e.submitter?.value === 'skip' ? '' : field.value.trim());
        });
        root.replaceChildren(...top(), form);
        // Browsers allow sound only after the visitor has pressed something.
        if (results.length) {
            Speech.say(item.es);
            field.focus();
        } else play.focus({ preventScroll: true });
    };

    const grade = (item, answer) => {
        const result = Logic.checkAnswer({ type: 'translation', answer: item.es }, answer);
        const bar = top();
        results.push({ item, answer, result });
        const right = make('p', { className: 'right', lang: 'es' }, ...Logic.diffAnswer(item.es, answer)
            .map(([text, missed]) => (missed ? make('mark', {}, text) : text)));
        const last = results.length === round.length;
        const next = make('button', { type: 'button', className: 'btn wide', id: 'next', onclick: last ? finish : ask },
            last ? 'Näytä tulos' : 'Seuraava');
        root.replaceChildren(...bar, make('div', { className: `feedback ${STYLES[result]}`, role: 'status' },
            make('h2', {}, HEADINGS[result] ?? (answer ? 'Väärin – oikea vastaus on' : 'Oikea vastaus on')),
            right, make('p', {}, item.fi),
            ...(answer && result !== 'correct' ? [make('p', {}, 'Vastasit: ', make('span', { lang: 'es' }, answer))] : []),
            listenButton(item, 'say', 'Kuuntele uudelleen'), next));
        next.focus({ preventScroll: true });
    };

    const finish = () => {
        const score = results.filter(r => r.result !== 'wrong').length;
        const again = make('button', { type: 'button', className: 'btn', onclick: start }, 'Uusi kierros');
        root.replaceChildren(
            make('p', { className: 'big' }, `${score}/${round.length}`),
            make('div', { className: 'acts' }, again,
                make('a', { className: 'btn ghost', href: root.dataset.list }, 'Kaikki kuunteluharjoitukset')),
            ...results.map(({ item, answer, result }) => make('div', { className: 'answer' },
                make('p', {}, item.fi),
                make('p', { lang: 'es' }, make('b', { className: STYLES[result] }, answer || 'ei vastausta'),
                    ...(result === 'correct' ? [] : [' → ', make('b', { className: 'right-answer' }, item.es)])))));
        again.focus({ preventScroll: true });
    };

    const start = () => {
        round = Logic.shuffle(items.map((_, i) => i)).slice(0, ROUND).map(i => items[i]);
        results = [];
        ask();
    };
    start();
}
