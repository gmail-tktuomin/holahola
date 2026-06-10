# 🇪🇸 Hablamos — Spanish Learning Game

Web-based Spanish learning app for Finnish speakers, covering grammar A2→B2 and vocabulary with flashcards. Built with Flask, runs locally, progress saved automatically.

## Features

- **Grammar game** — 302 questions across 13 topics, each with a teaching section before the quiz
- **Vocabulary flashcards** — Finnish → Spanish, 10 themed decks with ~30 words each
- Three question types: multiple choice, fill-in-the-blank, translation
- Finnish explanations for every wrong answer
- Progress tracked per topic and per flashcard deck

## Grammar topics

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

## Vocabulary decks

| # | Aihe |
|---|---|
| 1 | Perussanat ja fraasit |
| 2 | Ruoka ja juoma |
| 3 | Perhe ja ihmiset |
| 4 | Koti ja asuminen |
| 5 | Työ ja opiskelu |
| 6 | Aika ja kalentteri |
| 7 | Luonto ja sää |
| 8 | Liikenne ja matkailu |
| 9 | Terveys ja keho |
| 10 | Adjektiivit |

## Setup

```bash
pip install flask
/usr/bin/python3 app.py
```

Open [http://localhost:8080](http://localhost:8080)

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

## Adding vocabulary

Each deck is a JSON file in `vocabulary/`. Add to the `words` array:

```json
{ "fi": "koira", "es": "el perro" }
```
