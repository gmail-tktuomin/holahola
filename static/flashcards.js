// Flashcard rounds: a round holds the words not yet known, or the whole deck.
{
    const $ = s => document.querySelector(s);
    const { words, known: knownList, markUrl } = JSON.parse($('#deck-data').textContent);
    const known = new Set(knownList);
    const card = $('#card');
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let round = [];
    let pos = 0;
    let busy = false;

    const unknown = () => words.map((_, i) => i).filter(i => !known.has(i));

    const render = () => {
        const finished = pos >= round.length;
        $('#study').hidden = finished;
        $('#finished').hidden = !finished;
        $('#known').textContent = `${known.size}/${words.length} osattu`;
        if (finished) {
            const left = unknown().length;
            $('#total').textContent = `${known.size}/${words.length}`;
            $('#summary').textContent = left
                ? 'Seuraavalla kierroksella tulevat vain sanat, joita et tiennyt.'
                : 'Osaat kaikki pakan sanat.';
            $('#again').textContent = left ? `Kertaa ${left} ${left === 1 ? 'sana' : 'sanaa'}` : 'Käy koko pakka läpi';
            $('#again').focus({ preventScroll: true });
            return;
        }
        const word = words[round[pos]];
        // Turn back without animation, so the next answer never shows.
        card.classList.add('still');
        card.classList.remove('flipped');
        $('#fi').textContent = word.fi;
        $('#es').textContent = word.es;
        $('#position').textContent = `Kortti ${pos + 1}/${round.length}`;
        void card.offsetWidth;
        card.classList.remove('still');
        card.focus({ preventScroll: true });
    };

    const start = () => {
        round = unknown();
        if (!round.length) round = words.map((_, i) => i);
        pos = 0;
        render();
    };

    const mark = async isKnown => {
        if (busy || pos >= round.length) return;
        busy = true;
        const index = round[pos];
        try {
            const response = await fetch(markUrl, {
                method: 'POST',
                body: new URLSearchParams({ idx: index, known: isKnown ? '1' : '0' }),
            });
            if (!response.ok) throw new Error(response.status);
        } catch {
            $('#error').hidden = false;
            busy = false;
            return;
        }
        $('#error').hidden = true;
        known[isKnown ? 'add' : 'delete'](index);
        pos++;
        if (!calm) {
            const turn = card.classList.contains('flipped') ? ' rotateY(180deg)' : '';
            const side = isKnown ? 1 : -1;
            const leave = card.animate([
                { transform: `translateX(0)${turn}`, opacity: 1 },
                { transform: `translateX(${side * 70}%) rotate(${side * 10}deg)${turn}`, opacity: 0 },
            ], { duration: 280, easing: 'ease-in' });
            await leave.finished;
        }
        busy = false;
        render();
    };

    card.addEventListener('click', () => card.classList.toggle('flipped'));
    $('#no').addEventListener('click', () => mark(false));
    $('#yes').addEventListener('click', () => mark(true));
    $('#again').addEventListener('click', start);
    addEventListener('keydown', e => {
        if (e.metaKey || e.ctrlKey || e.altKey || $('#study').hidden) return;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault();
            mark(e.key === 'ArrowRight');
        }
    });
    start();
}
