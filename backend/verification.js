'use strict';

/**
 * ZIWAN YATTRA - Evidence & Answer Verification Helper
 * Standalone, dependency-free utility. It does NOT browse the web or prove facts.
 * It checks whether an answer has usable source metadata and flags freshness gaps.
 *
 * Usage:
 * const { verifyEvidence } = require('./verification');
 * const report = verifyEvidence({ answer, sources, now: new Date() });
 */

const DEFAULTS = Object.freeze({
  maxSources: 8,
  maxAnswerLength: 20000,
  currentInfoMaxAgeDays: 30,
  requireHttps: true
});

function cleanText(value, max = 1000) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function validSourceUrl(value, requireHttps) {
  const raw = cleanText(value, 2048);
  if (!raw) return false;
  try {
    const url = new URL(raw);
    return (url.protocol === 'https:' || (!requireHttps && url.protocol === 'http:')) &&
      Boolean(url.hostname) && !['localhost', '127.0.0.1'].includes(url.hostname);
  } catch (_) {
    return false;
  }
}

function parseDate(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function verifyEvidence(input = {}, options = {}) {
  const config = { ...DEFAULTS, ...options };
  const answer = cleanText(input.answer, config.maxAnswerLength);
  const sources = Array.isArray(input.sources) ? input.sources.slice(0, config.maxSources) : [];
  const now = parseDate(input.now) || new Date();
  const asksCurrent = input.asksCurrent === true;
  const issues = [];
  const checkedSources = sources.map((item, index) => {
    const source = item && typeof item === 'object' ? item : {};
    const url = cleanText(source.url, 2048);
    const date = parseDate(source.publishedAt || source.updatedAt || source.date);
    const hasTitle = Boolean(cleanText(source.title, 180));
    const hasUrl = validSourceUrl(url, config.requireHttps);
    const ageDays = date ? Math.floor((now.getTime() - date.getTime()) / 86400000) : null;
    const futureDated = ageDays !== null && ageDays < -1;
    const stale = ageDays !== null && ageDays > config.currentInfoMaxAgeDays;
    const sourceIssues = [];
    if (!hasTitle) sourceIssues.push('missing_title');
    if (!hasUrl) sourceIssues.push('missing_or_invalid_https_url');
    if (!date) sourceIssues.push('missing_publication_or_update_date');
    if (futureDated) sourceIssues.push('future_dated_source');
    if (asksCurrent && stale) sourceIssues.push('possibly_outdated_for_current_information');
    return {
      index,
      title: cleanText(source.title, 180),
      url: hasUrl ? url : null,
      date: date ? date.toISOString() : null,
      ageDays,
      usable: hasTitle && hasUrl,
      issues: sourceIssues
    };
  });

  if (!answer) issues.push('empty_answer');
  if (!sources.length) issues.push('no_sources_provided');
  if (sources.length > config.maxSources) issues.push('source_limit_applied');
  if (checkedSources.some(s => s.issues.includes('missing_or_invalid_https_url'))) issues.push('one_or_more_sources_have_invalid_urls');
  if (asksCurrent && checkedSources.some(s => s.issues.includes('missing_publication_or_update_date'))) issues.push('current_answer_has_sources_without_dates');
  if (asksCurrent && checkedSources.some(s => s.issues.includes('possibly_outdated_for_current_information'))) issues.push('current_answer_may_use_outdated_sources');

  const usableCount = checkedSources.filter(s => s.usable).length;
  const datedCount = checkedSources.filter(s => s.date && !s.issues.includes('future_dated_source')).length;
  let status = 'needs_review';
  if (!answer || usableCount === 0) status = 'insufficient_evidence';
  else if (issues.length === 0 && checkedSources.every(s => !s.issues.length)) status = 'evidence_metadata_complete';

  return {
    status,
    isFactVerified: false,
    note: 'This report checks source metadata only. It does not open sources, validate claims, or establish that the answer is true.',
    summary: {
      sourceCount: checkedSources.length,
      usableSourceCount: usableCount,
      datedSourceCount: datedCount,
      asksCurrent
    },
    issues,
    sources: checkedSources
  };
}

module.exports = { verifyEvidence };
