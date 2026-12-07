// stripBuilt() must drop every JSON-LD type Markstage's <Head> builds, keep the rest, and say '' when nothing is left,
// so a converted page never carries a second copy of what Markstage builds (lesson 23).
import test from 'node:test';
import assert from 'node:assert/strict';
import { stripBuilt, BUILT_BY_MARKSTAGE } from '../migration/lib/jsonld.mjs';

const graph = (...nodes) => JSON.stringify({ '@context': 'https://schema.org', '@graph': nodes });

test('the built list names what Head makes: organization, site, page, breadcrumbs, FAQ and video', () => {
  for (const t of ['Organization', 'WebSite', 'WebPage', 'BreadcrumbList', 'FAQPage', 'VideoObject']) assert.ok(BUILT_BY_MARKSTAGE.includes(t), t);
});

test('a graph keeps only the types Markstage does not build', () => {
  const out = JSON.parse(stripBuilt(graph(
    { '@type': 'Organization', name: 'Example Co' },
    { '@type': 'WebPage' }, { '@type': 'BreadcrumbList' }, { '@type': 'FAQPage' },
    { '@type': 'Person', name: 'A. Writer' },
  )));
  assert.deepEqual(out['@graph'], [{ '@type': 'Person', name: 'A. Writer' }]);
});

test('a node with a list of types is dropped when any of them is built', () => {
  const out = JSON.parse(stripBuilt(graph({ '@type': ['WebPage', 'FAQPage'] }, { '@type': ['Product'] })));
  assert.deepEqual(out['@graph'], [{ '@type': ['Product'] }]);
});

test('nothing left gives an empty string, and a lone built node too', () => {
  assert.equal(stripBuilt(graph({ '@type': 'FAQPage' }, { '@type': 'Organization' })), '');
  assert.equal(stripBuilt(JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage' })), '');
});

test('a lone node that is not built is kept as it is, and a <script> wrapper is removed', () => {
  const raw = `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'LocalBusiness', name: 'Branch' })}</script>`;
  assert.equal(JSON.parse(stripBuilt(raw))['@type'], 'LocalBusiness');
});

test('text that is not JSON throws, so a broken block is not quietly dropped', () => {
  assert.throws(() => stripBuilt('{ not json'));
});
