# Animated service websites

Two complete website concepts built around original character films: Acme Plumbing and Acme Photography.

![The two website concepts](images/website-previews.png)

Each has five pages, responsive navigation, a short guided enquiry, a review step and a saved receipt. The form artwork responds to choices and confirmed saves. The original films play once while visible, with pause, replay and sound controls.

Both businesses are fictional. The films and photography-style imagery are original generated concepts. No commissioned client work or commercial results are claimed.

## The enquiry artwork

The plumbing brief builds a pipe diagram beside the original character. The photography brief develops a small studio composition. Both show a confirmation gesture only after a real saved receipt.

![Plumbing enquiry](images/plumbing-enquiry-desktop.png)

![Photography enquiry](images/photography-enquiry-desktop.png)

## Run locally

Requires Node.js 22 or later. There are no package dependencies.

```sh
npm start
```

Open these addresses on the same computer:

- Plumbing: http://127.0.0.1:4322/plumbing/
- Photography: http://127.0.0.1:4322/photography/
- Private demo inbox: http://127.0.0.1:4322/owner/

## Try the enquiry flow

Choose four details, review the brief and save the sample. A receipt appears only after the record has been saved. Open the private inbox to see the same reference and choices.

All contacts are fixed fictional examples. No message is sent and no appointment is booked. New test records are stored locally in `private/enquiries/`, which is excluded from Git. Public pages cannot read those files directly.

This is a local review server. A public deployment needs its own hosted storage and authenticated inbox; the included server binds only to loopback.

## Checks

```sh
npm test
```

Tests cover valid and invalid details, durable saves, concurrent retries, recovery after restart, deliberate storage failure, request limits, private routes and video byte ranges. The browser review includes both enquiry journeys and narrow-screen layouts.

## Structure

- `public/plumbing/` and `public/photography/`: website pages.
- `public/assets/`: original films, imagery, local fonts, shared styles and form modules.
- `server.mjs`: local server and private test-enquiry persistence.
- `private/owner.html`: local inbox interface.
- `tests/`: server and enquiry checks.
- `PROVENANCE.json`: source descriptions and media hashes. Font licences are included with the font files.

## My role

I directed the websites, customer journeys and visual presentation, developed the form and server integration, and reviewed the result in the browser. AI assistance supported implementation and animation. I take responsibility for scope, testing and delivery.

[View my Upwork profile](https://www.upwork.com/freelancers/~016f60ebc0752c6858)
