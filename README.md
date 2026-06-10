# 🇪🇸 Hablamos — Spanish Grammar Game

A web-based Spanish learning game covering grammar from A2 to B2 level. Built with Flask, playable in the browser, progress saved locally.

## Features

- **302 questions** across 13 grammar topics
- Three question types: multiple choice, fill-in-the-blank, translation
- Finnish explanations for every wrong answer
- Progress tracking saved to `progress.json` between sessions
- Dark Spanish-themed UI

## Topics

| # | Topic | Level |
|---|---|---|
| 1 | Indefinido vs. imperfecto | B1 |
| 2 | Perfekti & pluskvamperfekti | B1 |
| 3 | Futuuri & konditionaali | B1 |
| 4 | Subjunktiivin preesens | B1 |
| 5 | Subjunktiivi: konjunktiot & aika | B1 |
| 6 | Käskymuodot (imperativo) | B1 |
| 7 | Por vs. para | B1 |
| 8 | Ser vs. estar | B1–B2 |
| 9 | Objektipronominit | B2 |
| 10 | Relatiivipronominit | B2 |
| 11 | Si-lauseet | B2 |
| 12 | Gerundi & verbiperifraasit | B2 |
| 13 | Kokoava loppuharjoitus | B2 |

## Setup

```bash
pip install flask
python app.py
```

Open [http://localhost:8080](http://localhost:8080)

## Adding questions

Each topic is a JSON file in `questions/`. Add objects to the `questions` array:

```json
{
  "type": "multiple_choice",
  "question": "Ayer ___ al cine.",
  "options": ["fui", "iba"],
  "answer": "fui",
  "explanation": "Indefinido: kertaluonteinen tapahtuma."
}
```

Types: `multiple_choice`, `fill_blank`, `translation`. The `answer` field accepts a string or a list of accepted strings.
