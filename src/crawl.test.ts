import { describe, expect, test } from "vitest";
import {
  normalizeURL,
  getHeadingFromHTML,
  getFirstParagraphFromHTML,
  getURLsFromHTML,
  getImagesFromHTML,
  extractPageData,
} from "./crawl";

describe("normalizeURL", () => {
  test("strips the https protocol", () => {
    expect(normalizeURL("https://blog.boot.dev/path")).toBe("blog.boot.dev/path");
  });

  test("strips the http protocol", () => {
    expect(normalizeURL("http://blog.boot.dev/path")).toBe("blog.boot.dev/path");
  });

  test("strips a trailing slash", () => {
    expect(normalizeURL("https://blog.boot.dev/path/")).toBe("blog.boot.dev/path");
  });

  test("lowercases the host", () => {
    expect(normalizeURL("https://BLOG.boot.dev/path")).toBe("blog.boot.dev/path");
  });

  test("ignores the query string and fragment", () => {
    expect(normalizeURL("https://blog.boot.dev/path?x=1#top")).toBe("blog.boot.dev/path");
  });

  test("handles the root path", () => {
    expect(normalizeURL("https://blog.boot.dev/")).toBe("blog.boot.dev");
  });

  test("all variants of the same page normalize the same way", () => {
    const urls = [
      "https://www.boot.dev/blog/path/",
      "https://www.boot.dev/blog/path",
      "http://www.boot.dev/blog/path/",
      "http://www.boot.dev/blog/path",
    ];
    for (const u of urls) {
      expect(normalizeURL(u)).toBe("www.boot.dev/blog/path");
    }
  });
});

describe("getHeadingFromHTML", () => {
  test("getHeadingFromHTML basic", () => {
    const inputBody = `<html><body><h1>Test Title</h1></body></html>`;
    expect(getHeadingFromHTML(inputBody)).toEqual("Test Title");
  });

  test("falls back to h2", () => {
    const inputBody = `<html><body><h2>Second Level</h2></body></html>`;
    expect(getHeadingFromHTML(inputBody)).toEqual("Second Level");
  });

  test("prefers h1 over h2", () => {
    const inputBody = `<html><body><h2>Sub</h2><h1>Main</h1></body></html>`;
    expect(getHeadingFromHTML(inputBody)).toEqual("Main");
  });

  test("returns empty string when there is no heading", () => {
    const inputBody = `<html><body><p>No heading here</p></body></html>`;
    expect(getHeadingFromHTML(inputBody)).toEqual("");
  });
});

describe("getFirstParagraphFromHTML", () => {
  test("getFirstParagraphFromHTML main priority", () => {
    const inputBody = `
      <html><body>
        <p>Outside paragraph.</p>
        <main>
          <p>Main paragraph.</p>
        </main>
      </body></html>
    `;
    expect(getFirstParagraphFromHTML(inputBody)).toEqual("Main paragraph.");
  });

  test("falls back to the first p when there is no main", () => {
    const inputBody = `<html><body><p>First.</p><p>Second.</p></body></html>`;
    expect(getFirstParagraphFromHTML(inputBody)).toEqual("First.");
  });

  test("returns empty string when there is no p", () => {
    const inputBody = `<html><body><h1>Only a title</h1></body></html>`;
    expect(getFirstParagraphFromHTML(inputBody)).toEqual("");
  });

  test("falls back to the first p when main has no p", () => {
    const inputBody = `<html><body><p>Outside.</p><main><div>No p</div></main></body></html>`;
    expect(getFirstParagraphFromHTML(inputBody)).toEqual("Outside.");
  });
});

describe("getURLsFromHTML", () => {
  test("getURLsFromHTML absolute", () => {
    const inputURL = "https://crawler-test.com";
    const inputBody = `<html><body><a href="/path/one"><span>Boot.dev</span></a></body></html>`;
    expect(getURLsFromHTML(inputBody, inputURL)).toEqual([
      "https://crawler-test.com/path/one",
    ]);
  });

  test("keeps absolute URLs as they are", () => {
    const inputURL = "https://crawler-test.com";
    const inputBody = `<html><body><a href="https://other.com/page">Other</a></body></html>`;
    expect(getURLsFromHTML(inputBody, inputURL)).toEqual([
      "https://other.com/page",
    ]);
  });

  test("finds all anchor tags", () => {
    const inputURL = "https://crawler-test.com";
    const inputBody = `<html><body>
      <a href="/one">One</a>
      <a href="https://crawler-test.com/two">Two</a>
      <a>No href</a>
    </body></html>`;
    expect(getURLsFromHTML(inputBody, inputURL)).toEqual([
      "https://crawler-test.com/one",
      "https://crawler-test.com/two",
    ]);
  });

  test("returns an empty list when there are no links", () => {
    const inputBody = `<html><body><p>nothing</p></body></html>`;
    expect(getURLsFromHTML(inputBody, "https://crawler-test.com")).toEqual([]);
  });
});

describe("getImagesFromHTML", () => {
  test("getImagesFromHTML relative", () => {
    const inputURL = "https://crawler-test.com";
    const inputBody = `<html><body><img src="/logo.png" alt="Logo"></body></html>`;
    expect(getImagesFromHTML(inputBody, inputURL)).toEqual([
      "https://crawler-test.com/logo.png",
    ]);
  });

  test("keeps absolute image URLs", () => {
    const inputURL = "https://crawler-test.com";
    const inputBody = `<html><body><img src="https://cdn.com/a.jpg"></body></html>`;
    expect(getImagesFromHTML(inputBody, inputURL)).toEqual([
      "https://cdn.com/a.jpg",
    ]);
  });

  test("skips images without a src attribute", () => {
    const inputURL = "https://crawler-test.com";
    const inputBody = `<html><body><img alt="no src"><img src="/b.png"></body></html>`;
    expect(getImagesFromHTML(inputBody, inputURL)).toEqual([
      "https://crawler-test.com/b.png",
    ]);
  });
});

describe("extractPageData", () => {
  test("extractPageData basic", () => {
    const inputURL = "https://crawler-test.com";
    const inputBody = `
      <html><body>
        <h1>Test Title</h1>
        <p>This is the first paragraph.</p>
        <a href="/link1">Link 1</a>
        <img src="/image1.jpg" alt="Image 1">
      </body></html>
    `;
    expect(extractPageData(inputBody, inputURL)).toEqual({
      url: "https://crawler-test.com",
      heading: "Test Title",
      first_paragraph: "This is the first paragraph.",
      outgoing_links: ["https://crawler-test.com/link1"],
      image_urls: ["https://crawler-test.com/image1.jpg"],
    });
  });

  test("empty page gives empty fields", () => {
    const inputURL = "https://crawler-test.com/empty";
    expect(extractPageData("<html><body></body></html>", inputURL)).toEqual({
      url: "https://crawler-test.com/empty",
      heading: "",
      first_paragraph: "",
      outgoing_links: [],
      image_urls: [],
    });
  });

  test("uses main paragraph and h2 fallback", () => {
    const inputURL = "https://crawler-test.com";
    const inputBody = `<html><body><h2>Sub Title</h2><p>Out</p><main><p>In main</p></main></body></html>`;
    const data = extractPageData(inputBody, inputURL);
    expect(data.heading).toBe("Sub Title");
    expect(data.first_paragraph).toBe("In main");
  });
});
