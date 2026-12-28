// Quiz page: accent keys, keyboard shortcuts and the celebration on a right answer.
function startQuiz(signal) {
    const form = document.querySelector('#quiz');
    const field = document.querySelector('#answer');
    const next = document.querySelector('#next');
    const feedback = document.querySelector('.feedback');
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (field && !next) {
        field.focus({ preventScroll: true });
        document.querySelector('.keys').addEventListener('click', e => {
            const key = e.target.closest('button');
            if (!key) return;
            field.setRangeText(key.textContent, field.selectionStart, field.selectionEnd, 'end');
            field.focus();
        });
        // Enter submits translations too instead of adding a line break.
        field.addEventListener('keydown', e => {
            if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
                e.preventDefault();
                form.requestSubmit(document.querySelector('#check'));
            }
        });
    }

    if (!field && !next) {
        addEventListener('keydown', e => {
            if (e.metaKey || e.ctrlKey || e.altKey) return;
            if (/^[1-9]$/.test(e.key)) document.querySelectorAll('.option')[e.key - 1]?.click();
        }, { signal });
    }

    if (next) {
        next.focus({ preventScroll: true });
        feedback.scrollIntoView({ block: 'nearest' });
        if (!feedback.classList.contains('bad') && !calm) {
            for (let i = 0; i < 12; i++) {
                const bit = document.createElement('i');
                bit.className = 'bit';
                bit.style.background = `var(--t${i % 4 + 1})`;
                feedback.append(bit);
                const angle = Math.PI * (1 + i / 11);
                const x = Math.cos(angle) * 110 + 60;
                const y = Math.sin(angle) * 70;
                bit.animate([
                    { transform: 'rotate(45deg)', opacity: 1 },
                    { transform: `translate(${x}px, ${y}px) rotate(${200 + i * 30}deg)`, opacity: 0 },
                ], { duration: 750, easing: 'ease-out', fill: 'forwards' }).onfinish = () => bit.remove();
            }
        }
    }
}
