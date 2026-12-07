# webcrawler

A small command-line web crawler written in TypeScript (Node.js). It starts at a URL, follows every internal link on the same site, and saves what it found about each page (heading, first paragraph, links and images) into `report.json`.

Built as the "Build a Web Scraper in TypeScript" project on Boot.dev.

## Requirements

- Node.js 22 (see `.nvmrc`)
- npm

## Setup

```bash
git clone https://github.com/QatuAhmad/webcrawler.git
cd webcrawler
npm install
```

## Usage

```bash
npm run start <URL> <maxConcurrency> <maxPages>
```

Example:

```bash
npm run start https://learnwebscraping.dev/practice/ecommerce/ 3 25
```

- `maxConcurrency` – how many requests can run at the same time
- `maxPages` – the crawler stops after this many unique pages

When it finishes, the results are in `report.json` (sorted by URL).

## Tests

```bash
npm run test
```

## How it works

- `normalizeURL` makes different forms of the same URL equal (no protocol, no trailing slash) so pages are not visited twice.
- `extractPageData` uses jsdom to read the page's heading, first paragraph, links and images.
- `ConcurrentCrawler` crawls pages recursively, uses `p-limit` to cap concurrent requests, and stops at `maxPages`.
- `writeJSONReport` writes everything to `report.json`.
