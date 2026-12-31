// A conversation in turns: the other person's lines appear as they are, and the
// learner fills in the missing word of their own lines. Answers are graded with
// the same rules as in the quizzes. The page has <div id="dialogue">, whose
// data-next and data-list are the addresses of the next and all conversations.
function startDialogue(dialogue) {
    const root = document.querySelector('#dialogue');
    const speaker = document.querySelector('#speaker');
    const mine = dialogue.lines.filter(line => line.gap);
    let position = 0;
    let score = 0;

    const make = (tag, properties = {}, ...children) => {
        const element = document.createElement(tag);
        const { data = {}, ...rest } = properties;
        Object.assign(element, rest);
        Object.assign(element.dataset, data);
        element.append(...children);
        return element;
    };
    const parts = line => [line.es.slice(0, line.start), line.es.slice(line.start + line.gap.length)];
    const bubble = (line, side, name, text, ...notes) => {
        const listen = make('button', {
            type: 'button', className: 'say icon', ariaLabel: `Kuuntele: ${line.es}`, data: { say: line.es },
        }, speaker.content.cloneNode(true));
        return make('div', { className: `line ${side}` },
            make('small', {}, name), listen, make('p', { lang: 'es' }, ...text), ...notes);
    };

    const ask = line => {
        const [before, after] = parts(line);
        const field = make('input', {
            className: 'gap', id: 'answer', lang: 'es', required: true, maxLength: 100, autocomplete: 'off',
            autocapitalize: 'off', spellcheck: false, ariaLabel: 'Puuttuva sana',
        });
        field.setAttribute('autocorrect', 'off');
        const keys = make('div', { className: 'keys' }, ...[...'áéíóúüñ'].map(letter =>
            make('button', {
                type: 'button', onclick: () => {
                    field.setRangeText(letter, field.selectionStart, field.selectionEnd, 'end');
                    field.focus();
                },
            }, letter)));
        const form = make('form', { className: 'turn' },
            make('p', { className: 'muted' }, 'Sinun vuorosi. Täydennä puuttuva sana.'),
            make('p', {}, line.fi),
            make('p', { className: 'say-this', lang: 'es' }, before, field, after),
            keys,
            make('div', { className: 'acts' },
                make('button', { className: 'btn' }, 'Tarkista'),
                make('button', { className: 'btn ghost', formNoValidate: true, value: 'skip' }, 'En tiedä')));
        form.addEventListener('submit', e => {
            e.preventDefault();
            const answer = e.submitter?.value === 'skip' ? '' : field.value.trim();
            const question = { type: 'fill_blank', answer: [line.gap, ...line.also ?? []] };
            const result = Logic.checkAnswer(question, answer);
            if (result !== 'wrong') score++;
            // Another accepted word is shown as the learner wrote it.
            const best = result === 'wrong' ? line.gap : Logic.bestAnswer(question, answer);
            const note = {
                correct: '', accent: 'Oikein – tarkista aksentit.', typo: 'Oikein – pieni kirjoitusvirhe.',
                wrong: answer ? `Väärin – vastasit ”${answer}”.` : 'Oikea vastaus näkyy lihavoituna.',
            }[result];
            const style = { correct: 'ok', wrong: 'bad' }[result] ?? 'near';
            form.replaceWith(bubble(line, `me ${style}`, 'Sinä', [before, make('b', {}, best), after],
                ...(note ? [make('p', { className: 'note' }, note)] : [])));
            advance();
        });
        root.append(form);
        return field;
    };

    const finish = () => {
        const again = make('button', { type: 'button', className: 'btn ghost', onclick: start }, 'Uudelleen');
        const end = make('div', { className: 'turn' },
            make('p', { className: 'big' }, `${score}/${mine.length}`),
            make('p', {}, score === mine.length ? 'Selvisit tilanteesta ilman virheitä.'
                : 'Käy keskustelu vielä kerran läpi, niin repliikit jäävät mieleen.'),
            make('div', { className: 'acts' },
                ...(root.dataset.next ? [make('a', { className: 'btn', href: root.dataset.next }, 'Seuraava keskustelu')] : []),
                again, make('a', { className: 'btn ghost', href: root.dataset.list }, 'Kaikki keskustelut')));
        root.append(end);
        return end.querySelector('.btn');
    };

    const advance = () => {
        let focus = null;
        while (!focus) {
            const line = dialogue.lines[position++];
            if (!line) focus = finish();
            else if (line.gap) focus = ask(line);
            else {
                root.append(bubble(line, 'other', dialogue.person, [line.es], make('details', {},
                    make('summary', {}, 'Suomennos'), make('p', {}, line.fi))));
            }
        }
        focus.focus({ preventScroll: true });
        if (position > 2) root.lastElementChild.scrollIntoView({ block: 'nearest' });
    };

    const start = () => {
        position = 0;
        score = 0;
        root.replaceChildren();
        advance();
    };
    start();
}
