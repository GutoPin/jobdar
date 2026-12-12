# Jobdar privacy policy

Last updated: 2026-12-11.

Jobdar is a browser extension that reads the job post you are viewing and shows a summary of it. It
has no server. The developer receives no data from it.

## What the extension reads

Job posts on four sites, when you open them: `news.ycombinator.com/item`, `job-boards.greenhouse.io`,
`jobs.lever.co` and `jobs.ashbyhq.com`. On any other site it reads the page you have open only when you
click its icon, and only that tab. It does not read LinkedIn.

It looks for the technologies, salary, work mode, location limits, time zone and visa sponsorship in the
text. It does not browse on its own, follow links or read other tabs.

## What is stored, and where

Everything below is stored in your browser, in the extension's own storage. It is not synced and not
sent anywhere.

- The job posts you choose to save, with their status, its date and your notes.
- For Hacker News threads, which posts you have already seen and which you dismissed (an identifier and a
  date, deleted after four months), and the last filter you used.
- Your profile, if you fill it in: technologies, country, time zone, minimum salary, whether you
  want remote work only and whether you would move for a job that sponsors a visa.
- The AI settings, if you use them: whether the AI is on, and your API key.

You can remove a saved post from the board. Removing the extension removes all of it. The board can
export your saved posts to a CSV or JSON file on your computer, and read a JSON file back. The export
never includes your API key.

## The optional AI

The AI is off unless you switch it on and enter your own Claude API key.

When it is on, posts that are missing a salary, work mode or location show a button, "Fill in with
AI". When you press it, the text of that one post is sent from your browser to the Claude API, operated
by Anthropic, together with your API key. Nothing is sent until you press the button, and only that
post is sent. Your profile, saved posts and notes never are.

Firefox asks for your permission when you switch the AI on. Take it back in Firefox's settings for the
extension and the AI stops working.

What Anthropic does with that request is governed by Anthropic's own terms and privacy policy, under
the account your API key belongs to.

## What the site you are on can see

The summary is added to the page, and scripts that belong to the site could read it. Without a profile it
holds only what the post says. With one, it also holds the score and its reasons: how much of your stack
matches, whether the pay reaches your minimum, the name of your country, how far your time zone is, and
that you would move for a visa when a post sponsors one. In a thread they could also see which posts are
hidden. Jobdar sends none of this to the site. It does not hide
it either.

Clicking the icon on any other site adds nothing to the page.

## What the extension does not do

- No analytics, no telemetry, no advertising.
- No account and no server of its own.
- It does not apply to jobs for you or contact anyone.

## Permissions

- Access to the four sites listed above, to read the job post and add the summary to the page.
- `activeTab` and `scripting`, to read the tab you are on when you click the icon.

## Changes

Changes to this policy are published in this file, with the date above updated.

## Contact

Open an issue at <https://github.com/GutoPin/jobdar/issues>.
