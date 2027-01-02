from flask import Flask, abort, render_template, request, redirect, url_for, session
import json
import random
import re
import unicodedata
import zlib
from pathlib import Path
from datetime import date, timedelta
from difflib import SequenceMatcher

from tiles import tile

# The content, styles and scripts are shared with the browser version in site/.
app = Flask(__name__, static_folder='site/static', static_url_path='/static')
app.secret_key = 'hablamos-espanja-2024'
app.jinja_env.globals['tile'] = tile

QUESTIONS_DIR = Path('site/questions')
VOCAB_DIR = Path('site/vocabulary')
STORIES_DIR = Path('site/stories')
DIALOGUES_DIR = Path('site/dialogues')
SHORT_ROUND = 6  # questions; the same number is in site/static/app.js
PROGRESS_FILE = Path('progress.json')


def load_progress():
    if PROGRESS_FILE.exists():
        return json.loads(PROGRESS_FILE.read_text(encoding='utf-8'))
    return {}


def save_progress(progress):
    PROGRESS_FILE.write_text(json.dumps(progress, ensure_ascii=False, indent=2), encoding='utf-8')


def load_json_or_404(path):
    if not path.is_file():
        abort(404)
    return json.loads(path.read_text(encoding='utf-8'))


def load_topic(topic_id):
    data = load_json_or_404(QUESTIONS_DIR / f'{topic_id}.json')
    data['id'] = topic_id
    return data


LEVEL_ORDER = {'A1': 0, 'A2': 1, 'B1': 2, 'B1–B2': 3, 'B2': 4}


def list_topics():
    topics = []
    for f in QUESTIONS_DIR.glob('*.json'):
        data = json.loads(f.read_text(encoding='utf-8'))
        level = data.get('level', 'B1')
        topics.append({
            'id': f.stem,
            'title': data['title'],
            'subtitle': data['subtitle'],
            'level': level,
            'total': len(data['questions']),
            '_sort': (LEVEL_ORDER.get(level, 99), f.stem),
        })
    topics.sort(key=lambda t: t['_sort'])
    for t in topics:
        del t['_sort']
    return topics


def list_stories():
    stories = []
    for f in sorted(STORIES_DIR.glob('*.json')):
        data = json.loads(f.read_text(encoding='utf-8'))
        stories.append({'id': f.stem, **{key: data[key] for key in ('title', 'subtitle', 'level')}})
    return sorted(stories, key=lambda s: LEVEL_ORDER[s['level']])


def list_dialogues():
    dialogues = []
    for f in sorted(DIALOGUES_DIR.glob('*.json')):
        data = json.loads(f.read_text(encoding='utf-8'))
        dialogues.append({'id': f.stem, **{key: data[key] for key in ('title', 'subtitle', 'icon')}})
    return dialogues


def listening_sets():
    """Texts for the listening exercise. Each one has a recording."""
    decks = [load_deck(deck['id'])['words'] for deck in list_decks()]
    # Leave out alternatives and phrases to complete: what is heard must be one answer.
    words = {w['es']: w['fi'] for deck in decks for w in deck if not re.search(r'[/…(]', w['es'])}
    sentences = {w['example']['es']: w['example']['fi'] for deck in decks for w in deck if 'example' in w}
    lines = {line['es']: line['fi'] for d in list_dialogues() for line in load_dialogue(d['id'])['lines']}
    return [
        {'id': set_id, 'title': title, 'subtitle': subtitle, 'icon': icon,
         'items': [{'es': es, 'fi': fi} for es, fi in texts.items()]}
        for set_id, title, subtitle, icon, texts in (
            ('sanat', 'Sanat', 'Yksittäisiä sanoja ja lyhyitä fraaseja', '👂', words),
            ('lauseet', 'Lauseet', 'Lyhyitä arjen lauseita', '💬', sentences),
            ('repliikit', 'Repliikit', 'Matkan keskusteluista, myös pidempiä', '🧳', lines))
    ]


def load_dialogue(dialogue_id):
    return load_json_or_404(DIALOGUES_DIR / f'{dialogue_id}.json')


def load_story(story_id):
    return load_json_or_404(STORIES_DIR / f'{story_id}.json')


def normalize(s):
    """Lowercase, compose Unicode, and ignore punctuation and extra whitespace."""
    s = unicodedata.normalize('NFC', s).lower()
    s = ''.join(' ' if unicodedata.category(c)[0] in 'PS' else c for c in s)
    return ' '.join(s.split())


def strip_accents(s):
    return ''.join(unicodedata.normalize('NFD', c)[0] for c in s)


def edit_distance(a, b):
    """Levenshtein distance where swapping two adjacent letters is one edit."""
    d = [[i + j if i * j == 0 else 0 for j in range(len(b) + 1)] for i in range(len(a) + 1)]
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            d[i][j] = min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] != b[j - 1]))
            if i > 1 and j > 1 and a[i - 1] == b[j - 2] and a[i - 2] == b[j - 1]:
                d[i][j] = min(d[i][j], d[i - 2][j - 2] + 1)
    return d[-1][-1]


ARTICLES = {'el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas'}
VOWELS = set('aeiou')


def is_word_typo(typed, target):
    """Accept one slip in a word unless it looks like another inflected form.

    Spanish inflection lives in the ending and in vowel changes (hablo/habla,
    pido/pedo, he/ha). So consonant slips count as typos only before the last
    three letters, and vowel slips only in long words before the last four.
    Swapped letters, a doubled consonant and b for v are always typos.
    """
    if len(target) < 3 or edit_distance(typed, target) != 1:
        return False
    if len(typed) == len(target) and sorted(typed) == sorted(target):
        return True
    if len(target) < 4:
        return False
    start = 0
    while start < min(len(typed), len(target)) and typed[start] == target[start]:
        start += 1
    if len(typed) > len(target) and start and typed[start] == typed[start - 1] \
            and typed[start] not in VOWELS:
        return True  # doubled consonant, e.g. ibamoss
    changed = set()
    if len(typed) >= len(target):
        changed.add(typed[start])
    if len(typed) <= len(target):
        changed.add(target[start])
    if changed == {'b', 'v'}:
        return True  # they sound the same
    if changed & VOWELS:
        return len(target) >= 7 and typed.endswith(target[-4:])
    return typed.endswith(target[-3:])


def is_close(typed, target):
    """True if every difference is a typo and at least 90 % matches.

    A short answer may have one typo even if that is over 10 % of it. A missing
    or extra article is accepted in long answers, but other words must be there.
    """
    if typed.replace(' ', '') == target.replace(' ', ''):
        return True
    a, b = typed.split(), target.split()
    matches_90 = edit_distance(typed, target) * 10 <= max(len(typed), len(target))
    if abs(len(a) - len(b)) == 1:
        longer, shorter = (a, b) if len(a) > len(b) else (b, a)
        return matches_90 and any(
            word in ARTICLES and all(x == y or is_word_typo(x, y)
                                     for x, y in zip(longer[:i] + longer[i + 1:], shorter))
            for i, word in enumerate(longer))
    if len(a) != len(b):
        return False
    different = [(x, y) for x, y in zip(a, b) if x != y]
    return all(is_word_typo(x, y) for x, y in different) and (matches_90 or len(different) == 1)


def check_answer(question, user_answer):
    """Return 'correct', 'accent', 'typo' or 'wrong'. Only 'wrong' gives no point."""
    correct = question['answer']
    accepted = correct if isinstance(correct, list) else [correct]

    if question.get('type') == 'multiple_choice':
        return 'correct' if user_answer.strip() in [a.strip() for a in accepted] else 'wrong'

    ua = normalize(user_answer)
    accepted = [normalize(a) for a in accepted]
    if ua in accepted:
        return 'correct'
    ua = strip_accents(ua)
    accepted = [strip_accents(a) for a in accepted]
    if ua in accepted:
        return 'accent'
    if any(is_close(ua, a) for a in accepted):
        return 'typo'
    return 'wrong'


def best_answer(question, user_answer):
    """Return the accepted answer closest to what the user wrote."""
    correct = question['answer']
    accepted = correct if isinstance(correct, list) else [correct]
    return min(accepted, key=lambda a: edit_distance(normalize(a), normalize(user_answer)))


def diff_answer(answer, user_answer):
    """Split the answer into (text, missed) parts to highlight what was missed."""
    if not user_answer:
        return [(answer, False)]
    a = unicodedata.normalize('NFC', answer)
    b = unicodedata.normalize('NFC', user_answer).lower()
    parts = []
    for op, start, end, _, _ in SequenceMatcher(None, a.lower(), b, autojunk=False).get_opcodes():
        text = a[start:end]
        if text:
            # Punctuation is not graded, so do not highlight it either.
            parts.append((text, op != 'equal' and any(c.isalnum() for c in text)))
    return parts


def spoken_text(question, answer):
    """Spanish text to read aloud: the full sentence when the blank can be filled."""
    text = question['question']
    blanks = text.count('___')
    parts = answer.split(' / ') if blanks > 1 else [answer]
    if question['type'] == 'translation' or not blanks or len(parts) != blanks \
            or '→' in text or text.startswith(('Käännä', 'Muodosta')):
        return answer
    for part in parts:
        text = text.replace('___', part, 1)
    # Drop the hint in parentheses and any Finnish note after it.
    text = re.sub(r'\s*\([^)]*\)(\s*—.*)?', '', text)
    # Some answers repeat a word of the question: "No ___" + "no hagáis".
    text = re.sub(r'\b(\w+(?: \w+){0,3}) \1\b', r'\1', text, flags=re.IGNORECASE)
    return text.replace('¿¿', '¿').replace('¡¡', '¡').strip()


def answer_feedback(question, user_answer):
    """Template values that describe how the answer was graded."""
    best = best_answer(question, user_answer)
    accepted = question['answer'] if isinstance(question['answer'], list) else [question['answer']]
    choice = question['type'] == 'multiple_choice'
    return {
        'result': check_answer(question, user_answer),
        'user_answer': user_answer,
        'best': best,
        'diff': [(best, False)] if choice else diff_answer(best, user_answer),
        'others': [a for a in accepted if a != best],
        'spoken': spoken_text(question, best),
    }


def shuffled_options(question, seed):
    """Options in random order that stays the same when the page is reloaded."""
    options = list(question.get('options', []))
    random.Random(str(seed)).shuffle(options)
    return options


# Spaced repetition. Missed questions and words come back after 1, 3 and 7 days,
# then after 14, 30 and 60 days.
# Entries are keyed by the text itself, so adding content does not mix them up.
REVIEW_DAYS = [1, 3, 7, 14, 30, 60]
FIRST_KNOWN_STEP = 2  # a flashcard known at first sight starts from 7 days


def today():
    return date.today()


def question_key(topic_id, question):
    return f"q/{topic_id}/{question['question']}"


def word_key(deck_id, word):
    return f"w/{deck_id}/{word['fi']}"


def record_review(progress, key, right, first_step=None):
    """Update the schedule after an answer.

    A wrong answer always starts the schedule again. A right answer moves an
    item forward only when it is due, so practising twice a day does not count
    twice. first_step is the step for an item that was right the first time.
    """
    items = progress.setdefault('review', {})
    entry = items.get(key)
    if not right:
        step = 0
    elif entry is None:
        step = first_step
    elif entry['due'] <= today().isoformat():
        step = entry['step'] + 1
    else:
        return
    if step is None:
        return
    if step >= len(REVIEW_DAYS):
        del items[key]
        return
    due = today() + timedelta(days=REVIEW_DAYS[step])
    items[key] = {'step': step, 'due': due.isoformat()}


def find_review_item(key):
    """Return the question or word of a schedule key, or None if it is gone."""
    kind, source_id, text = key.split('/', 2)
    path = (QUESTIONS_DIR if kind == 'q' else VOCAB_DIR) / f'{source_id}.json'
    if not path.is_file():
        return None
    source = json.loads(path.read_text(encoding='utf-8'))
    items, field = (source['questions'], 'question') if kind == 'q' else (source['words'], 'fi')
    for i, item in enumerate(items):
        if item[field] == text:
            return {'key': key, 'kind': kind, 'source_id': source_id, 'index': i,
                    'title': source['title'], 'item': item}
    return None


def due_reviews(progress):
    """Items to review today, oldest first and otherwise mixed."""
    due = [(entry['due'], zlib.crc32(key.encode()), key)
           for key, entry in progress.get('review', {}).items()
           if entry['due'] <= today().isoformat()]
    return [item for item in (find_review_item(key) for _, _, key in sorted(due)) if item]


def next_review_day(progress):
    """The next day with something to review, in Finnish, or None."""
    days = [e['due'] for e in progress.get('review', {}).values() if e['due'] > today().isoformat()]
    if not days:
        return None
    day = date.fromisoformat(min(days))
    return 'huomenna' if day == today() + timedelta(days=1) else f'{day.day}.{day.month}.'


def topic_index(topic_id):
    return [t['id'] for t in list_topics()].index(topic_id)


def new_quiz(topic_id, **extra):
    return {'topic_id': topic_id, 'index': 0, 'answers': [],
            'seed': random.randrange(1, 10 ** 6), **extra}


def quiz_indices(topic, qz):
    """Question indices of the running quiz in the order they are asked."""
    indices = [i for i in qz.get('only', range(len(topic['questions'])))
               if i < len(topic['questions'])]
    if 'seed' in qz:
        random.Random(qz['seed']).shuffle(indices)
    return indices


def quiz_questions(topic, qz):
    """Questions of the running quiz: the whole topic, or only the missed ones."""
    return [topic['questions'][i] for i in quiz_indices(topic, qz)]


def running_quiz():
    """Return the unfinished full quiz of this session, or None.

    A short round keeps the full quiz it interrupted under 'paused'.
    """
    qz = session.get('quiz', {})
    if 'only' in qz:
        qz = qz.get('paused') or {}
    if not qz.get('answers'):
        return None
    path = QUESTIONS_DIR / f"{qz['topic_id']}.json"
    if not path.is_file() or qz['index'] >= len(load_topic(qz['topic_id'])['questions']):
        return None
    return qz


def topics_with_progress():
    topics = list_topics()
    progress = load_progress()
    for t in topics:
        tp = progress.get(t['id'], {})
        t['completed'] = tp.get('completed', 0)
        t['score'] = tp.get('score', 0)
        t['done'] = tp.get('completed', 0) >= t['total']
        t['read'] = f"grammar_{t['id']}" in progress
    return topics


@app.route('/')
def index():
    topics = topics_with_progress()
    progress = load_progress()
    # Suggest the running quiz, then the first unfinished topic, or the
    # weakest one when all are done.
    running = running_quiz()
    unfinished = [t for t in topics if not t['done']]
    if running:
        next_topic = next(t for t in topics if t['id'] == running['topic_id'])
    elif unfinished:
        next_topic = unfinished[0]
    else:
        next_topic = min(topics, key=lambda t: t['score'] / t['total'])
    return render_template('index.html', topics=topics, next_topic=next_topic, running=running,
        stories=list_stories(), due=len(due_reviews(progress)), next_review=next_review_day(progress))


@app.route('/grammar')
def grammar():
    return render_template('grammar.html', topics=topics_with_progress(), stories=list_stories())


@app.route('/grammar/<topic_id>')
def topic_lesson(topic_id):
    topic = load_topic(topic_id)
    topics = topics_with_progress()
    position = [t['id'] for t in topics].index(topic_id)
    running = running_quiz()
    return render_template('lesson.html', topic=topic, tile_index=position,
        status=topics[position],
        next_lesson=topics[position + 1] if position + 1 < len(topics) else None,
        running=running if running and running['topic_id'] == topic_id else None)


@app.route('/grammar/<topic_id>/done', methods=['POST'])
def finish_lesson(topic_id):
    """Mark the lesson as read and go where the reader chose."""
    load_topic(topic_id)
    progress = load_progress()
    progress[f'grammar_{topic_id}'] = {'read': today().isoformat()}
    save_progress(progress)

    choice = request.form.get('next')
    if choice == 'quiz':
        return redirect(url_for('start_topic', topic_id=topic_id))
    if choice == 'lesson':
        ids = [t['id'] for t in list_topics()]
        following = ids[ids.index(topic_id) + 1:]
        if following:
            return redirect(url_for('topic_lesson', topic_id=following[0]))
    return redirect(url_for('grammar'))


@app.route('/story')
def stories():
    return render_template('stories.html', stories=list_stories())


@app.route('/story/<story_id>')
def story(story_id):
    current = load_story(story_id)
    every = list_stories()
    position = [s['id'] for s in every].index(story_id)
    return render_template('story.html', story=current,
        following=every[position + 1] if position + 1 < len(every) else None)


@app.route('/dialogue')
def dialogues():
    return render_template('dialogues.html', dialogues=list_dialogues())


@app.route('/dialogue/<dialogue_id>')
def dialogue(dialogue_id):
    current = load_dialogue(dialogue_id)
    following = [d for d in list_dialogues() if d['id'] > dialogue_id]
    return render_template('dialogue.html', dialogue=current, following=following[0] if following else None)


@app.route('/listen')
def listening():
    return render_template('listening.html', sets=listening_sets())


@app.route('/listen/<set_id>')
def listening_round(set_id):
    current = next((s for s in listening_sets() if s['id'] == set_id), None)
    if not current:
        abort(404)
    return render_template('listening_round.html', current=current)


@app.route('/topic/<topic_id>')
def old_topic_link(topic_id):
    return redirect(url_for('topic_lesson', topic_id=topic_id))


@app.route('/topic/<topic_id>/start')
def start_topic(topic_id):
    """Start the quiz or a short round, or continue it if it is unfinished."""
    topic = load_topic(topic_id)
    running = running_quiz()
    restart = 'restart' in request.args
    if 'short' in request.args:
        qz = session.get('quiz', {})
        unfinished = (qz.get('short') and qz['topic_id'] == topic_id
                      and qz['index'] < len(quiz_indices(topic, qz)))
        if restart or not unfinished:
            total = len(topic['questions'])
            session['quiz'] = new_quiz(topic_id, short=True, paused=running,
                                       only=random.sample(range(total), min(SHORT_ROUND, total)))
    elif running and running['topic_id'] == topic_id and not restart:
        session['quiz'] = running
    else:
        session['quiz'] = new_quiz(topic_id)
    return redirect(url_for('quiz', topic_id=topic_id))


@app.route('/topic/<topic_id>/retry', methods=['POST'])
def retry_topic(topic_id):
    """Start a practice round with the questions missed in the last round."""
    topic = load_topic(topic_id)
    qz = session.get('quiz', {})
    if qz.get('topic_id') != topic_id:
        return redirect(url_for('topic_lesson', topic_id=topic_id))

    missed = [i for i, a in zip(quiz_indices(topic, qz), qz['answers'])
              if check_answer(topic['questions'][i], a) == 'wrong']
    if not missed:
        return redirect(url_for('topic_lesson', topic_id=topic_id))
    session['quiz'] = new_quiz(topic_id, only=missed,
                               **{key: qz[key] for key in ('short', 'paused') if key in qz})
    return redirect(url_for('quiz', topic_id=topic_id))


@app.route('/quiz/<topic_id>', methods=['GET', 'POST'])
def quiz(topic_id):
    topic = load_topic(topic_id)
    qz = session.get('quiz', {})

    if qz.get('topic_id') != topic_id:
        return redirect(url_for('start_topic', topic_id=topic_id))

    questions = quiz_questions(topic, qz)
    idx = qz['index']
    if idx >= len(questions):
        return redirect(url_for('complete', topic_id=topic_id))

    question = questions[idx]
    answers = qz['answers']

    if request.method == 'POST':
        # Only the first answer to the current question counts, so a resubmit
        # or a form from an earlier question changes nothing.
        if len(answers) == idx and request.form.get('idx') == str(idx):
            skipped = 'skip' in request.form
            answer = '' if skipped else request.form.get('answer', '').strip()
            answers.append(answer)
            session.modified = True
            progress = load_progress()
            record_review(progress, question_key(topic_id, question),
                          check_answer(question, answer) != 'wrong')
            save_progress(progress)
        return redirect(url_for('quiz', topic_id=topic_id))

    context = {
        'topic': topic, 'question': question, 'idx': idx, 'total': len(questions),
        'short': 'short' in qz,
        'results': [check_answer(q, a) for q, a in zip(questions, answers)],
        'options': shuffled_options(question, f"{qz.get('seed')}-{idx}"),
    }
    if len(answers) > idx:
        context.update(answer_feedback(question, answers[idx]))
    return render_template('quiz.html', **context)


@app.route('/next/<topic_id>')
def next_question(topic_id):
    qz = session.get('quiz', {})
    # Advance only past an answered question, so a reload cannot skip one.
    if qz.get('topic_id') == topic_id and len(qz['answers']) > qz['index']:
        qz['index'] += 1
        session.modified = True
    return redirect(url_for('quiz', topic_id=topic_id))


@app.route('/complete/<topic_id>')
def complete(topic_id):
    topic = load_topic(topic_id)
    qz = session.get('quiz', {})
    questions = quiz_questions(topic, qz)
    total = len(questions)

    if qz.get('topic_id') != topic_id or qz['index'] < total:
        return redirect(url_for('quiz', topic_id=topic_id))

    answers = [{
        'q': q['question'],
        'user': a,
        'result': check_answer(q, a),
        'best': best_answer(q, a),
        'explanation': q.get('explanation', ''),
    } for q, a in zip(questions, qz['answers'])]

    score = sum(a['result'] != 'wrong' for a in answers)
    best = score

    # A short round or a round of missed questions does not change the saved result.
    practice = 'only' in qz
    progress = load_progress()
    if not practice:
        best = max(score, min(progress.get(topic_id, {}).get('score', 0), total))
        progress[topic_id] = {
            'completed': total,
            'score': best,
            'total': total,
            'last_played': today().isoformat(),
        }
        save_progress(progress)

    return render_template('complete.html',
        topic=topic, tile_index=topic_index(topic_id), practice=practice,
        short='short' in qz, done=progress.get(topic_id, {}).get('completed', 0) >= len(topic['questions']),
        score=score, best=best, total=total, answers=answers)


@app.route('/review', methods=['GET', 'POST'])
def review():
    """Daily review: one due question or word at a time."""
    progress = load_progress()
    due = due_reviews(progress)

    if request.method == 'POST':
        # A resubmitted form is ignored, because the item is no longer due.
        current = next((d for d in due if d['key'] == request.form.get('key')), None)
        if current and current['kind'] == 'w':
            right = request.form.get('known') == '1'
            record_review(progress, current['key'], right)
            set_word_known(progress, current['source_id'], current['index'], right)
            save_progress(progress)
        elif current:
            answer = '' if 'skip' in request.form else request.form.get('answer', '').strip()
            record_review(progress, current['key'], check_answer(current['item'], answer) != 'wrong')
            save_progress(progress)
            session['reviewed'] = {'key': current['key'], 'answer': answer}
        return redirect(url_for('review'))

    reviewed = session.get('reviewed')
    answered = find_review_item(reviewed['key']) if reviewed else None
    current = answered or (due[0] if due else None)
    context = {'current': current, 'left': len(due), 'next_review': next_review_day(progress)}
    if current and current['kind'] == 'q':
        context.update(question=current['item'],
                       options=shuffled_options(current['item'], f"{today()}{current['key']}"))
    if answered:
        context.update(answer_feedback(current['item'], reviewed['answer']))
    return render_template('review.html', **context)


@app.route('/review/next')
def next_review():
    session.pop('reviewed', None)
    return redirect(url_for('review'))


def list_decks():
    decks = []
    for f in sorted(VOCAB_DIR.glob('*.json')):
        data = json.loads(f.read_text(encoding='utf-8'))
        decks.append({
            'id': f.stem,
            'title': data['title'],
            'subtitle': data['subtitle'],
            'icon': data.get('icon', '📚'),
            'group': data['group'],
            'total': len(data['words']),
        })
    return decks


def load_deck(deck_id):
    return load_json_or_404(VOCAB_DIR / f'{deck_id}.json')


@app.route('/flashcards')
def flashcards():
    decks = list_decks()
    progress = load_progress()
    for d in decks:
        dp = progress.get(f'flash_{d["id"]}', {})
        d['known'] = dp.get('known', 0)
        d['pct'] = round(dp.get('known', 0) / d['total'] * 100) if d['total'] else 0
    groups = []
    for title in dict.fromkeys(d['group'] for d in decks):
        members = [d for d in decks if d['group'] == title]
        known, total = sum(d['known'] for d in members), sum(d['total'] for d in members)
        groups.append({'title': title, 'decks': members, 'known': known, 'total': total,
                       'open': 0 < known < total})
    if not any(g['open'] for g in groups):
        groups[0]['open'] = True
    return render_template('flashcards.html', groups=groups)


@app.route('/flashcards/<deck_id>')
def flashcard_study(deck_id):
    deck = load_deck(deck_id)
    progress = load_progress()
    dp = progress.get(f'flash_{deck_id}', {})
    known_indices = set(dp.get('known_indices', []))
    return render_template('flashcard_study.html', deck=deck, deck_id=deck_id, known_indices=known_indices)


def set_word_known(progress, deck_id, idx, known):
    entry = progress.setdefault(f'flash_{deck_id}', {})
    indices = set(entry.get('known_indices', []))
    if known:
        indices.add(idx)
    else:
        indices.discard(idx)
    entry['known_indices'] = sorted(indices)
    entry['known'] = len(indices)


@app.route('/flashcards/<deck_id>/mark', methods=['POST'])
def flashcard_mark(deck_id):
    words = load_deck(deck_id)['words']
    idx = request.form.get('idx', type=int)
    if idx is None or not 0 <= idx < len(words):
        abort(400)
    known = request.form.get('known') == '1'
    progress = load_progress()
    set_word_known(progress, deck_id, idx, known)
    # A word known at first sight is checked once more after the longest interval.
    record_review(progress, word_key(deck_id, words[idx]), known, first_step=FIRST_KNOWN_STEP)
    save_progress(progress)
    return ('', 204)


@app.route('/flashcards/<deck_id>/reset', methods=['POST'])
def flashcard_reset(deck_id):
    load_deck(deck_id)
    progress = load_progress()
    progress.pop(f'flash_{deck_id}', None)
    progress['review'] = {k: v for k, v in progress.get('review', {}).items()
                          if not k.startswith(f'w/{deck_id}/')}
    save_progress(progress)
    return redirect(url_for('flashcard_study', deck_id=deck_id))


if __name__ == '__main__':
    app.run(debug=False, port=8080, host='127.0.0.1')
