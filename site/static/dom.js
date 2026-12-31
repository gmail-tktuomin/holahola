// Helpers for the exercises that build their own page: conversations and listening.
const make = (tag, properties = {}, ...children) => {
    const element = document.createElement(tag);
    const { data = {}, ...rest } = properties;
    Object.assign(element, rest);
    Object.assign(element.dataset, data);
    element.append(...children);
    return element;
};

const makeSpanishField = (className, ariaLabel) => {
    const field = make('input', {
        className, id: 'answer', lang: 'es', required: true, maxLength: 300, autocomplete: 'off',
        autocapitalize: 'off', spellcheck: false, ariaLabel,
    });
    field.setAttribute('autocorrect', 'off');
    return field;
};

// Buttons for the letters that a Finnish keyboard lacks.
const makeAccentKeys = field => make('div', { className: 'keys' }, ...[...'áéíóúüñ'].map(letter =>
    make('button', {
        type: 'button', onclick: () => {
            field.setRangeText(letter, field.selectionStart, field.selectionEnd, 'end');
            field.focus();
        },
    }, letter)));
