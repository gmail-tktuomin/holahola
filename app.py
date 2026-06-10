from flask import Flask, render_template, request, redirect, url_for, session
import json
from pathlib import Path
from datetime import date

app = Flask(__name__)
app.secret_key = 'hablamos-espanja-2024'

QUESTIONS_DIR = Path('questions')
PROGRESS_FILE = Path('progress.json')


def load_progress():
    if PROGRESS_FILE.exists():
        return json.loads(PROGRESS_FILE.read_text(encoding='utf-8'))
    return {}


def save_progress(progress):
    PROGRESS_FILE.write_text(json.dumps(progress, ensure_ascii=False, indent=2), encoding='utf-8')


def load_topic(topic_id):
    data = json.loads((QUESTIONS_DIR / f'{topic_id}.json').read_text(encoding='utf-8'))
    data['id'] = topic_id
    return data


def list_topics():
    topics = []
    for f in sorted(QUESTIONS_DIR.glob('*.json')):
        data = json.loads(f.read_text(encoding='utf-8'))
        topics.append({
            'id': f.stem,
            'title': data['title'],
            'subtitle': data['subtitle'],
            'level': data.get('level', 'B1'),
            'total': len(data['questions']),
        })
    return topics


def normalize(s):
    return ' '.join(s.strip().lower().split())


def check_answer(question, user_answer):
    ua = normalize(user_answer)
    correct = question['answer']
    if isinstance(correct, list):
        return ua in [normalize(a) for a in correct]
    return ua == normalize(correct)


@app.route('/')
def index():
    topics = list_topics()
    progress = load_progress()
    for t in topics:
        tp = progress.get(t['id'], {})
        t['completed'] = tp.get('completed', 0)
        t['score'] = tp.get('score', 0)
        t['pct'] = round(tp.get('completed', 0) / t['total'] * 100) if t['total'] else 0
        t['done'] = tp.get('completed', 0) >= t['total']
    return render_template('index.html', topics=topics)


@app.route('/topic/<topic_id>')
def topic_lesson(topic_id):
    topic = load_topic(topic_id)
    progress = load_progress()
    tp = progress.get(topic_id, {})
    return render_template('lesson.html', topic=topic, prev_score=tp.get('score'), prev_total=tp.get('total'))


@app.route('/topic/<topic_id>/start')
def start_topic(topic_id):
    session['quiz'] = {'topic_id': topic_id, 'index': 0, 'score': 0, 'answers': []}
    return redirect(url_for('quiz', topic_id=topic_id))


@app.route('/quiz/<topic_id>', methods=['GET', 'POST'])
def quiz(topic_id):
    topic = load_topic(topic_id)
    questions = topic['questions']
    qz = session.get('quiz', {})

    if qz.get('topic_id') != topic_id:
        return redirect(url_for('topic_lesson', topic_id=topic_id))

    idx = qz.get('index', 0)
    if idx >= len(questions):
        return redirect(url_for('complete', topic_id=topic_id))

    question = questions[idx]

    if request.method == 'POST':
        user_answer = request.form.get('answer', '').strip()
        correct = check_answer(question, user_answer)
        if correct:
            qz['score'] = qz.get('score', 0) + 1
        qz['answers'].append({
            'q': question['question'],
            'user': user_answer,
            'correct': correct,
            'answer': question['answer'],
            'explanation': question.get('explanation', ''),
        })
        session['quiz'] = qz
        session.modified = True
        return render_template('feedback.html',
            topic=topic, question=question,
            user_answer=user_answer, correct=correct,
            idx=idx, total=len(questions), score=qz['score'])

    return render_template('quiz.html',
        topic=topic, question=question,
        idx=idx, total=len(questions), score=qz.get('score', 0))


@app.route('/next/<topic_id>')
def next_question(topic_id):
    qz = session.get('quiz', {})
    qz['index'] = qz.get('index', 0) + 1
    session['quiz'] = qz
    session.modified = True
    return redirect(url_for('quiz', topic_id=topic_id))


@app.route('/complete/<topic_id>')
def complete(topic_id):
    topic = load_topic(topic_id)
    qz = session.get('quiz', {})
    score = qz.get('score', 0)
    total = len(topic['questions'])
    answers = qz.get('answers', [])

    progress = load_progress()
    progress[topic_id] = {
        'completed': total,
        'score': score,
        'total': total,
        'last_played': date.today().isoformat(),
    }
    save_progress(progress)

    return render_template('complete.html',
        topic=topic, score=score, total=total, answers=answers)


if __name__ == '__main__':
    app.run(debug=True, port=8080, host='0.0.0.0')
