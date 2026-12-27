# HolaHola

*[In English](#in-english)*

HolaHola on espanjan opiskelusovellus suomenkielisille. Se toimii selaimessa omalla koneellasi, ja edistymisesi tallentuu automaattisesti. Käyttäjätiliä ei tarvita.

- **Kielioppi:** säännöt, taulukot ja esimerkit 20 aiheesta, tasot A1–B2
- **Kyselyt:** 415 kysymystä, joihin saat heti palautteen ja selityksen suomeksi
- **Sanakortit:** 1000 sanaa ja fraasia 38 pakassa, mukana matkailusanastoa esimerkiksi ravintolaan, apteekkiin ja lääkäriin
- **Laattaseinä:** jokainen suoritettu aihe maalaa seinään uuden laatan

## Asennus

Tarvitset [Pythonin](https://www.python.org/downloads/) (versio 3.9 tai uudempi) ja Gitin. Aja nämä komennot päätteessä (macOS ja Linux):

```bash
git clone https://github.com/gmail-tktuomin/holahola.git
cd holahola
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python app.py
```

Avaa sitten selaimessa [http://localhost:8080](http://localhost:8080). Sovellus sammuu, kun painat päätteessä `Ctrl + C`.

Seuraavalla kerralla riittää, että käynnistät sovelluksen `holahola`-kansiossa:

```bash
.venv/bin/python app.py
```

Windowsissa käytä komentoa `python` komennon `python3` sijaan ja polkua `.venv\Scripts\` polun `.venv/bin/` sijaan.

Edistymisesi on tiedostossa `progress.json`. Sovellukseen pääsee vain omalta koneeltasi. Fontti ladataan Google Fontsista, mutta sovellus toimii myös ilman verkkoyhteyttä.

---

## In English

Web-based Spanish learning app for Finnish speakers, covering grammar from A1 to B2 and vocabulary with flashcards. Built with Flask, runs locally, progress saved automatically.

## Features

- **Grammar lessons**: rules, step-by-step guides, tables and examples for 20 topics; each lesson ends with an offer to start the quiz
- **Quizzes**: 415 questions across the same 20 topics, which can be started directly without the lesson
- **Vocabulary flashcards**: Finnish → Spanish, 1000 words and phrases in 38 themed decks, including eight for travel situations
- **Tile wall**: every topic is an azulejo tile that gets painted when the topic is completed
- Three question types: multiple choice, fill-in-the-blank and translation
- Instant feedback with a Finnish explanation; missed letters are underlined
- Practice rounds for missed questions and for words not yet known
- An unfinished quiz continues where it was left, for example after checking the grammar
- Best score saved per topic, known words saved per deck

## Setup

Requires Python 3.9 or newer.

```bash
git clone https://github.com/gmail-tktuomin/holahola.git
cd holahola
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python app.py
```

Open [http://localhost:8080](http://localhost:8080)

Progress is stored in `progress.json`, which is not committed. The app listens only on `127.0.0.1`, so other devices cannot reach it. The font is loaded from Google Fonts; without a connection the app falls back to a system font.

For development, start the app with automatic reload and the debugger:

```bash
.venv/bin/flask --app app run --debug --port 8080
```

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

| # | Deck | Words |
|---|---|---|
| 1 | Perussanat ja fraasit | 30 |
| 2 | Ruoka ja juoma | 30 |
| 3 | Perhe ja ihmiset | 30 |
| 4 | Koti ja asuminen | 30 |
| 5 | Työ ja opiskelu | 30 |
| 6 | Aika ja kalenteri | 30 |
| 7 | Luonto ja sää | 30 |
| 8 | Liikenne ja matkailu | 30 |
| 9 | Terveys ja keho | 30 |
| 10 | Adjektiivit | 30 |
| 11 | Perusverbit | 25 |
| 12 | Arjen verbit | 25 |
| 13 | Ajattelu ja viestintä | 25 |
| 14 | Vaatteet ja asusteet | 25 |
| 15 | Tunteet ja luonne | 25 |
| 16 | Keittiö ja ruokapöytä | 25 |
| 17 | Vihannekset, hedelmät ja herkut | 25 |
| 18 | Ostokset ja raha | 25 |
| 19 | Kaupungilla | 25 |
| 20 | Teknologia ja internet | 25 |
| 21 | Harrastukset ja urheilu | 25 |
| 22 | Kulttuuri ja media | 25 |
| 23 | Eläimet | 25 |
| 24 | Keho ja hyvinvointi | 25 |
| 25 | Kodin tavarat | 25 |
| 26 | Yhteiskunta | 25 |
| 27 | Numerot ja määrät | 25 |
| 28 | Sidesanat ja adverbit | 25 |
| 29 | Arjen fraasit | 25 |
| 30 | Liike-elämä | 25 |
| 31 | Matkalla: ravintolassa | 25 |
| 32 | Matkalla: kaupassa | 25 |
| 33 | Matkalla: apteekissa | 25 |
| 34 | Matkalla: museossa ja nähtävyyksillä | 25 |
| 35 | Matkalla: lääkärissä | 25 |
| 36 | Matkalla: hotellissa | 25 |
| 37 | Matkalla: lentokentällä ja liikenteessä | 25 |
| 38 | Matkalla: hätätilanteet | 25 |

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

## Adding grammar

The lesson is under `grammar` in the same topic file. Each item in `sections` has a `title` and an `explanation`, and can have `steps`, a `table` and `examples`:

```json
{
  "title": "Näin taivutat verbin",
  "explanation": "Taivutus etenee kolmessa vaiheessa.",
  "steps": ["Poista pääte.", "Lisää persoonapääte."],
  "table": { "headers": ["Pronomini", "Muoto"], "rows": [["yo", "hablo"]] },
  "examples": [{ "es": "Hablo español.", "fi": "Puhun espanjaa." }]
}
```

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

## License

Released under the [MIT License](LICENSE).
