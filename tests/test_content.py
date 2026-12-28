"""Checks that every question, lesson and flashcard is usable."""
import json
import unittest
from collections import Counter

import app as holahola


def accepted(question):
    answer = question['answer']
    return answer if isinstance(answer, list) else [answer]


class TopicTest(unittest.TestCase):
    def setUp(self):
        self.topics = [holahola.load_topic(t['id']) for t in holahola.list_topics()]

    def each_question(self):
        for topic in self.topics:
            for question in topic['questions']:
                yield question

    def test_questions_are_unique_within_a_topic(self):
        for topic in self.topics:
            texts = Counter(q['question'] for q in topic['questions'])
            self.assertEqual([t for t, n in texts.items() if n > 1], [], topic['id'])

    def test_every_accepted_answer_is_graded_correct(self):
        for question in self.each_question():
            with self.subTest(question=question['question']):
                self.assertIn(question['type'], ('multiple_choice', 'fill_blank', 'translation'))
                self.assertTrue(question['explanation'] or question['type'] == 'translation')
                for answer in accepted(question):
                    self.assertEqual(holahola.check_answer(question, answer), 'correct')

    def test_options_are_distinct_and_include_the_answer(self):
        for question in self.each_question():
            with self.subTest(question=question['question']):
                if question['type'] == 'multiple_choice':
                    options = question['options']
                    self.assertEqual(len(options), len(set(options)))
                    self.assertLessEqual(set(accepted(question)), set(options))
                    self.assertGreater(len(options), len(accepted(question)))

    def test_spoken_text_has_no_blanks_or_notes(self):
        for question in self.each_question():
            with self.subTest(question=question['question']):
                spoken = holahola.spoken_text(question, accepted(question)[0])
                self.assertNotRegex(spoken, r'___|→|\(')

    def test_lessons_are_complete(self):
        for topic in self.topics:
            for section in topic['grammar']['sections']:
                with self.subTest(topic=topic['id'], section=section['title']):
                    self.assertTrue(section['explanation'])
                    table = section.get('table')
                    if table:
                        self.assertEqual({len(r) for r in table['rows']}, {len(table['headers'])})
                    for example in section.get('examples', []):
                        self.assertTrue(example['es'] and example['fi'])


class DeckTest(unittest.TestCase):
    def test_words_are_complete_and_unique_within_a_deck(self):
        for path in sorted(holahola.VOCAB_DIR.glob('*.json')):
            with self.subTest(deck=path.stem):
                words = json.loads(path.read_text(encoding='utf-8'))['words']
                self.assertTrue(all(w['fi'] and w['es'] for w in words))
                self.assertEqual(len({w['fi'] for w in words}), len(words))


if __name__ == '__main__':
    unittest.main()
