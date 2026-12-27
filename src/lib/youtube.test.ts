import assert from "node:assert/strict";
import { test } from "node:test";
import { decodeTitle, parseLink } from "./youtube.ts";

const ID = "dQw4w9WgXcQ";

test("reads the video from every kind of YouTube link", () => {
  for (const link of [
    `https://www.youtube.com/watch?v=${ID}`,
    `https://www.youtube.com/watch?list=RD1&v=${ID}&t=30s`,
    `https://music.youtube.com/watch?v=${ID}&si=abc`,
    `http://m.youtube.com/watch?v=${ID}`,
    `youtube.com/watch?v=${ID}`,
    `  https://youtu.be/${ID}?si=abc  `,
    `youtu.be/${ID}`,
    `https://www.youtube.com/shorts/${ID}`,
    `https://www.youtube-nocookie.com/embed/${ID}`,
  ]) {
    assert.deepEqual(parseLink(link), { videoId: ID }, link);
  }
});

test("other links are links, but not songs", () => {
  for (const link of [
    "https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC",
    `https://youtube.com.evil.test/watch?v=${ID}`,
    `https://evil.test/youtu.be/${ID}`,
    "https://www.youtube.com/@artist",
    "https://www.youtube.com/playlist?list=PL123",
    `https://youtu.be/${ID}"onload=`,
    "https://",
  ]) {
    assert.deepEqual(parseLink(link), { videoId: null }, link);
  }
});

test("anything else is a search", () => {
  for (const words of ["", "SZA Snooze", "Kendrick123", "will.i.am", "AC/DC", "https is a song"]) {
    assert.equal(parseLink(words), null, words);
  }
});

test("titles come out as plain text, decoded once", () => {
  assert.equal(decodeTitle("Rock &amp; Roll &#39;n &quot;Soul&quot;"), `Rock & Roll 'n "Soul"`);
  assert.equal(decodeTitle("&amp;lt;b&amp;gt;"), "&lt;b&gt;");
});
