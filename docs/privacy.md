# Jobdar privacy policy

Last updated: 2026-12-02.

Jobdar is a browser extension that reads the job post you are viewing and shows a summary of it. It
has no server. The developer receives no data from it.

## What the extension reads

Only the page you have open, and only on these sites: `news.ycombinator.com/item`,
`job-boards.greenhouse.io`, `jobs.lever.co` and `jobs.ashbyhq.com`. It reads the text of the job post
to find the technologies, salary, work mode, location limits and visa sponsorship it mentions. It does
not browse on its own, follow links or read other tabs.

## What is stored, and where

Everything below is stored in your browser, in the extension's own storage. It is not synced and not
sent anywhere.

- The job posts you choose to save, with their status and your notes.
- Your profile, if you fill it in: technologies, country, time zone, minimum salary and whether you
  want remote work only.
- The AI settings, if you use them: whether the AI is on, and your API key.

You can remove a saved post from the board. Removing the extension removes all of it. The board can export your saved posts to a CSV or JSON file
on your computer; the export never includes your API key.

## The optional AI

The AI is off unless you switch it on and enter your own Claude API key.

When it is on, posts that are missing a salary, work mode or location show a button, "Completar con
IA". When you press it, the text of that one post is sent from your browser to the Claude API, operated
by Anthropic, together with your API key. Nothing is sent until you press the button, and only that
post is sent. Firefox asks for your permission when you switch the AI on, and you can take it back in
the extension's settings page in Firefox; the AI then stops working. Your profile, your saved posts and your notes are not sent.

What Anthropic does with that request is governed by Anthropic's own terms and privacy policy, under
the account your API key belongs to.

## What the site you are on can see

The summary is added to the page you are viewing. Scripts that belong to that site could read what it
shows. Without a profile that is only information taken from the post itself. With a profile it also
includes the compatibility score and its reasons, such as how much of your stack matches, whether the
pay reaches your minimum, and the name of your country. The extension does not send this to the site,
but it does not hide it from the page either.

## What the extension does not do

- No analytics, no telemetry, no advertising.
- No account and no server of its own.
- It does not apply to jobs for you or contact anyone.

## Permissions

The extension asks only for access to the four sites listed above, so that it can read the job post
and add the summary to the page.

## Changes

Changes to this policy are published in this file, with the date above updated.

## Contact

Open an issue at <https://github.com/GutoPin/jobdar/issues>.
