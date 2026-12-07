# Contributing

Thank you for helping. This repository is a guide and a set of tested tools for moving a WordPress site to
[Markstage](https://github.com/spcaeo/markstage). You do not need to be a developer to help: a clear report of what
happened on your move is worth a lot.

Never post a password, a login, a token or a private address in an issue or a pull request.
Read [SECURITY.md](SECURITY.md) first if you are not sure.

## Ways to help

### Report a conversion

Tried the guide on a site? Open an issue with the **Share your conversion / lesson learned** form. Tell us:
how big the site was, which step you reached, what worked, and what did not. Steps 09 to 11 are the plan and have
not been proven on a full move, so your report matters most there.

### Suggest a lesson

Something went wrong, cost you time, and you found a rule that prevents it? Use the same form. A good lesson says
what happened, what it cost, and the rule now (see [docs/lessons-learned.md](docs/lessons-learned.md)). If you
send a pull request, add it to that page in the same shape.

### Get unstuck, or report a bug in a tool

- Stuck on a step: use the **Stuck on a step** form.
- A template tool fails or gives a wrong answer: use the **Bug in a template tool** form, with the command you
  ran and the message you saw.

### Improve Markstage itself

Markstage has its own repository: https://github.com/spcaeo/markstage. A bug or a missing feature in the editor
belongs in [its issues](https://github.com/spcaeo/markstage/issues), not here.

### Improve the guide

Fixes to the docs, the wording, the templates and the tests are welcome as pull requests.

- Write in simple English. Short sentences, everyday words. Explain a technical word the first time it appears.
- Be honest about what is proven. If a step has not been run on a real site, say so.
- Keep each docs page's front matter (`title`, `description`) and the footer line at the end.
- Do not rename or move the files in `docs/`: other pages and the website link to them.
- No site-specific names, logins or private addresses in any file.

## Run the tests

You need Node.js 24 and Python 3. Neither set of tests needs a network or a browser. Install the two small
packages the QA tool imports (playwright and axe-core; this does not download a browser), then run both sets:

```
npm ci
npm test
npm run test:py
```

`npm test` runs `node --test` over every `*.test.mjs` under `templates/`. `npm run test:py` runs
`cd templates/inventory && python3 -m unittest`. Both must pass before you open a pull request. The same commands
run on every push (see `.github/workflows/test.yml`).

## Pull requests

Keep one change per pull request, and say in the description what you changed and why. The pull request form lists
what to check.

By contributing, you agree your work is released under this repository's [MIT licence](LICENSE).
Please follow the [Code of Conduct](CODE_OF_CONDUCT.md).

---

Built for [Markstage](https://github.com/spcaeo/markstage), the Git-based CMS where you edit the real page. ⭐ Star it on GitHub.
