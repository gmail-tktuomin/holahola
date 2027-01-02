// Browser version of HolaHola: pages, progress and navigation without a server.
// The pages match the templates of the Python version. Addresses are hash routes
// (#/quiz/<topic>), so the site works on any static host.
(() => {
    const main = document.querySelector('#main');
    const hero = document.querySelector('#hero');
    const CSS = { correct: 'ok', accent: 'near', typo: 'near', wrong: 'bad' };
    const HEADINGS = {
        correct: '¡Muy bien!', accent: 'Oikein – tarkista aksentit',
        typo: 'Oikein – pieni kirjoitusvirhe', wrong: 'Väärin – oikea vastaus on', skipped: 'Oikea vastaus on',
    };
    const SPEAKER = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l5 4.5v-15L7 9z"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg>';

    const SHORT_ROUND = 6; // questions; the same number is in app.py

    let content;        // site/content.json: lists of topics, decks, stories, dialogues and listening exercises
    let reviewed = null; // the review question whose feedback is on screen
    let listeners = new AbortController();
    let visit = 0;

    /* Storage */

    const memory = {}; // used when the browser blocks localStorage
    const read = (name, fallback) => {
        try {
            return JSON.parse(localStorage.getItem(`holahola-${name}`)) ?? fallback;
        } catch {
            return memory[name] ?? fallback;
        }
    };
    const write = (name, value) => {
        memory[name] = value;
        try {
            localStorage.setItem(`holahola-${name}`, JSON.stringify(value));
        } catch { /* Kept in memory until the page is closed. */ }
    };
    const loadProgress = () => read('progress', {});
    const saveProgress = progress => write('progress', progress);
    const loadQuiz = () => read('quiz', null);
    const saveQuiz = quiz => write('quiz', quiz);
    const today = () => Logic.isoDate(new Date());

    /* Content */

    const files = new Map();
    const fetchJson = path => {
        if (!files.has(path)) {
            const file = fetch(path).then(response => {
                if (!response.ok) throw new Error(`${path}: ${response.status}`);
                return response.json();
            });
            file.catch(() => files.delete(path)); // allow a new try
            files.set(path, file);
        }
        return files.get(path);
    };
    const fetchTopic = id => fetchJson(`questions/${id}.json`);
    const fetchDeck = id => fetchJson(`vocabulary/${id}.json`);
    const findTopic = id => content.topics.find(t => t.id === id);
    const findDeck = id => content.decks.find(d => d.id === id);

    const topicsWithProgress = () => {
        const progress = loadProgress();
        return content.topics.map(topic => {
            const saved = progress[topic.id] ?? {};
            return {
                ...topic, completed: saved.completed ?? 0, score: saved.score ?? 0,
                done: (saved.completed ?? 0) >= topic.total, read: `grammar_${topic.id}` in progress,
            };
        });
    };

    // The question or word of a schedule key, or null if it has been removed.
    const findReviewItem = async key => {
        const [kind, sourceId] = key.split('/', 2);
        const text = key.slice(kind.length + sourceId.length + 2);
        const question = kind === 'q';
        if (!(question ? findTopic(sourceId) : findDeck(sourceId))) return null;
        const source = await (question ? fetchTopic(sourceId) : fetchDeck(sourceId));
        const index = question ? source.questions.findIndex(q => q.question === text)
            : source.words.findIndex(w => w.fi === text);
        if (index < 0) return null;
        return { key, question, sourceId, index, title: source.title,
            item: question ? source.questions[index] : source.words[index] };
    };
    const dueItems = async () => (await Promise.all(
        Logic.dueKeys(loadProgress(), today()).map(findReviewItem))).filter(Boolean);

    /* Quiz */

    // Practice rounds ask only some questions and do not change the saved result.
    // A short round keeps the full quiz it interrupted in "paused".
    const newQuiz = (topicId, topic, { only = null, short = false } = {}) => {
        const order = Logic.shuffle(only ?? topic.questions.map((_, i) => i));
        const quiz = {
            topic: topicId, order, practice: !!only, short,
            paused: short ? runningQuiz() : null, index: 0, answers: [],
            options: order.map(i => Logic.shuffle(topic.questions[i].options ?? [])),
        };
        saveQuiz(quiz);
        return quiz;
    };
    // A saved quiz is useless if its questions have been removed since.
    const quizFits = (quiz, topicId) => quiz?.topic === topicId
        && quiz.order.every(i => i < findTopic(topicId).total);
    const runningQuiz = () => {
        const saved = loadQuiz();
        const quiz = saved?.practice ? saved.paused : saved;
        if (!quiz || !quiz.answers.length || !findTopic(quiz.topic)) return null;
        return quizFits(quiz, quiz.topic) && quiz.index < quiz.order.length ? quiz : null;
    };

    /* Building blocks */

    const esc = value => String(value).replace(/[&<>"']/g,
        c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const each = (list, render) => list.map(render).join('');
    const tile = (topic, done, extra = '') =>
        topic.tile.replace('class="tile"', `class="tile${done ? ' done' : ''} ${extra}"`);
    const levels = topics => [...new Set(topics.map(t => t.level))]
        .map(level => [level, topics.filter(t => t.level === level)]);
    const storyLinks = level => each(content.stories.filter(s => s.level === level), story => `
        <a class="story-link" href="#/story/${story.id}">
            <span><small>Kertomus</small><h3 lang="es">${esc(story.title)}</h3><small>${esc(story.subtitle)}</small></span>
            <b>Lue</b>
        </a>`);
    const PRACTICE_LINKS = `
        <div class="practice">
            <a class="story-link" href="#/dialogue">
                <span><h3>Keskustelut</h3><small>Ravintola, hotelli ja muita matkan tilanteita</small></span>
                <b>Harjoittele</b>
            </a>
            <a class="story-link" href="#/listen">
                <span><h3>Kuuntelu</h3><small>Kuuntele ja kirjoita, mitä kuulit</small></span>
                <b>Harjoittele</b>
            </a>
        </div>`;
    const onDay = day => `${day}${day === 'huomenna' ? '.' : ''}`;

    const show = ({ title, nav, html, top = '', keepScroll = false }) => {
        listeners.abort();
        listeners = new AbortController();
        document.title = `${title} — HolaHola`;
        document.querySelectorAll('[data-nav]').forEach(link => {
            if (link.dataset.nav === nav) link.setAttribute('aria-current', 'page');
            else link.removeAttribute('aria-current');
        });
        hero.innerHTML = top;
        main.innerHTML = html;
        if (!keepScroll) scrollTo(0, 0);
        main.focus({ preventScroll: true });
        return listeners.signal;
    };

    const questionForm = (question, options, feedback, nextLabel) => {
        const { result, answer, best, diff, others, spoken } = feedback ?? {};
        const choice = question.type === 'multiple_choice';
        const label = choice ? 'Valitse oikea muoto'
            : question.type === 'fill_blank' ? 'Täydennä aukko' : 'Käännä espanjaksi';
        const attributes = `class="field${result === 'wrong' ? ' shake' : ''}" id="answer" name="answer" lang="es" aria-label="Vastauksesi" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="300" required${result ? ' readonly' : ''}`;
        const field = choice ? `
            <div class="options">${each(options, (option, i) => `
                <button class="option${result && option === best ? ' ok' : result && option === answer ? ' bad shake' : ''}"
                        name="answer" value="${esc(option)}"${result ? ' disabled' : ''}><kbd>${i + 1}</kbd>${esc(option)}</button>`)}
            </div>` : `
            ${question.type === 'fill_blank'
                ? `<input ${attributes} placeholder="Kirjoita espanjaksi" value="${esc(answer ?? '')}">`
                : `<textarea ${attributes} rows="2" placeholder="Kirjoita käännös espanjaksi">${esc(answer ?? '')}</textarea>`}
            ${result ? '' : `
            <div class="keys">${each([...'áéíóúüñ¿¡'], c => `<button type="button">${c}</button>`)}</div>
            ${question.hint ? `<p class="muted">Vihje: ${esc(question.hint)}</p>` : ''}
            <div class="acts">
                <button class="btn" id="check">Tarkista</button>
                <button class="btn ghost" name="skip" value="1" formnovalidate>En tiedä</button>
            </div>`}`;
        return `
            <form id="quiz" autocomplete="off"${result ? '' : ' class="slide"'}>
                <p class="muted">${label}</p>
                <h1 class="question">${esc(question.question)}</h1>
                ${field}
            </form>
            ${result ? `
            <div class="feedback ${CSS[result]}" role="status">
                <h2>${HEADINGS[result === 'wrong' && !answer ? 'skipped' : result]}</h2>
                ${result === 'correct' ? '' : `
                <p class="right" lang="es">${each(diff, ([text, missed]) => (missed ? `<mark>${esc(text)}</mark>` : esc(text)))}</p>
                ${others.length ? `<p>Myös oikein: <span lang="es">${esc(others.join(' / '))}</span></p>` : ''}`}
                <button class="say" type="button" data-say="${esc(spoken)}">${SPEAKER}Kuuntele</button>
                ${question.explanation ? `<p>${esc(question.explanation)}</p>` : ''}
                <button class="btn wide" type="button" id="next">${nextLabel}</button>
                <a class="report" href="https://github.com/gmail-tktuomin/holahola/issues/new" target="_blank" rel="noopener" data-report>Ilmoita virheestä</a>
            </div>` : ''}`;
    };

    const feedbackFor = (question, answer) => {
        const best = Logic.bestAnswer(question, answer);
        return {
            answer, best,
            result: Logic.checkAnswer(question, answer),
            diff: question.type === 'multiple_choice' ? [[best, false]] : Logic.diffAnswer(best, answer),
            others: Logic.accepted(question).filter(a => a !== best),
            spoken: Logic.spokenText(question, best),
        };
    };

    // Calls answer(text) when the question form is sent, with '' for "En tiedä".
    const onAnswer = answer => {
        document.querySelector('#quiz').addEventListener('submit', e => {
            e.preventDefault();
            const button = e.submitter;
            if (button?.name === 'skip') answer('');
            else answer((button?.name === 'answer' ? button : e.target.elements.answer).value.trim());
        });
    };

    const cardHtml = `
        <div class="switch" role="group" aria-label="Kortin suunta">
            <button type="button" data-direction="fi-es">Suomi → espanja</button>
            <button type="button" data-direction="es-fi">Espanja → suomi</button>
        </div>
        <div class="deck">
            <button class="flip" id="card" type="button">
                <span><span id="front"></span><small>Käännä kortti</small></span>
                <span><span id="back"></span><small id="example"></small></span>
            </button>
        </div>
        <button class="say" id="say" type="button">${SPEAKER}Kuuntele</button>
        <button class="say" id="say-example" type="button">${SPEAKER}Kuuntele esimerkki</button>
        <div class="two">
            <button class="btn ghost" type="button" id="no">En tiennyt</button>
            <button class="btn" type="button" id="yes">Tiesin</button>
        </div>`;
    const CARD_KEYS = '<p class="muted">Näppäimistöllä: välilyönti kääntää kortin, nuoli vasemmalle = en tiennyt, nuoli oikealle = tiesin, K = kuuntele.</p>';

    /* Pages. Each returns a function that draws the page once its content is loaded. */

    const homePage = async () => {
        const due = (await dueItems()).length;
        return () => {
            const topics = topicsWithProgress();
            const progress = loadProgress();
            const nextReview = Logic.nextReviewDay(progress, today());
            const running = runningQuiz();
            const isNew = !running && !Object.keys(progress).length;
            // Suggest the running quiz, then the first unfinished topic, or the
            // weakest one when all are done.
            const next = topics.find(t => t.id === running?.topic) ?? topics.find(t => !t.done)
                ?? topics.reduce((a, b) => (b.score / b.total < a.score / a.total ? b : a));
            const status = running ? `Kysely on kesken, kysymys ${running.index + 1}/${next.total}.`
                : next.done ? 'Kaikki laatat on maalattu. Tässä aiheessa on eniten kerrattavaa.'
                    : `Seuraava aiheesi, ${next.total} kysymystä.`;
            const top = `
                <section class="hero"><div class="in">
                    <div>
                        <h1>${isNew ? 'Opi espanjaa suomeksi' : esc(next.title)}</h1>
                        <p>${isNew ? 'Kielioppia, kyselyitä ja sanakortteja tasoilla A1–B2. Ilmainen, ei kirjautumista. Jokainen suoritettu aihe maalaa seinään uuden laatan.'
                            : `${esc(next.subtitle)}. ${status}`}</p>
                        <div class="acts">
                            <a class="btn sun" href="#/quiz/${next.id}">${running ? 'Jatka kyselyä' : 'Aloita kysely'}</a>
                            <a class="btn outline" href="#/round/${next.id}">Lyhyt kierros</a>
                            <a class="btn outline" href="#/grammar/${next.id}">Lue kielioppi</a>
                        </div>
                        <small>${topics.filter(t => t.done).length}/${topics.length} laattaa maalattu</small>
                    </div>
                    <div class="wall">${each(topics, t => `
                        <a href="#/quiz/${t.id}" title="${esc(t.title)}" aria-label="${esc(t.title)}, ${t.done ? 'valmis' : 'tekemättä'}"
                           ${t === next ? 'class="next"' : ''}>${tile(t, t.done)}</a>`)}
                    </div>
                </div></section>`;
            const html = `
                <section class="review">
                    <div>
                        <h2>Päivän kertaus</h2>
                        <p>${due ? `${due} ${due === 1 ? 'kerrattava' : 'kerrattavaa'} tänään.`
                            : nextReview ? `Ei kerrattavaa tänään. Seuraava kertaus on ${onDay(nextReview)}`
                                : 'Väärin menneet kysymykset ja sanat palaavat tähän 1, 3 ja 7 päivän päästä ja sen jälkeen harvemmin.'}</p>
                    </div>
                    ${due ? '<a class="btn" href="#/review">Aloita kertaus</a>' : ''}
                </section>
                ${PRACTICE_LINKS}
                ${each(levels(topics), ([level, group]) => `
                <section class="level">
                    <div class="level-head"><h2>${esc(level)}</h2><span>${group.filter(t => t.done).length}/${group.length} valmiina</span></div>
                    <div class="rows">${each(group, t => `
                        <div class="row">
                            <span class="row-tile">${tile(t, t.done)}</span>
                            <span>
                                <h3><a class="row-link" href="#/quiz/${t.id}">${esc(t.title)}</a></h3>
                                <small>${esc(t.subtitle)}</small>
                                <a class="side-link" href="#/grammar/${t.id}" aria-label="Kielioppi: ${esc(t.title)}">Kielioppi</a>
                                <a class="side-link" href="#/round/${t.id}" aria-label="Lyhyt kierros: ${esc(t.title)}">Lyhyt kierros</a>
                            </span>
                            <b>${t.completed ? `${t.score}/${t.total}` : `${t.total} kys.`}</b>
                        </div>`)}
                    </div>
                    ${storyLinks(level)}
                </section>`)}`;
            show({ title: 'Kyselyt', nav: 'quiz', top, html });
        };
    };

    const grammarPage = () => () => {
        const topics = topicsWithProgress();
        show({
            title: 'Kielioppi', nav: 'grammar', html: `
            <h1>Kielioppi</h1>
            <p class="muted" style="margin: 8px 0 28px;">Säännöt, taulukot ja esimerkit aiheittain. ${topics.filter(t => t.read).length}/${topics.length} luettu.</p>
            ${each(levels(topics), ([level, group]) => `
            <section class="level">
                <div class="level-head"><h2>${esc(level)}</h2></div>
                <div class="rows">${each(group, t => `
                    <a class="row" href="#/grammar/${t.id}">
                        <span class="row-tile">${tile(t, t.done)}</span>
                        <span><h3>${esc(t.title)}</h3><small>${esc(t.subtitle)}</small></span>
                        ${t.read ? '<b class="read">Luettu</b>' : '<b></b>'}
                    </a>`)}
                </div>
                ${storyLinks(level)}
            </section>`)}`,
        });
    };

    const storiesPage = () => () => show({
        title: 'Kertomukset', nav: 'stories', html: `
        <h1>Kertomukset</h1>
        <p class="muted" style="margin: 8px 0 28px;">Lue ja kuuntele lyhyitä tarinoita espanjaksi. Suomennos on tekstin lopussa.</p>
        ${each(levels(content.stories), ([level, group]) => `
        <section class="level">
            <div class="level-head"><h2>${esc(level)}</h2></div>
            <div class="rows">${each(group, story => `
                <a class="row text-row" href="#/story/${story.id}">
                    <span><h3 lang="es">${esc(story.title)}</h3><small>${esc(story.subtitle)}</small></span>
                </a>`)}
            </div>
        </section>`)}`,
    });

    const storyPage = async id => {
        const story = await fetchJson(`stories/${id}.json`);
        return () => {
            const following = content.stories[content.stories.findIndex(s => s.id === id) + 1];
            show({
                title: story.title, nav: 'stories', html: `
                <div class="narrow">
                    <h1 lang="es">${esc(story.title)}</h1>
                    <p class="muted story-info">Kertomus, ${esc(story.level)}. Kielioppia: ${esc(story.focus)}.</p>
                    ${each(story.paragraphs, (part, i) => `
                    <section class="story-part">
                        <p lang="es">${esc(part.es)}</p>
                        <button class="say icon" type="button" data-say="${esc(part.es)}" aria-label="Kuuntele kappale ${i + 1}">${SPEAKER}</button>
                    </section>`)}
                    <details class="story-translation">
                        <summary>Koko tekstin suomennos</summary>
                        ${each(story.paragraphs, part => `<p>${esc(part.fi)}</p>`)}
                    </details>
                    <h2 class="story-words">Sanoja kertomuksesta</h2>
                    <div class="examples">${each(story.words, word => `
                        <div class="example">
                            <p><b lang="es">${esc(word.es)}</b><span class="muted">${esc(word.fi)}</span></p>
                            <button class="say icon" type="button" data-say="${esc(word.es)}" aria-label="Kuuntele: ${esc(word.es)}">${SPEAKER}</button>
                        </div>`)}
                    </div>
                    <div class="acts">
                        ${following ? `<a class="btn" href="#/story/${following.id}">Seuraava kertomus (${esc(following.level)})</a>` : ''}
                        <a class="btn ghost" href="#/story">Kaikki kertomukset</a>
                    </div>
                </div>`,
            });
        };
    };

    const lessonPage = async id => {
        const { grammar } = await fetchTopic(id);
        return () => {
            const topics = topicsWithProgress();
            const position = topics.findIndex(t => t.id === id);
            const topic = topics[position];
            const following = topics[position + 1];
            const quiz = runningQuiz();
            const running = quiz?.topic === id ? quiz : null;
            const section = s => `
                <section class="section">
                    <h2>${esc(s.title)}</h2>
                    <p>${esc(s.explanation)}</p>
                    ${s.steps ? `<ol class="rule-steps">${each(s.steps, step => `<li>${esc(step)}</li>`)}</ol>` : ''}
                    ${s.table ? `
                    <div class="scroll"><table>
                        <thead><tr>${each(s.table.headers, h => `<th>${esc(h)}</th>`)}</tr></thead>
                        <tbody>${each(s.table.rows, row => `<tr>${each(row, cell => `<td>${esc(cell)}</td>`)}</tr>`)}</tbody>
                    </table></div>` : ''}
                    ${s.examples ? `
                    <div class="examples">${each(s.examples, ex => `
                        <div class="example">
                            <p><b lang="es">${esc(ex.es)}</b><span class="muted">${esc(ex.fi)}</span></p>
                            <button class="say icon" type="button" data-say="${esc(ex.es)}" aria-label="Kuuntele: ${esc(ex.es)}">${SPEAKER}</button>
                        </div>`)}
                    </div>` : ''}
                </section>`;
            show({
                title: topic.title, nav: 'grammar', html: `
                <div class="narrow">
                    <div class="lesson-head">
                        ${tile(topic, topic.done)}
                        <div>
                            <h1>${esc(topic.title)}</h1>
                            <p class="muted">Kielioppi, ${esc(topic.level)}${topic.read ? ', luettu' : ''}.
                                <a href="#/quiz/${id}">Siirry suoraan kyselyyn</a></p>
                        </div>
                    </div>
                    ${grammar.intro ? `<p style="margin-bottom: 28px;">${esc(grammar.intro)}</p>` : ''}
                    ${each(grammar.sections, section)}
                    ${grammar.tip ? `<div class="tip"><h3>Muistisääntö</h3><p>${esc(grammar.tip)}</p></div>` : ''}
                    <div class="offer">
                        <h2>${running ? 'Jatketaanko kyselyä?' : 'Aloitetaanko kysely?'}</h2>
                        <p>${running ? `Kysely on kesken, kysymys ${running.index + 1}/${topic.total}.`
                            : `Aiheesta on ${topic.total} kysymystä.${topic.completed ? ` Paras tuloksesi on ${topic.score}/${topic.total}.` : ''}`}</p>
                        <div class="acts">
                            <a class="btn sun" href="#/quiz/${id}">${running ? 'Jatka kyselyä' : 'Aloita kysely'}</a>
                            ${following ? `<a class="btn outline" href="#/grammar/${following.id}">Seuraava kielioppi</a>` : ''}
                            <a class="btn outline" href="#/grammar">Ei vielä</a>
                        </div>
                    </div>
                </div>`,
            });
            // Any choice at the end of the lesson means that it has been read.
            document.querySelector('.offer').addEventListener('click', e => {
                if (!e.target.closest('a')) return;
                const progress = loadProgress();
                progress[`grammar_${id}`] = { read: today() };
                saveProgress(progress);
            });
        };
    };

    const dialoguesPage = () => () => show({
        title: 'Keskustelut', nav: 'quiz', html: `
        <h1>Keskustelut</h1>
        <p class="muted" style="margin: 8px 0 24px;">Selviä matkan tavallisista tilanteista. Täydennä omat repliikkisi.</p>
        <div class="rows">${each(content.dialogues, item => `
            <a class="row" href="#/dialogue/${item.id}">
                <span class="deck-icon" aria-hidden="true">${item.icon}</span>
                <span><h3>${esc(item.title)}</h3><small>${esc(item.subtitle)}</small></span>
                <b></b>
            </a>`)}
        </div>`,
    });

    const dialoguePage = async id => {
        const dialogue = await fetchJson(`dialogues/${id}.json`);
        return () => {
            const following = content.dialogues[content.dialogues.findIndex(d => d.id === id) + 1];
            show({
                title: dialogue.title, nav: 'quiz', html: `
                <div class="narrow">
                    <h1>${esc(dialogue.title)}</h1>
                    <p class="muted story-info">${esc(dialogue.subtitle)}</p>
                    <div id="dialogue" role="log" data-list="#/dialogue" data-next="${following ? `#/dialogue/${following.id}` : ''}"></div>
                    <template id="speaker">${SPEAKER}</template>
                </div>`,
            });
            startDialogue(dialogue);
        };
    };

    const listeningPage = () => () => show({
        title: 'Kuuntelu', nav: 'quiz', html: `
        <h1>Kuuntelu</h1>
        <p class="muted" style="margin: 8px 0 24px;">Kuuntele ja kirjoita, mitä kuulit. Kierroksella on kahdeksan kohtaa.</p>
        <div class="rows">${each(content.listening, item => `
            <a class="row" href="#/listen/${item.id}">
                <span class="deck-icon" aria-hidden="true">${item.icon}</span>
                <span><h3>${esc(item.title)}</h3><small>${esc(item.subtitle)}</small></span>
                <b></b>
            </a>`)}
        </div>`,
    });

    const listeningRoundPage = async id => {
        const items = await fetchJson(`listening/${id}.json`);
        return () => {
            const { title } = content.listening.find(s => s.id === id);
            show({
                title: `Kuuntelu: ${title.toLowerCase()}`, nav: 'quiz', html: `
                <div class="narrow">
                    <h1>Kuuntelu: ${esc(title.toLowerCase())}</h1>
                    <div id="listening" data-list="#/listen"></div>
                    <template id="speaker">${SPEAKER}</template>
                </div>`,
            });
            startListening(items);
        };
    };

    const quizPage = async (id, short = false) => {
        const topic = await fetchTopic(id);
        const start = (only = null) => {
            if (short) only ??= Logic.shuffle(topic.questions.map((_, i) => i)).slice(0, SHORT_ROUND);
            newQuiz(id, topic, { only, short });
            draw();
        };

        const draw = () => {
            const quiz = loadQuiz();
            const { order, answers, index } = quiz;
            const questions = order.map(i => topic.questions[i]);
            if (index >= questions.length) return drawResult(quiz, questions);
            const question = questions[index];
            const answered = answers.length > index;
            const results = answers.map((answer, i) => Logic.checkAnswer(questions[i], answer));
            const step = i => (i < results.length
                ? `${CSS[results[i]]}${answered && i === index ? ' fresh' : ''}` : i === index ? 'now' : '');
            const signal = show({
                title: topic.title, nav: 'quiz', keepScroll: answered, html: `
                <div class="narrow">
                    <div class="top"><span>${esc(topic.title)}${short ? ', lyhyt kierros' : ''}</span><span>${index + 1}/${questions.length}</span></div>
                    <div class="steps" aria-hidden="true">${each(questions, (_, i) => `<i class="${step(i)}"></i>`)}</div>
                    ${questionForm(question, quiz.options[index], answered ? feedbackFor(question, answers[index]) : null,
                        index + 1 < questions.length ? 'Seuraava' : 'Näytä tulos')}
                    <p class="quiz-links">
                        <a href="#/grammar/${id}">Katso kielioppi</a>
                        ${index ? `<button type="button" id="restart">${short ? 'Uudet kysymykset' : 'Aloita alusta'}</button>` : ''}
                    </p>
                </div>`,
            });
            document.querySelector('#restart')?.addEventListener('click', () => start());
            if (answered) {
                document.querySelector('#next').addEventListener('click', () => {
                    quiz.index++;
                    saveQuiz(quiz);
                    draw();
                });
            } else {
                onAnswer(answer => {
                    quiz.answers.push(answer);
                    saveQuiz(quiz);
                    const right = Logic.checkAnswer(question, answer) !== 'wrong';
                    saveProgress(Logic.recordReview(loadProgress(), Logic.questionKey(id, question), right, today()));
                    draw();
                });
            }
            startQuiz(signal);
        };

        const drawResult = (quiz, questions) => {
            const total = questions.length;
            const answers = questions.map((question, i) => ({
                question, answer: quiz.answers[i], result: Logic.checkAnswer(question, quiz.answers[i]),
            }));
            const missed = quiz.order.filter((_, i) => answers[i].result === 'wrong');
            const score = total - missed.length;
            let best = score;
            if (!quiz.practice) {
                const progress = loadProgress();
                best = Math.max(score, Math.min(progress[id]?.score ?? 0, total));
                progress[id] = { completed: total, score: best, total, last_played: today() };
                saveProgress(progress);
            }
            show({
                title: topic.title, nav: 'quiz', html: `
                <div class="narrow">
                    <div class="result">
                        ${tile(findTopic(id), topicsWithProgress().find(t => t.id === id).done, quiz.practice ? '' : 'paint')}
                        <div>
                            <h1>${short ? 'Kierros valmis' : quiz.practice ? 'Virheet kerrattu' : 'Laatta maalattu'}</h1>
                            <p class="big">${score}/${total}</p>
                            <p>${esc(topic.title)}. ${missed.length ? 'Kertaa vielä virheet, niin aihe jää muistiin.' : 'Kaikki oikein.'}
                                ${best > score ? `Paras tuloksesi on ${best}/${total}.` : ''}</p>
                            <div class="acts">
                                ${missed.length ? '<button class="btn" type="button" id="retry">Harjoittele virheet</button>' : ''}
                                <a class="btn${missed.length ? ' ghost' : ''}" href="#/">Kaikki kyselyt</a>
                                <a class="btn ghost" href="#/grammar/${id}">Kertaa kielioppi</a>
                                <button class="btn ghost" type="button" id="restart">${short ? 'Uusi lyhyt kierros' : 'Aloita alusta'}</button>
                                ${short ? `<a class="btn ghost" href="#/quiz/${id}">Koko kysely</a>` : ''}
                            </div>
                        </div>
                    </div>
                    <h2 style="margin-bottom: 10px;">Vastaukset</h2>
                    ${each(answers, ({ question, answer, result }) => `
                    <div class="answer">
                        <p>${esc(question.question)}</p>
                        <p lang="es"><b class="${CSS[result]}">${esc(answer || 'ei vastausta')}</b>
                            ${result === 'correct' ? '' : `→ <b class="right-answer">${esc(Logic.bestAnswer(question, answer))}</b>`}</p>
                        ${question.explanation && result === 'wrong' ? `<p class="muted">${esc(question.explanation)}</p>` : ''}
                    </div>`)}
                </div>`,
            });
            document.querySelector('#retry')?.addEventListener('click', () => start(missed));
            document.querySelector('#restart').addEventListener('click', () => start());
        };

        return () => {
            // Continue an unfinished quiz, otherwise start a new one.
            const saved = loadQuiz();
            const quiz = short === !!saved?.short ? saved : short ? null : saved.paused;
            if (!quizFits(quiz, id) || quiz.index >= quiz.order.length) return start();
            saveQuiz(quiz);
            draw();
        };
    };
    const roundPage = id => quizPage(id, true);

    const reviewPage = async () => {
        const due = await dueItems();
        const current = reviewed ?? due[0];
        return () => {
            if (!current) {
                const next = Logic.nextReviewDay(loadProgress(), today());
                show({
                    title: 'Päivän kertaus', nav: 'quiz', html: `
                    <div class="narrow">
                        <h1>Ei kerrattavaa tänään</h1>
                        <p style="margin-top: 14px;">${next ? `Seuraava kertaus on ${onDay(next)}`
                            : 'Väärin menneet kysymykset ja sanat tulevat tänne kerrattaviksi 1, 3 ja 7 päivän päästä ja sen jälkeen harvemmin.'}</p>
                        <div class="acts">
                            <a class="btn" href="#/">Kyselyt</a>
                            <a class="btn ghost" href="#/cards">Sanakortit</a>
                        </div>
                    </div>`,
                });
                return;
            }
            const { item, answer } = current;
            const answered = answer !== undefined;
            const signal = show({
                title: 'Päivän kertaus', nav: 'quiz', keepScroll: answered, html: `
                <div class="narrow">
                    <div class="top" style="margin-bottom: 20px;">
                        <span>Päivän kertaus: ${esc(current.title)}</span><span>${due.length} jäljellä</span>
                    </div>
                    ${current.question
                        ? questionForm(item, current.options ??= Logic.shuffle(item.options ?? []),
                            answered ? feedbackFor(item, answer) : null, due.length ? 'Seuraava' : 'Valmis')
                        : cardHtml + CARD_KEYS}
                </div>`,
            });
            const record = right => {
                const progress = Logic.recordReview(loadProgress(), current.key, right, today());
                if (!current.question) Logic.setWordKnown(progress, current.sourceId, current.index, right);
                saveProgress(progress);
            };
            if (!current.question) {
                let marked = false; // the page stays up while the next item loads
                const mark = right => {
                    if (marked) return;
                    marked = true;
                    record(right);
                    route();
                };
                document.querySelector('#no').addEventListener('click', () => mark(false));
                document.querySelector('#yes').addEventListener('click', () => mark(true));
                startWordReview(item, signal);
            } else if (answered) {
                document.querySelector('#next').addEventListener('click', () => {
                    reviewed = null;
                    route();
                });
                startQuiz(signal);
            } else {
                onAnswer(text => {
                    record(Logic.checkAnswer(item, text) !== 'wrong');
                    reviewed = { ...current, answer: text };
                    route();
                });
                startQuiz(signal);
            }
        };
    };

    const decksPage = () => () => {
        const progress = loadProgress();
        const knownIn = deck => progress[`flash_${deck.id}`]?.known ?? 0;
        const sum = numbers => numbers.reduce((a, b) => a + b, 0);
        const groups = [...new Set(content.decks.map(d => d.group))].map(title => {
            const decks = content.decks.filter(d => d.group === title);
            const known = sum(decks.map(knownIn)), total = sum(decks.map(d => d.total));
            return { title, decks, known, total, open: known > 0 && known < total };
        });
        if (!groups.some(g => g.open)) groups[0].open = true;
        show({
            title: 'Sanakortit', nav: 'cards', html: `
            <h1>Sanakortit</h1>
            <p class="muted" style="margin: 8px 0 24px;">Suomesta espanjaksi tai toisin päin. Valitse aihepiiri.</p>
            ${PRACTICE_LINKS}
            <div class="deck-groups">${each(groups, group => `
            <details class="deck-group"${group.open ? ' open' : ''}>
                <summary><h2>${esc(group.title)}</h2><span>${group.decks.length} pakkaa · ${group.known}/${group.total}</span></summary>
                <div class="rows">${each(group.decks, deck => {
                const known = knownIn(deck);
                return `
                <a class="row" href="#/cards/${deck.id}">
                    <span class="deck-icon" aria-hidden="true">${deck.icon}</span>
                    <span><h3>${esc(deck.title)}</h3><small>${esc(deck.subtitle)}</small>
                        <span class="meter"><i style="width: ${Math.round(known / deck.total * 100)}%"></i></span></span>
                    <b>${known}/${deck.total}</b>
                </a>`;
            })}</div>
            </details>`)}</div>`,
        });
    };

    const deckPage = async id => {
        const deck = await fetchDeck(id);
        return () => {
            const signal = show({
                title: deck.title, nav: 'cards', html: `
                <div class="narrow">
                    <h1>${esc(deck.title)}</h1>
                    <div class="top" style="margin-top: 12px;"><span id="position"></span><span id="known"></span></div>
                    <div id="study">
                        ${cardHtml}
                        <p id="error" role="alert" hidden></p>
                        ${CARD_KEYS}
                    </div>
                    <div id="finished" hidden>
                        <p class="big" id="total" style="margin-top: 28px;"></p>
                        <p id="summary"></p>
                        <div class="acts">
                            <button class="btn" type="button" id="again"></button>
                            <a class="btn ghost" href="#/cards">Kaikki pakat</a>
                        </div>
                    </div>
                    <div class="acts"><button class="btn ghost" type="button" id="reset">Nollaa edistyminen</button></div>
                </div>`,
            });
            startFlashcards({
                words: deck.words,
                known: loadProgress()[`flash_${id}`]?.known_indices ?? [],
                save: async (index, isKnown) => {
                    const progress = loadProgress();
                    Logic.setWordKnown(progress, id, index, isKnown);
                    // A word known at first sight skips the shortest intervals.
                    Logic.recordReview(progress, Logic.wordKey(id, deck.words[index]), isKnown, today(),
                        Logic.FIRST_KNOWN_STEP);
                    saveProgress(progress);
                },
            }, signal);
            document.querySelector('#reset').addEventListener('click', () => {
                if (!confirm('Nollataanko pakan edistyminen?')) return;
                const progress = loadProgress();
                delete progress[`flash_${id}`];
                for (const key of Object.keys(progress.review ?? {})) {
                    if (key.startsWith(`w/${id}/`)) delete progress.review[key];
                }
                saveProgress(progress);
                route();
            });
        };
    };

    const missingPage = () => () => show({
        title: 'Sivua ei löydy', nav: '', html: `
        <div class="narrow"><h1>Sivua ei löydy</h1>
            <div class="acts"><a class="btn" href="#/">Kyselyt</a></div></div>`,
    });

    /* Navigation */

    const pageFor = (page, id) => {
        if (!page) return homePage;
        if (page === 'grammar') return !id ? grammarPage : findTopic(id) ? lessonPage : missingPage;
        if (page === 'quiz') return findTopic(id) ? quizPage : missingPage;
        if (page === 'round') return findTopic(id) ? roundPage : missingPage;
        if (page === 'dialogue') {
            return !id ? dialoguesPage : content.dialogues.some(d => d.id === id) ? dialoguePage : missingPage;
        }
        if (page === 'cards') return !id ? decksPage : findDeck(id) ? deckPage : missingPage;
        if (page === 'story') return !id ? storiesPage : content.stories.some(s => s.id === id) ? storyPage : missingPage;
        if (page === 'listen') {
            return !id ? listeningPage : content.listening.some(s => s.id === id) ? listeningRoundPage : missingPage;
        }
        return page === 'review' ? reviewPage : missingPage;
    };

    const route = async () => {
        const current = ++visit;
        const [page, id] = location.hash.replace(/^#\/?/, '').split('/');
        if (page !== 'review') reviewed = null;
        try {
            content ??= await fetchJson('content.json');
            const draw = await pageFor(page, id)(id);
            // Ignore a page that finished loading after the user moved on.
            if (current === visit) draw();
        } catch (error) {
            console.error(error);
            if (current !== visit) return;
            show({
                title: 'Lataus ei onnistunut', nav: '', html: `
                <div class="narrow"><h1>Lataus ei onnistunut</h1>
                    <p style="margin-top: 14px;">Tarkista verkkoyhteys ja yritä uudelleen.</p>
                    <div class="acts"><button class="btn" type="button" id="reload">Yritä uudelleen</button></div></div>`,
            });
            document.querySelector('#reload').addEventListener('click', route);
        }
    };

    document.querySelector('#clear').addEventListener('click', () => {
        if (!confirm('Poistetaanko kaikki edistyminen tästä selaimesta? Tätä ei voi perua.')) return;
        saveProgress({});
        saveQuiz(null);
        reviewed = null;
        if (location.hash.replace(/^#\/?/, '')) location.hash = '#/';
        else route();
    });
    addEventListener('hashchange', route);
    route();
})();
