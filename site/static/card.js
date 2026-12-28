// The flashcard itself: direction, flipping and listening. The key listeners of
// all page scripts end when the optional signal is aborted.
function createCard(signal) {
    const card = document.querySelector('#card');
    const front = document.querySelector('#front');
    const back = document.querySelector('#back');
    const listen = document.querySelector('#say');
    const directions = document.querySelectorAll('[data-direction]');
    let word = null;
    let direction = 'fi-es';
    try {
        if (localStorage.getItem('card-direction') === 'es-fi') direction = 'es-fi';
    } catch { /* Storage can be blocked; the default direction works. */ }

    // Listening would give the answer away while the Spanish side is hidden.
    const updateListen = () => {
        listen.disabled = card.classList.contains('flipped') === (direction === 'es-fi');
    };

    const show = newWord => {
        word = newWord;
        const [from, to] = direction.split('-');
        // Turn back without animation, so the next answer never shows.
        card.classList.add('still');
        card.classList.remove('flipped');
        front.textContent = word[from];
        front.lang = from;
        back.textContent = word[to];
        back.lang = to;
        directions.forEach(b => b.setAttribute('aria-pressed', b.dataset.direction === direction));
        updateListen();
        void card.offsetWidth;
        card.classList.remove('still');
        card.focus({ preventScroll: true });
    };

    const say = () => {
        if (listen.disabled) return;
        Speech.say(word.es);
        card.focus({ preventScroll: true });
    };

    card.addEventListener('click', () => {
        card.classList.toggle('flipped');
        updateListen();
    });
    listen.addEventListener('click', say);
    directions.forEach(b => b.addEventListener('click', () => {
        direction = b.dataset.direction;
        try { localStorage.setItem('card-direction', direction); } catch { /* See above. */ }
        show(word);
    }));
    addEventListener('keydown', e => {
        if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === 'k') say();
    }, { signal });
    return { el: card, show };
}
