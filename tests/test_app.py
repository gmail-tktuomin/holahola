"""Tests for grading, spaced repetition and the page flow."""
import tempfile
import unittest
from datetime import date, timedelta
from pathlib import Path
from unittest import mock

import app as holahola

DAY = date(2026, 12, 28)


def fill_blank(*answers):
    return {'type': 'fill_blank', 'question': '___', 'answer': list(answers)}


class GradingTest(unittest.TestCase):
    def check(self, target, cases):
        for typed, expected in cases.items():
            with self.subTest(target=target, typed=typed):
                self.assertEqual(holahola.check_answer(fill_blank(target), typed), expected)

    def test_case_punctuation_and_spaces_are_ignored(self):
        self.check('¿Has vuelto', {'has vuelto': 'correct', ' HAS  VUELTO? ': 'correct'})

    def test_accents_do_not_cost_a_point(self):
        self.check('habló', {'hablo': 'accent'})
        self.check('mañana', {'manana': 'accent'})

    def test_typos_do_not_cost_a_point(self):
        self.check('trabajamos', {'trabjamos': 'typo', 'trabajammos': 'typo', 'trabajamso': 'typo'})
        self.check('reserva', {'reserba': 'typo', 'reserla': 'wrong'})
        self.check('no hay ningún restaurante por aquí que esté abierto', {
            'no hay ningun restuarante por aqui que este abierto': 'typo',
            'no hay ningún restarante por aquí qeu esté abierto': 'typo',
            'nohay ningún restaurante por aquí que esté abierto': 'typo',
        })

    def test_missing_article_is_accepted_in_a_long_answer(self):
        self.check('si hablara mejor el español, buscaría trabajo en barcelona', {
            'si hablara mejor español, buscaría trabajo en barcelona': 'typo'})

    def test_wrong_form_is_wrong_in_short_answers(self):
        self.check('hablo', {'habla': 'wrong', 'hablas': 'wrong'})
        self.check('pido', {'pedo': 'wrong'})

    def test_wrong_form_is_wrong_in_long_answers(self):
        self.check('he estudiado', {'ha estudiado': 'wrong', 'he estudiada': 'wrong'})
        self.check('no creo que venga a la fiesta', {
            'no creo que vengo a la fiesta': 'wrong',
            'creo que venga a la fiesta': 'wrong',
            'no creo que venga a el fiesta': 'wrong',
        })
        self.check('aunque tuviera dinero, no compraría esa casa', {
            'aunque tuviera dinero, no compraré esa casa': 'wrong',
            'aunque tuviera dinero, compraría esa casa': 'wrong',
        })

    def test_empty_answer_is_wrong(self):
        self.check('vivo', {'': 'wrong'})

    def test_multiple_choice_must_match_exactly(self):
        question = {'type': 'multiple_choice', 'question': '___', 'answer': 'cantó'}
        self.assertEqual(holahola.check_answer(question, 'cantó'), 'correct')
        self.assertEqual(holahola.check_answer(question, 'canto'), 'wrong')


class AppTestCase(unittest.TestCase):
    """Runs the app with an empty progress file and a clock that can be moved."""

    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.day = DAY
        for name, value in (('PROGRESS_FILE', Path(folder.name) / 'progress.json'),
                            ('today', lambda: self.day)):
            patcher = mock.patch.object(holahola, name, value)
            patcher.start()
            self.addCleanup(patcher.stop)
        self.client = holahola.app.test_client()

    def page(self, url, status=200):
        response = self.client.get(url, follow_redirects=True)
        self.assertEqual(response.status_code, status, url)
        return response.get_data(as_text=True)

    def schedule(self):
        return holahola.load_progress().get('review', {})

    def quiz_state(self):
        with self.client.session_transaction() as session:
            return dict(session['quiz'])

    def play(self, topic_id, wrong=()):
        """Answer the running quiz; wrong holds the question indices to miss."""
        topic = holahola.load_topic(topic_id)
        self.page(f'/topic/{topic_id}/start')
        for position, i in enumerate(holahola.quiz_indices(topic, self.quiz_state())):
            question = topic['questions'][i]
            answer = question['answer']
            answer = answer[0] if isinstance(answer, list) else answer
            data = {'idx': position, 'answer': 'xx' if i in wrong else answer}
            html = self.client.post(f'/quiz/{topic_id}', data=data,
                                    follow_redirects=True).get_data(as_text=True)
            self.assertIn('data-say=', html)
            self.client.get(f'/next/{topic_id}')
        return self.page(f'/complete/{topic_id}')


class PageTest(AppTestCase):
    def test_all_pages_open(self):
        for url in ('/', '/grammar', '/flashcards', '/review', '/dialogue', '/listen', '/story'):
            self.page(url)
        for topic in holahola.list_topics():
            self.assertIn('Aloitetaanko kysely?', self.page(f"/grammar/{topic['id']}"))
        for deck in holahola.list_decks():
            self.page(f"/flashcards/{deck['id']}")
        for story in holahola.list_stories():
            page = self.page(f"/story/{story['id']}")
            self.assertIn(story['title'], page)
            self.assertEqual(page.count('Koko tekstin suomennos'), 1)
        for dialogue in holahola.list_dialogues():
            self.assertIn(dialogue['title'], self.page(f"/dialogue/{dialogue['id']}"))
        for item in holahola.listening_sets():
            self.assertIn('startListening', self.page(f"/listen/{item['id']}"))

    def test_unknown_ids_give_404(self):
        for url in ('/grammar/x', '/topic/x/start', '/quiz/x', '/complete/x', '/flashcards/x', '/story/x', '/dialogue/x', '/listen/x'):
            self.page(url, status=404)


class QuizTest(AppTestCase):
    def test_every_topic_can_be_completed(self):
        for topic in holahola.list_topics():
            with self.subTest(topic=topic['id']):
                self.assertIn(f"{topic['total']}/{topic['total']}", self.play(topic['id']))
                # Browsers drop cookies over 4 KB, which would lose the quiz.
                self.assertLess(len(self.client.get_cookie('session').value), 4000)
        self.assertEqual(self.schedule(), {})

    def test_order_changes_between_quizzes_but_not_on_reload(self):
        topic = holahola.load_topic('07_por_para')
        orders = [holahola.quiz_indices(topic, holahola.new_quiz('07_por_para')) for _ in range(5)]
        self.assertGreater(len({tuple(o) for o in orders}), 1)
        for order in orders:
            self.assertEqual(sorted(order), list(range(len(topic['questions']))))
        self.assertEqual(self.page('/topic/07_por_para/start'), self.page('/quiz/07_por_para'))

    def test_resubmitted_answer_counts_once(self):
        self.page('/topic/07_por_para/start')
        for answer in ('por', 'para', 'por'):
            self.client.post('/quiz/07_por_para', data={'idx': 0, 'answer': answer})
        self.assertEqual(self.quiz_state()['answers'], ['por'])

    def test_retry_asks_only_the_missed_questions(self):
        self.assertIn('Harjoittele virheet', self.play('07_por_para', wrong={2, 5}))
        self.client.post('/topic/07_por_para/retry')
        self.assertEqual(sorted(self.quiz_state()['only']), [2, 5])
        self.assertEqual(len(self.schedule()), 2)

    def answer(self, topic_id, count, answer='xx'):
        for _ in range(count):
            idx = self.quiz_state()['index']
            self.client.post(f'/quiz/{topic_id}', data={'idx': idx, 'answer': answer})
            self.client.get(f'/next/{topic_id}')

    def test_short_round_asks_a_few_questions_and_keeps_the_result(self):
        self.play('07_por_para')
        self.page('/topic/07_por_para/start?short=1')
        state = self.quiz_state()
        self.assertEqual(len(set(state['only'])), holahola.SHORT_ROUND)
        self.answer('07_por_para', holahola.SHORT_ROUND)
        html = self.page('/complete/07_por_para')
        self.assertIn('Kierros valmis', html)
        self.assertIn(f'0/{holahola.SHORT_ROUND}', html)
        self.assertEqual(holahola.load_progress()['07_por_para']['score'], 25)
        self.assertEqual(len(self.schedule()), holahola.SHORT_ROUND)
        self.client.post('/topic/07_por_para/retry')
        self.assertTrue(self.quiz_state()['short'])

    def test_short_round_does_not_lose_the_unfinished_quiz(self):
        self.page('/topic/07_por_para/start')
        self.answer('07_por_para', 3)
        before = self.quiz_state()
        for topic_id in ('08_ser_estar', '07_por_para'):
            topic_id = next(t['id'] for t in holahola.list_topics() if t['id'].startswith(topic_id[:2]))
            self.page(f'/topic/{topic_id}/start?short=1')
            self.answer(topic_id, 2)
            position = self.quiz_state()['index']
            self.page(f'/topic/{topic_id}/start?short=1')  # continues the round
            self.assertEqual(self.quiz_state()['index'], position)
        self.assertIn('Jatka kyselyä', self.page('/'))
        self.page('/topic/07_por_para/start')
        self.assertEqual(self.quiz_state(), before)

    def test_quiz_and_short_round_fit_in_the_cookie(self):
        # Browsers drop cookies over 4 KB, which would lose both.
        for topic in holahola.list_topics():
            with self.subTest(topic=topic['id']), self.client.session_transaction() as session:
                questions = holahola.load_topic(topic['id'])['questions']
                answers = [holahola.best_answer(q, '') for q in questions]
                full = {**holahola.new_quiz(topic['id']), 'answers': answers}
                longest = sorted(answers, key=len)[-holahola.SHORT_ROUND:]
                session['quiz'] = {**holahola.new_quiz(topic['id'], short=True, paused=full,
                                                       only=list(range(holahola.SHORT_ROUND))), 'answers': longest}
            self.assertLess(len(self.client.get_cookie('session').value), 4000)

    def test_best_score_is_kept(self):
        self.play('07_por_para')
        self.play('07_por_para', wrong={0})
        self.assertEqual(holahola.load_progress()['07_por_para']['score'], 25)


class ReviewTest(AppTestCase):
    def answer_due_question(self, answer):
        key = holahola.due_reviews(holahola.load_progress())[0]['key']
        data = {'key': key, 'answer': answer}
        self.client.post('/review', data=data)
        self.client.post('/review', data=data)  # a double click changes nothing
        self.page('/review')
        self.client.get('/review/next')

    def test_missed_question_returns_after_longer_and_longer_intervals(self):
        self.play('07_por_para', wrong={0})  # "Gracias ___ tu ayuda."
        self.assertIn('Ei kerrattavaa tänään', self.page('/review'))
        for days in (1, 3, 7, 14, 30, 60):
            self.day += timedelta(days=days - 1)
            self.assertEqual(holahola.due_reviews(holahola.load_progress()), [])
            self.day += timedelta(days=1)
            self.assertIn('1 kerrattava tänään', self.page('/'))
            self.assertIn('Gracias ___ tu ayuda.', self.page('/review'))
            self.answer_due_question('por')
        self.assertEqual(self.schedule(), {})

    def test_wrong_answer_starts_the_schedule_again(self):
        self.play('07_por_para', wrong={0})
        self.day += timedelta(days=1)
        self.answer_due_question('por')
        self.day += timedelta(days=3)
        self.answer_due_question('para')
        tomorrow = (self.day + timedelta(days=1)).isoformat()
        self.assertEqual(list(self.schedule().values()), [{'step': 0, 'due': tomorrow}])

    def test_practising_the_same_day_does_not_move_the_schedule(self):
        self.play('07_por_para', wrong={0})
        before = self.schedule()
        self.play('07_por_para')
        self.assertEqual(self.schedule(), before)

    def test_word_review(self):
        mark = '/flashcards/02_ruoka/mark'
        self.client.post(mark, data={'idx': 0, 'known': '0'})  # leipä
        self.client.post(mark, data={'idx': 1, 'known': '1'})  # liha
        self.assertEqual(self.schedule(), {
            'w/02_ruoka/leipä': {'step': 0, 'due': '2026-12-29'},
            'w/02_ruoka/liha': {'step': 2, 'due': '2027-01-04'},
        })
        self.day += timedelta(days=1)
        self.assertIn('el pan', self.page('/review'))
        self.client.post('/review', data={'key': 'w/02_ruoka/leipä', 'known': '1'})
        self.assertEqual(self.schedule()['w/02_ruoka/leipä']['step'], 1)
        self.assertEqual(holahola.load_progress()['flash_02_ruoka']['known_indices'], [0, 1])

        self.day = date(2027, 1, 4)
        self.client.post('/review', data={'key': 'w/02_ruoka/liha', 'known': '0'})
        self.assertEqual(holahola.load_progress()['flash_02_ruoka']['known_indices'], [0])

    def test_resetting_a_deck_clears_its_reviews(self):
        self.client.post('/flashcards/02_ruoka/mark', data={'idx': 0, 'known': '0'})
        self.client.post('/flashcards/03_perhe/mark', data={'idx': 0, 'known': '0'})
        self.client.post('/flashcards/02_ruoka/reset')
        self.assertEqual(list(self.schedule()), ['w/03_perhe/äiti'])

    def test_invalid_word_is_rejected(self):
        for idx in ('', 'x', '-1', '999'):
            response = self.client.post('/flashcards/02_ruoka/mark', data={'idx': idx})
            self.assertEqual(response.status_code, 400)

    def test_removed_content_is_skipped(self):
        due = {'step': 0, 'due': '2026-12-01'}
        holahola.save_progress({'review': {'q/gone/x': due, 'w/02_ruoka/gone': due}})
        self.assertIn('Ei kerrattavaa tänään', self.page('/review'))


if __name__ == '__main__':
    unittest.main()
