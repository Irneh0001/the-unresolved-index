import test from "node:test";
import assert from "node:assert/strict";
import { researchTopics } from "../data/research/topics.js";
import { sourceRegistry } from "../data/research/source_registry.js";

test("every research topic has a discoverable source feed", () => {
  const byTopic = new Map();
  for (const source of sourceRegistry) {
    if (!source.topic_id) continue;
    if (!byTopic.has(source.topic_id)) byTopic.set(source.topic_id, []);
    byTopic.get(source.topic_id).push(source);
  }

  const missing = researchTopics
    .filter(topic => !byTopic.get(topic.id)?.some(source => source.enabled && source.feed_url))
    .map(topic => topic.id);

  assert.deepEqual(missing, []);
});

test("source feeds are unique and do not use the retired FTC feed endpoints", () => {
  const feeds = sourceRegistry.filter(source => source.feed_url).map(source => source.feed_url);
  assert.equal(new Set(feeds).size, feeds.length, "duplicate feed URLs should be intentional and reviewed");
  assert.equal(feeds.some(feed => feed.includes("ftc.gov/feeds/")), false);
});
