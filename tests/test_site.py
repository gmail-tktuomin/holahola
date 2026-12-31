"""Checks that the browser version in site/ agrees with the Python version."""
import json
import random
import re
import shutil
import subprocess
import unittest
from datetime import date, timedelta
from pathlib import Path
from unittest import mock

import app as holahola
import make_audio
import update_index

SITE = Path('site')


def run_js(calls):
    result = subprocess.run(['node', 'tests/logic_runner.js'], input=json.dumps(calls),
                            capture_output=True, text=True, encoding='utf-8', check=True)
    return json.loads(result.stdout)


def misspell(rng, answer):
    """Return the answer with a few random slips."""
    letters = list(answer)
    for _ in range(rng.choice((1, 1, 1, 2, 3))):
        i = rng.randrange(len(letters)) if letters else 0
        action = rng.randrange(5)
        if action == 0:
            letters[i:i + 1] = []
        elif action == 1:
            letters.insert(i, rng.choice('aeiosnrlt '))
        elif action == 2:
            letters[i:i + 1] = rng.choice('aeiosnrltáéíó')
        elif action == 3:
            letters[i:i + 2] = reversed(letters[i:i + 2])
        else:
            words = ''.join(letters).split(' ')
            words.pop(rng.randrange(len(words)))
            letters = list(' '.join(words))
    return ''.join(letters)


class SiteFilesTest(unittest.TestCase):
    def test_index_is_up_to_date(self):
        saved = json.loads((SITE / 'content.json').read_text(encoding='utf-8'))
        self.assertEqual(saved, update_index.content_index(), 'run python update_index.py')

        files = {p.name: json.loads(p.read_text(encoding='utf-8')) for p in (SITE / 'listening').iterdir()
                 if p.name != '.DS_Store'}
        self.assertEqual(files, update_index.listening_files(), 'run python update_index.py')

    def test_listening_texts_have_a_recording(self):
        recorded = make_audio.clips()
        for item in holahola.listening_sets():
            self.assertGreater(len(item['items']), 100)
            for text in item['items']:
                self.assertIn(make_audio.file_name(text['es']), recorded, text)

    def test_page_refers_to_existing_files(self):
        html = (SITE / 'index.html').read_text(encoding='utf-8')
        files = re.findall(r'(?:src|href)="(static/[^"]+)"', html)
        self.assertGreater(len(files), 5)
        for name in files:
            self.assertTrue((SITE / name).is_file(), name)

    def test_nothing_else_is_loaded_from_other_sites(self):
        analytics = 'https://static.cloudflareinsights.com/beacon.min.js'
        pages = [SITE / 'index.html', SITE / 'static/style.css', Path('templates/base.html')]
        for page in pages:
            text = page.read_text(encoding='utf-8')
            if page.name == 'index.html':
                self.assertEqual(text.count(analytics), 1)
                text = text.replace(analytics, '')
            self.assertEqual(re.findall(r'<(?:link|script|img)[^>]*https?://|url\("?https?://', text), [], page)

    def test_every_text_has_a_recording(self):
        saved = {path.name for path in make_audio.AUDIO_DIR.iterdir() if path.name != '.DS_Store'}
        self.assertEqual(saved, set(make_audio.clips()), 'run make_audio.py')

    def test_only_public_files_are_published(self):
        kinds = {p.suffix for p in SITE.rglob('*') if p.is_file()
                 and p.name not in ('_headers', '.DS_Store')}
        self.assertEqual(kinds, {'.html', '.css', '.js', '.json', '.svg', '.woff2', '.txt', '.m4a'})
        self.assertEqual(list(SITE.rglob('progress*')), [])


@unittest.skipUnless(shutil.which('node'), 'needs Node.js')
class SameLogicTest(unittest.TestCase):
    """The grading and review rules exist in Python and in JavaScript."""

    def setUp(self):
        self.questions = [q for t in holahola.list_topics()
                          for q in holahola.load_topic(t['id'])['questions']]

    def compare(self, name, python_function, arguments):
        results = run_js([[name, *args] for args in arguments])
        for args, result in zip(arguments, results):
            self.assertEqual(result, python_function(*args), (name, args))

    def test_grading(self):
        rng = random.Random(1)
        cases = []
        for question in self.questions:
            accepted = question['answer']
            for answer in accepted if isinstance(accepted, list) else [accepted]:
                cases += [(question, answer), (question, answer.upper()), (question, '')]
                cases += [(question, misspell(rng, answer)) for _ in range(20)]
        results = {holahola.check_answer(*case) for case in cases}
        self.assertEqual(results, {'correct', 'accent', 'typo', 'wrong'})
        self.compare('checkAnswer', holahola.check_answer, cases)
        self.compare('bestAnswer', holahola.best_answer, cases)

    def test_audio_file_names(self):
        texts = make_audio.spoken_texts()
        self.compare('clean', make_audio.clean, [(text,) for text in texts])
        self.compare('fileName', make_audio.file_name, [(text,) for text in texts])

    def test_spoken_text(self):
        self.compare('spokenText', holahola.spoken_text,
                     [(q, holahola.best_answer(q, '')) for q in self.questions])

    def test_highlighted_parts_form_the_answer(self):
        rng = random.Random(2)
        cases = [(a, misspell(rng, a)) for a in (holahola.best_answer(q, '') for q in self.questions)]
        for (answer, _), parts in zip(cases, run_js([['diffAnswer', *case] for case in cases])):
            self.assertEqual(''.join(text for text, _ in parts), answer)
        self.assertEqual(run_js([['diffAnswer', 'he visto', 'ha visto']]),
                         [[['h', False], ['e', True], [' visto', False]]])

    def test_review_schedule(self):
        rng = random.Random(3)
        progress, day = {}, date(2026, 12, 20)
        for _ in range(150):
            day += timedelta(days=rng.choice((0, 0, 1, 2, 5, 20)))
            key = f"w/deck/{rng.randrange(6)}"
            right, first_step = rng.random() < 0.7, rng.choice((None, holahola.FIRST_KNOWN_STEP))
            before = json.loads(json.dumps(progress))
            with mock.patch.object(holahola, 'today', lambda: day):
                holahola.record_review(progress, key, right, first_step)
                next_day = holahola.next_review_day(progress)
            after, js_next = run_js([
                ['recordReview', before, key, right, day.isoformat(), first_step],
                ['nextReviewDay', progress, day.isoformat()],
            ])
            self.assertEqual(after, progress)
            self.assertEqual(js_next, next_day)


if __name__ == '__main__':
    unittest.main()
