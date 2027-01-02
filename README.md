# HolaHola

*[In English](#in-english)*

HolaHola on espanjan opiskelusovellus suomenkielisille. Se toimii selaimessa, ja edistymisesi tallentuu automaattisesti. Käyttäjätiliä ei tarvita.

**Kokeile heti: [holahola.topi-tuominen.workers.dev](https://holahola.topi-tuominen.workers.dev/)**. Edistymisesi tallentuu vain omaan selaimeesi.

- **Kielioppi:** säännöt, taulukot ja esimerkit 20 aiheesta, tasot A1–B2
- **Kyselyt:** 415 kysymystä, joihin saat heti palautteen ja selityksen suomeksi. Jos aikaa on vähän, valitse kuuden kysymyksen lyhyt kierros
- **Sanakortit:** 1000 sanaa ja fraasia 38 pakassa, suomesta espanjaksi tai toisin päin. Yleisimmillä sanoilla on esimerkkilause
- **Keskustelut:** 10 matkailutilannetta, kuten ravintola, hotelli ja lääkäri. Täydennät omat repliikkisi
- **Kuuntelu:** kuuntele sana, lause tai repliikki ja kirjoita, mitä kuulit
- **Kertomukset:** Barcelonan-matka neljässä osassa, yksi kullekin tasolle, suomennoksineen ja äänineen
- **Päivän kertaus:** väärin menneet kysymykset ja sanat palaavat 1, 3 ja 7 päivän päästä ja sen jälkeen harvemmin, viimeksi 60 päivän päästä
- **Ääntäminen:** voit valita sivun alareunasta HolaHolan oman tai laitteesi espanjankielisen äänen
- **Laattaseinä:** jokainen suoritettu aihe maalaa seinään uuden laatan

Espanjankieliset tekstit on tehty tekoälyn avulla, eikä espanjan taitaja ole vielä tarkistanut niitä. Korjaukset ovat tervetulleita.

Löysitkö virheen? Paina sovelluksessa **Ilmoita virheestä** tai [kirjoita siitä GitHubiin](https://github.com/gmail-tktuomin/holahola/issues/new). Ilmoittamiseen tarvitset GitHub-tunnuksen.

## Asennus omalle koneelle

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

Edistymisesi on tiedostossa `progress.json`. Sovellukseen pääsee vain omalta koneeltasi. Sovellus toimii myös ilman verkkoyhteyttä.

---

## In English

Spanish learning app for Finnish speakers: grammar and quizzes from A1 to B2, flashcards, conversations, listening and short stories. The interface and explanations are in Finnish.

There are two versions with the same content: a static [browser version](https://holahola.topi-tuominen.workers.dev/) and a Python (Flask) version that runs on your own computer. Both save progress automatically and need no account.

The Spanish texts were written with the help of AI and have not yet been checked by a proficient Spanish speaker. Corrections are welcome.

## Features

- **Grammar lessons**: rules, step-by-step guides, tables and examples for 20 topics; each lesson ends with an offer to start the quiz
- **Quizzes**: 415 questions across the same 20 topics, which can be started directly without the lesson
- **Short rounds**: six random questions of a topic. They do not change the saved result or lose an unfinished quiz
- **Vocabulary flashcards**: Finnish → Spanish or Spanish → Finnish, 1000 words and phrases in 38 themed decks, including eight for travel situations. The 225 most common words have an example sentence
- **Conversations**: 10 travel situations where the learner fills in their own lines
- **Listening**: hear a word, a sentence or a line of a conversation and write it down
- **Stories**: a trip to Barcelona in four parts, one for each level, with audio and Finnish translations
- **Daily review**: missed questions and words come back after 1, 3, 7, 14, 30 and 60 days
- **Pronunciation**: a recorded voice, or the Spanish voice of your device
- **Tile wall**: every topic is an azulejo tile that gets painted when the topic is completed
- **Error reports**: a link opens a GitHub issue that already names the page and the text
- Three question types: multiple choice, fill-in-the-blank and translation
- Instant feedback with a Finnish explanation; missed letters are underlined
- Practice rounds for missed questions and for words not yet known
- An unfinished quiz continues where it was left, for example after checking the grammar
- Questions, options and flashcards come in random order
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

Progress is stored in `progress.json`, which is not committed. The app listens only on `127.0.0.1`, so other devices cannot reach it. It also works without an internet connection.

For development, start the app with automatic reload and the debugger:

```bash
.venv/bin/flask --app app run --debug --port 8080
```

## Browser version

The `site/` folder is a version that runs entirely in the browser: static files, no server and no build step. Progress is saved in the `localStorage` of the visitor. It shares the content, styles and page scripts with the Python version.

Try it locally:

```bash
python3 -m http.server 8000 --bind 127.0.0.1 --directory site
```

Publish it to Cloudflare Workers with the settings in `wrangler.jsonc`:

```bash
npx wrangler deploy
```

Any other static host works too: publish the contents of `site/` and nothing else. The response headers in `site/_headers` are specific to Cloudflare.

The page counts visits with Cloudflare Web Analytics. If you publish your own copy, replace the token in `site/index.html` or remove that script. The Python version has no analytics.

The grading and review rules exist both in `app.py` and in `site/static/logic.js`. Change them together; the tests compare the two.

## Keyboard shortcuts

| View | Key | Action |
|---|---|---|
| Quiz | `1`–`9` | Choose an option |
| Quiz, listening | `Enter` | Check the answer, then go to the next question |
| Conversations | `Enter` | Check the answer |
| Flashcards | `Space` | Flip the card |
| Flashcards | `←` / `→` | Didn't know / knew the word |
| Flashcards | `K` | Listen to the Spanish side |

## How answers are graded

Multiple choice answers must match exactly. For open answers:

- Case, punctuation and extra spaces are ignored
- Missing or wrong accents still give a point, and the feedback shows the correct spelling
- Spelling mistakes still give a point when at least 90 % of the answer matches
- A wrong word or an inflected form (`ha estudiado` for `he estudiado`) gives no point, also in long answers
- In long answers a single missing or extra article is accepted
- In short answers a single typo gives a point, unless it looks like another inflected form (`habla` for `hablo` is wrong)
- Writing `b` for `v` or `v` for `b` is always a typo, since they sound the same

Conversations and listening exercises use the same rules. Because accents never cost a point, `hablo` is also accepted for `habló`. The rules are in `check_answer` in `app.py` and `checkAnswer` in `site/static/logic.js`.

## How the daily review works

- A missed question or an unknown word comes back the next day, then after 3, 7, 14, 30 and 60 days. After six right answers in a row it leaves the review.
- A wrong answer starts the schedule again.
- A flashcard known at first sight comes back after 7 days and then follows the same schedule.
- Practising an item before it is due does not move its schedule forward.
- Both flashcard directions share the same progress.

The intervals are in `REVIEW_DAYS` in `app.py` and `site/static/logic.js`. Listening exercises and conversations do not add anything to the review.

## Tests

```bash
.venv/bin/python -m unittest
```

The tests check the grading rules, the review schedule and the page flow. They also go through all content and check that every Spanish text has a recording, so run them after editing content. The comparison of the Python and JavaScript rules needs Node.js and is skipped without it.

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

Each grammar topic is a JSON file in `site/questions/`. Add to the `questions` array:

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

Each deck is a JSON file in `site/vocabulary/`. Add to the `words` array:

```json
{ "fi": "koira", "es": "el perro", "example": { "es": "El perro duerme.", "fi": "Koira nukkuu." } }
```

`example` is optional, but a deck should have one for every word or for none.

## Adding stories and conversations

A story is a JSON file in `site/stories/`, with a `title`, `subtitle`, `level`, `focus` (its grammar), `paragraphs` and `words`. Each paragraph and word has `es` and `fi`.

A conversation is a JSON file in `site/dialogues/`, with a `title`, `subtitle`, `icon`, `person` (the other speaker) and `lines`. The learner's own lines have a `gap`, the missing word, and `start`, its position in `es` counted from 0. Other accepted answers go in `also`:

```json
{ "es": "Hola, ¿le puedo ayudar en algo?", "fi": "Hei, voinko auttaa?" },
{ "es": "Sí, busco una chaqueta negra.", "fi": "Kyllä, etsin mustaa takkia.", "gap": "busco", "start": 4, "also": ["estoy buscando"] }
```

## After changing content

Update the generated files of the browser version:

```bash
.venv/bin/python update_index.py
```

New or changed Spanish texts also need a recording. This needs macOS, `pip install piper-tts` and the [davefx voice](https://huggingface.co/rhasspy/piper-voices/tree/main/es/es_ES/davefx/medium) (both the `.onnx` and `.onnx.json` files). Only the missing clips are recorded:

```bash
.venv/bin/python make_audio.py path/to/es_ES-davefx-medium.onnx
```

Until then the app reads a missing text with the voice of the device.

## Project structure

| Path | Contents |
|---|---|
| `app.py` | Python version: routes, grading and progress |
| `tiles.py` | SVG tiles for the topics |
| `templates/` | HTML templates of the Python version |
| `site/` | Browser version, published as it is |
| `site/questions/`, `site/vocabulary/`, `site/stories/`, `site/dialogues/` | Learning content of both versions |
| `site/static/` | Stylesheet and scripts of both versions; `app.js` is for the browser version only |
| `site/static/audio/` | Recordings, written by `make_audio.py`. The file name is a hash of the text |
| `site/content.json`, `site/listening/` | List of the content, and the texts of the listening exercise. Written by `update_index.py` |
| `wrangler.jsonc` | Cloudflare settings |
| `update_index.py`, `make_audio.py` | Scripts to run after changing content |
| `tests/` | Automated tests |
| `design/ui-proposal.html` | Clickable proposal the UI is based on |

## License

Released under the [MIT License](LICENSE). The Alegreya Sans font in `site/static/fonts/` is licensed under the [SIL Open Font License](site/static/fonts/OFL.txt). The recordings are made with [Piper](https://github.com/OHF-Voice/piper1-gpl) and its davefx voice, whose dataset is CC0.
