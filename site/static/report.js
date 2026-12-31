// "Ilmoita virheestä" opens a new GitHub issue that already tells what was on the
// screen. Nothing is sent before the visitor submits it on GitHub.
document.addEventListener('click', e => {
    const link = e.target.closest('a[data-report]');
    if (!link) return;
    const texts = ['h1', '#front', '#back', '.feedback .right']
        .map(selector => document.querySelector(`main ${selector}`)?.textContent.trim()).filter(Boolean);
    const url = new URL('https://github.com/gmail-tktuomin/holahola/issues/new');
    url.search = new URLSearchParams({
        title: `Virhe: ${(texts[0] ?? document.title).slice(0, 100)}`,
        body: `Sivu: ${location.pathname}${location.hash}\nKohta: ${texts.join(' | ')}\n\nMikä on väärin?\n\n\nMiten sen pitäisi olla?\n`,
    });
    link.href = url;
});
