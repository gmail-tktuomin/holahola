"""Record the Spanish texts of the app to site/static/audio with the Piper voice.

Run this after adding or changing words, questions, examples, stories or dialogues. Only missing
clips are recorded, and clips that are no longer used are deleted. It needs
macOS (afconvert), `pip install piper-tts` and the davefx voice (CC0):
https://huggingface.co/rhasspy/piper-voices/tree/main/es/es_ES/davefx/medium

    python make_audio.py path/to/es_ES-davefx-medium.onnx
"""
import re
import subprocess
import sys
import tempfile
import unicodedata
import wave
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import app as holahola

AUDIO_DIR = Path('site/static/audio')
SAMPLE = '¡Hola! ¿Qué tal?'  # played when the voice is changed
SLOWNESS = 1.2  # a little slower than normal speech, for learners


def clean(text):
    """The text as it is read aloud. The same rule is in site/static/speech.js."""
    text = re.sub(r'\([^)]*\)', '', unicodedata.normalize('NFC', text))
    text = re.sub(r'\s*= (myöntö|kielto).*', '', text)  # a note in Finnish
    text = re.sub(r'\.?\s*[/→=+]\s*', ', ', text).replace('…', '')
    return ' '.join(text.split())


def file_name(text):
    """The name of the audio file: the 32-bit FNV-1a hash of the text."""
    value = 0x811c9dc5
    for byte in clean(text).encode('utf-8'):
        value = (value ^ byte) * 0x01000193 % 2 ** 32
    return f'{value:08x}.m4a'


def spoken_texts():
    """Every text that has a listen button."""
    texts = [SAMPLE]
    for deck in holahola.list_decks():
        for word in holahola.load_deck(deck['id'])['words']:
            texts.append(word['es'])
            if 'example' in word:
                texts.append(word['example']['es'])
    for item in holahola.list_dialogues():
        texts += [line['es'] for line in holahola.load_dialogue(item['id'])['lines']]
    for item in holahola.list_stories():
        story = holahola.load_story(item['id'])
        texts += [part['es'] for part in story['paragraphs'] + story['words']]
    for item in holahola.list_topics():
        topic = holahola.load_topic(item['id'])
        for section in topic['grammar']['sections']:
            texts += [example['es'] for example in section.get('examples') or []]
        for question in topic['questions']:
            answers = question['answer']
            for answer in answers if isinstance(answers, list) else [answers]:
                texts.append(holahola.spoken_text(question, answer))
    return texts


def clips():
    """File names and the texts to record in them."""
    result = {}
    for text in map(clean, spoken_texts()):
        if result.setdefault(file_name(text), text) != text:
            raise ValueError(f'two texts have the same file name: {text}')
    return result


def record(voice, config, text, target):
    with tempfile.TemporaryDirectory() as folder:
        sound = Path(folder) / 'clip.wav'
        with wave.open(str(sound), 'wb') as file:
            voice.synthesize_wav(text, file, syn_config=config)
        subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '48000', str(sound), str(target)],
                       check=True)


def main(voice_file):
    from piper_tts import PiperVoice, SynthesisConfig

    AUDIO_DIR.mkdir(exist_ok=True)
    wanted = clips()
    for path in AUDIO_DIR.glob('*.m4a'):
        if path.name not in wanted:
            path.unlink()
    missing = {name: text for name, text in wanted.items() if not (AUDIO_DIR / name).exists()}
    voice, config = PiperVoice.load(voice_file), SynthesisConfig(length_scale=SLOWNESS)
    with ThreadPoolExecutor(4) as pool:
        jobs = [pool.submit(record, voice, config, text, AUDIO_DIR / name) for name, text in missing.items()]
        for job in jobs:
            job.result()
    print(f'{len(missing)} clips recorded, {len(wanted)} in all')


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
