import fs from "node:fs";
import path from "node:path";
import type { ExtractedPageData } from "./crawl";

export function writeJSONReport(
  pageData: Record<string, ExtractedPageData>,
  filename = "report.json",
): void {
  // sort by url so the report is the same every run
  const sorted = Object.values(pageData).sort((a, b) =>
    a.url.localeCompare(b.url),
  );
  const json = JSON.stringify(sorted, null, 2);
  const filePath = path.resolve(process.cwd(), filename);
  fs.writeFileSync(filePath, json);
  console.log(`Report written to ${filePath}`);
}
