"""Write site/content.json, the list of topics, decks and stories for the browser version.

Run this after adding a topic, deck or story, or changing a title, level or the number
of questions or words.
"""
import json
from pathlib import Path

import app as holahola
from tiles import tile

INDEX_FILE = Path('site/content.json')


def content_index():
    topics = [{**topic, 'tile': str(tile(i, False))} for i, topic in enumerate(holahola.list_topics())]
    return {'topics': topics, 'decks': holahola.list_decks(),
            'stories': holahola.list_stories()}


if __name__ == '__main__':
    index = content_index()
    INDEX_FILE.write_text(json.dumps(index, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(f"{INDEX_FILE}: {len(index['topics'])} topics, {len(index['decks'])} decks, "
          f"{len(index['stories'])} stories")
