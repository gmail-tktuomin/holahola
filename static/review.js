// A word in the daily review: the arrow keys press the answer buttons.
{
    Card.show(JSON.parse(document.querySelector('#word-data').textContent));
    addEventListener('keydown', e => {
        if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
        if (e.key === 'ArrowLeft') document.querySelector('#no').click();
        if (e.key === 'ArrowRight') document.querySelector('#yes').click();
    });
}
