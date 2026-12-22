# Hablamos — Spanish Learning Game

Web-based Spanish learning app for Finnish speakers, covering grammar from A1 to B2 and vocabulary with flashcards. Built with Flask, runs locally, progress saved automatically.

## Features

- **Grammar quizzes**: 415 questions across 20 topics, each with a teaching section before the quiz
- **Vocabulary flashcards**: Finnish → Spanish, 10 themed decks with 30 words each
- **Tile wall**: every topic is an azulejo tile that gets painted when the topic is completed
- Three question types: multiple choice, fill-in-the-blank and translation
- Instant feedback with a Finnish explanation; missed letters are underlined
- Practice rounds for missed questions and for words not yet known
- Best score saved per topic, known words saved per deck

## Setup

Requires Python 3.9 or newer.

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python app.py
```

Open [http://localhost:8080](http://localhost:8080)

Progress is stored in `progress.json`, which is not committed. The app runs in debug mode and listens on all network interfaces, so use it only on a trusted network. The font is loaded from Google Fonts; without a connection the app falls back to a system font.

## Keyboard shortcuts

| View | Key | Action |
|---|---|---|
| Quiz | `1`–`9` | Choose an option |
| Quiz | `Enter` | Check the answer, then go to the next question |
| Flashcards | `Space` | Flip the card |
| Flashcards | `←` / `→` | Didn't know / knew the word |

## How answers are graded

Multiple choice answers must match exactly. For open answers:

- Case, punctuation and extra spaces are ignored
- Missing or wrong accents still give a point, and the feedback shows the correct spelling
- An answer that matches at least 90 % gives a point
- In short answers a single typo gives a point, unless it looks like another inflected form (`habla` for `hablo` is wrong)

In long answers the 90 % rule can also accept a wrong verb form, such as `ha estudiado` for `he estudiado`. The rules are in `check_answer` in `app.py`.

## Grammar topics

| # | Topic | Level | Questions |
|---|---|---|---|
| 1 | Preesens: säännölliset verbit | A1 | 18 |
| 2 | Artikkelit ja substantiivien suku | A1 | 18 |
| 3 | Adjektiivit ja kongruenssi | A1 | 16 |
| 4 | Refleksiiviset verbit | A2 | 15 |
| 5 | Indefinido: säännölliset verbit | A2 | 16 |
| 6 | Lähitulevaisuus: ir + a + infinitiivi | A2 | 15 |
| 7 | Modaaliverbit | A2 | 15 |
| 8 | Indefinido vs. Imperfecto | B1 | 28 |
| 9 | Perfekti ja pluskvamperfekti | B1 | 25 |
| 10 | Futuuri ja konditionaali | B1 | 23 |
| 11 | Subjunktiivin preesens | B1 | 26 |
| 12 | Subjunktiivi: konjunktiot ja aika | B1 | 25 |
| 13 | Käskymuodot | B1 | 22 |
| 14 | Por vs. para | B1 | 25 |
| 15 | Ser vs. estar | B1 | 25 |
| 16 | Objektipronominit | B2 | 21 |
| 17 | Relatiivipronominit | B2 | 22 |
| 18 | Si-lauseet | B2 | 22 |
| 19 | Gerundi ja verbiperifraasit | B2 | 22 |
| 20 | Kokoava loppuharjoitus | B2 | 16 |

## Vocabulary decks

| # | Deck |
|---|---|
| 1 | Perussanat ja fraasit |
| 2 | Ruoka ja juoma |
| 3 | Perhe ja ihmiset |
| 4 | Koti ja asuminen |
| 5 | Työ ja opiskelu |
| 6 | Aika ja kalenteri |
| 7 | Luonto ja sää |
| 8 | Liikenne ja matkailu |
| 9 | Terveys ja keho |
| 10 | Adjektiivit |

## Adding questions

Each grammar topic is a JSON file in `questions/`. Add to the `questions` array:

```json
{
  "type": "multiple_choice",
  "question": "Ayer ___ al cine.",
  "options": ["fui", "iba"],
  "answer": "fui",
  "explanation": "Indefinido: kertaluonteinen tapahtuma."
}
```

`type` is `multiple_choice`, `fill_blank` or `translation`. Open questions have no `options`, can have a `hint`, and `answer` can be a list of accepted answers.

## Adding vocabulary

Each deck is a JSON file in `vocabulary/`. Add to the `words` array:

```json
{ "fi": "koira", "es": "el perro" }
```

## Project structure

| Path | Contents |
|---|---|
| `app.py` | Routes, grading and progress |
| `tiles.py` | SVG tiles for the topics |
| `templates/` | HTML templates |
| `static/` | Stylesheet and page scripts |
| `questions/`, `vocabulary/` | Learning content |
| `design/ui-proposal.html` | Clickable proposal the UI is based on |
