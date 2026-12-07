# Security

## Never post secrets

This guide asks you to give an AI assistant a WordPress login. That login must stay private.

- **Never** paste a password, a token, an API key, a cookie or a private address (a login page, a staging site,
  a server) into an issue, a pull request, a comment or a screenshot. Check screenshots and logs before you share
  them.
- Use a **temporary admin account** made only for the AI, and delete it when you are done.
- Keep the files `conversion/` and `.env` out of git. This repository's `.gitignore` already does that.
- If you posted a secret by mistake, **change it now** (the password or token is no longer safe), then ask a
  maintainer to remove the post.

## Report a vulnerability

If you find a security problem in a tool in this repository, please do not open a public issue.
Use GitHub's **private vulnerability reporting**: on this repository, open the **Security** tab and choose
**Report a vulnerability**. We will answer there.

A problem in the Markstage editor itself belongs in
[Markstage's own repository](https://github.com/spcaeo/markstage); see its security notes there.

## What is in scope

The tools in `templates/` run on your own computer, against your own site. The most useful reports are about a tool
that could write a secret to a file, send data somewhere it should not, or change a site it should only read.

---

Built for [Markstage](https://github.com/spcaeo/markstage), the Git-based CMS where you edit the real page. ⭐ Star it on GitHub.
