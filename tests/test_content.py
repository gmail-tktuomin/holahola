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

    def test_a_word_is_in_one_deck_only(self):
        words = Counter(w['es'] for d in holahola.list_decks() for w in holahola.load_deck(d['id'])['words'])
        self.assertEqual([es for es, n in words.items() if n > 1], [])
        self.assertGreaterEqual(len(words), 2000)


class StoryTest(unittest.TestCase):
    def test_every_level_has_a_complete_story(self):
        stories = holahola.list_stories()
        self.assertEqual({s['level'] for s in stories}, {t['level'] for t in holahola.list_topics()})
        for item in stories:
            with self.subTest(story=item['id']):
                story = holahola.load_story(item['id'])
                self.assertTrue(story['focus'])
                text = ' '.join(part['es'] for part in story['paragraphs'])
                self.assertGreater(len(text.split()), 100)
                self.assertTrue(all(p['es'] and p['fi'] for p in story['paragraphs'] + story['words']))


class DialogueTest(unittest.TestCase):
    def test_the_missing_words_fit_the_lines(self):
        for item in holahola.list_dialogues():
            dialogue = holahola.load_dialogue(item['id'])
            mine = [line for line in dialogue['lines'] if 'gap' in line]
            self.assertGreaterEqual(len(mine), 4, item['id'])
            self.assertGreaterEqual(len(dialogue['lines']) - len(mine), 4, item['id'])
            for line in dialogue['lines']:
                with self.subTest(dialogue=item['id'], line=line['es']):
                    self.assertTrue(line['es'] and line['fi'])
                    if 'gap' in line:
                        start = line['start']
                        self.assertEqual(line['es'][start:start + len(line['gap'])], line['gap'])


class ExampleTest(unittest.TestCase):
    def test_a_deck_has_an_example_for_every_word_or_for_none(self):
        count = 0
        for item in holahola.list_decks():
            examples = [w['example'] for w in holahola.load_deck(item['id'])['words'] if 'example' in w]
            self.assertIn(len(examples), (0, item['total']), item['id'])
            self.assertTrue(all(e['es'] and e['fi'] for e in examples))
            count += len(examples)
        self.assertGreaterEqual(count, 200)


if __name__ == '__main__':
    unittest.main()
