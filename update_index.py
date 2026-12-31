"""Write the generated files of the browser version: site/content.json, which lists the
topics, decks, stories, dialogues and listening exercises, and the texts to listen to.

Run this after adding a topic, deck, story or dialogue, or changing a title, level, word, example
sentence, dialogue or the number of questions.
"""
import json
from pathlib import Path

import app as holahola
from tiles import tile

INDEX_FILE = Path('site/content.json')
LISTENING_DIR = Path('site/listening')


def content_index():
    topics = [{**topic, 'tile': str(tile(i, False))} for i, topic in enumerate(holahola.list_topics())]
    return {'topics': topics, 'decks': holahola.list_decks(),
            'stories': holahola.list_stories(),
            'dialogues': holahola.list_dialogues(),
            'listening': [{key: s[key] for key in ('id', 'title', 'subtitle', 'icon')}
                          for s in holahola.listening_sets()]}


def listening_files():
    """File names and contents of site/listening."""
    return {f"{s['id']}.json": s['items'] for s in holahola.listening_sets()}


if __name__ == '__main__':
    index = content_index()
    INDEX_FILE.write_text(json.dumps(index, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    LISTENING_DIR.mkdir(exist_ok=True)
    for name, items in listening_files().items():
        lines = ',\n'.join(json.dumps(item, ensure_ascii=False) for item in items)
        (LISTENING_DIR / name).write_text(f'[\n{lines}\n]\n', encoding='utf-8')
        print(f'{LISTENING_DIR / name}: {len(items)} texts')
    print(f"{INDEX_FILE}: {len(index['topics'])} topics, {len(index['decks'])} decks, "
          f"{len(index['stories'])} stories, {len(index['dialogues'])} dialogues")
