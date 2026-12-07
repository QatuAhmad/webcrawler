import { crawlSiteAsync } from "./crawl";
import { writeJSONReport } from "./report";

async function main() {
  const args = process.argv.slice(2);

  if (args.length < 3) {
    console.log("usage: npm run start <URL> <maxConcurrency> <maxPages>");
    process.exit(1);
  }
  if (args.length > 3) {
    console.log("too many arguments provided");
    process.exit(1);
  }

  const baseURL = args[0];
  const maxConcurrency = Number(args[1]);
  const maxPages = Number(args[2]);
  if (!Number.isInteger(maxConcurrency) || maxConcurrency < 1) {
    console.log("maxConcurrency must be a positive whole number");
    process.exit(1);
  }
  if (!Number.isInteger(maxPages) || maxPages < 1) {
    console.log("maxPages must be a positive whole number");
    process.exit(1);
  }

  console.log(
    `starting crawl of: ${baseURL} (concurrency ${maxConcurrency}, max pages ${maxPages})`,
  );

  const pages = await crawlSiteAsync(baseURL, maxConcurrency, maxPages);

  console.log("Finished crawling.");
  const firstPage = Object.values(pages)[0];
  if (firstPage) {
    console.log(
      `First page record: ${firstPage["url"]} - ${firstPage["heading"]}`,
    );
  }

  for (const page of Object.values(pages)) {
    console.log(`- ${page.url} | ${page.heading}`);
  }

  writeJSONReport(pages, "report.json");
  process.exit(0);
}

main();
