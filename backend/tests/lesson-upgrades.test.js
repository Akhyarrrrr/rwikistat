const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { needsLessonUpgrade } = require('../seed/lesson-upgrades');

test('only original seeded lesson source can be upgraded; user edits and nonseed data survive', () => {
  const source = fs.readFileSync(path.join(__dirname,'../data/code/codeSample7.R'),'utf8').replace(/\r\n/g,'\n');
  const original = source.replace('sigma <- if (is.null(input$sigma) || length(input$sigma) == 0 || is.na(input$sigma)) NULL else input$sigma','sigma <- ifelse(is.na(input$sigma), NULL, input$sigma)');
  assert.equal(needsLessonUpgrade(7,{ seedVersion:1,codeSampel:original }),true);
  assert.equal(needsLessonUpgrade(7,{ seedVersion:1,codeSampel:original.replace(/\n/g,'\r\n') }),true);
  assert.equal(needsLessonUpgrade(7,{ seedVersion:1,codeSampel:original+'\n# user edit' }),false);
  assert.equal(needsLessonUpgrade(7,{ codeSampel:original }),false);
  assert.equal(needsLessonUpgrade(7,{ seedVersion:2,codeSampel:original }),false);
  assert.equal(needsLessonUpgrade(7,{ seedVersion:1,codeSampel:source }),false);
  assert.equal(needsLessonUpgrade(6,{ seedVersion:1,codeSampel:original }),false);
});
