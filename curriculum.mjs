import {WORD_PROBLEMS} from './word-problems.mjs';
import {orderExercise, fractionExercise, sequenceExercise} from './extra-math.mjs';
import {DEFAULT_ENGLISH_WORDS, MAX_ENGLISH_WORDS} from './vocabulary.mjs';
import {defaultReadingLevel, READING_LEVELS} from './reading.mjs';
const termRanges = {
  easy: {max: 20, factor: [2, 7], quotient: [2, 10]},
  medium: {max: 100, factor: [2, 12], quotient: [2, 12]},
  hard: {max: 999, factor: [12, 99], quotient: [12, 99]},
};

// Keep already-open worksheets deterministic through the rollout day.
export const ARITHMETIC_RANGE_START_DAY = '2026-12-24';
const expandedArithmeticMax = {easy:30, medium:1000, hard:10000};
const arithmeticMax = (day, level, topic) => day >= ARITHMETIC_RANGE_START_DAY && (topic === 'addition' || topic === 'subtraction')
  ? expandedArithmeticMax[level] ?? termRanges[level].max : termRanges[level].max;

export const levels = {easy:'קל', medium:'בינוני', hard:'מאתגר'};
export const MAX_QUESTIONS = 20;
const templates = {
  addition: {label:'חיבור', generate(pick, {max}) {
    const a = pick(2, max - 2), b = pick(2, max - a);
    return [a+' + '+b, a+b];
  }},
  subtraction: {label:'חיסור', generate(pick, {max}) {
    const a = pick(4, max), b = pick(2, a - 1);
    return [a+' − '+b, a-b];
  }},
  multiplication: {label:'כפל', generate(pick, {factor,secondFactor}) {
    const x = pick(...factor), y = pick(...(secondFactor ?? factor));
    return [secondFactor ? x+' × '+y : Math.min(x,y)+' × '+Math.max(x,y), x*y];
  }},
  division: {label:'חילוק ללא שארית', generate(pick, {factor, quotient}) {
    const a = pick(...factor), b = pick(...quotient);
    return [(a*b)+' ÷ '+a, b];
  }},
  missing: {label:'המספר החסר', generate(pick, {max}) {
    const a = pick(2, max - 2), b = pick(2, max - a);
    return ['□ + '+a+' = '+(a+b), b];
  }},
  word_problem: {label:'בעיות מילוליות', generate(pick, {level}) {
    const bank=WORD_PROBLEMS[level];
    return bank[pick(0,bank.length-1)];
  }},
  order_of_operations: {label:'סדר פעולות חשבון', generate(pick, {level}) {
    return orderExercise(pick,level);
  }},
  fraction_of_quantity: {label:'שברים - חלק מכמות', generate(pick, {level}) {
    return fractionExercise(pick,level);
  }},
  sequence: {label:'סדרות', generate(pick, {level}) {
    return sequenceExercise(pick,level);
  }},
};

export const topics = Object.fromEntries(Object.entries(templates).map(([key, {label}]) => [key, label]));
const defaults = {
  beginner: {count:3, level:'easy', topics:['addition','subtraction','missing']},
  advanced: {count:4, level:'medium', topics:['multiplication','division','addition','subtraction']},
};
export const defaultPlan = student => ({...defaults[student], englishCount:DEFAULT_ENGLISH_WORDS, readingLevel:defaultReadingLevel(student)});

export function validatePlan(plan) {
  if (!plan || !Number.isInteger(plan.count) || plan.count < 0 || plan.count > MAX_QUESTIONS
    || !Object.hasOwn(levels, plan.level) || !Array.isArray(plan.topics)
    || (plan.count>0 && !plan.topics.length) || plan.topics.some(topic => !Object.hasOwn(templates, topic))
    || new Set(plan.topics).size !== plan.topics.length || (plan.count>0 && plan.count < plan.topics.length)) return null;
  const englishCount = plan.englishCount ?? DEFAULT_ENGLISH_WORDS;
  if (!Number.isInteger(englishCount) || englishCount < 0 || englishCount > MAX_ENGLISH_WORDS) return null;
  const readingLevel = plan.readingLevel ?? defaultReadingLevel(plan.student);
  if (readingLevel!=='off' && !Object.hasOwn(READING_LEVELS, readingLevel)) return null;
  if (plan.count===0 && englishCount===0 && readingLevel==='off') return null;
  return {count:plan.count, level:plan.level, topics:plan.topics, englishCount, readingLevel};
}

function randomSource(parts) {
  let seed = 2166136261;
  for (const c of parts.join(':')) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
  return (min, max) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return min + Math.floor((seed / 4294967296) * (max - min + 1));
  };
}

export function exercises(student, day, version, plan) {
  const pick = randomSource([student, day, version]);
  // Keep pre-settings assignments identical until a parent actually changes a plan.
  if (!plan) {
    if (student === 'beginner') {
      if (day >= ARITHMETIC_RANGE_START_DAY) return exercises(student,day,version,defaultPlan(student));
      const a = pick(2, 8), b = pick(2, Math.min(8, 15 - a));
      const c = pick(6, 15), d = pick(2, c - 1);
      const e = pick(2, 7), f = pick(2, 7);
      return [[a + ' + ' + b, a + b], [c + ' − ' + d, c - d], ['□ + ' + e + ' = ' + (e + f), f]];
    }
    const grown = day >= ARITHMETIC_RANGE_START_DAY;
    const a = pick(grown ? 1 : 3, grown ? 100 : 10), b = pick(grown ? 1 : 3, grown ? 100 : 10), c = pick(2, 10), d = pick(2, 10);
    const e = pick(105, grown ? 500 : 499), f = pick(105, grown ? 500 : 499), g = pick(401, grown ? 1000 : 999), h = pick(101, 399);
    return [[a + ' × ' + b, a * b], [(c * d) + ' ÷ ' + d, c], [e + ' + ' + f, e + f], [g + ' − ' + h, g - h]];
  }
  const order = [...plan.topics];
  for (let i = order.length - 1; i > 0; i--) {
    const j = pick(0,i);
    [order[i], order[j]] = [order[j], order[i]];
  }
  const seen = new Set();
  // Each child has her own seed; if both receive the same plan and set
  // number, also avoid the other child's questions when the pool allows.
  // Very small pools (e.g. 20 easy fractions) may have to share some items.
  const sibling = student==='advanced' && day>=ARITHMETIC_RANGE_START_DAY
    ? new Set(exercises('beginner',day,version,plan).map(([q])=>q)) : new Set();
  // Pick a different topic whenever possible, so each selected topic appears.
  return Array.from({length:plan.count}, (_, index) => {
    const topic = order[index % order.length];
    const generator = templates[topic].generate;
    const range = {...termRanges[plan.level], level:plan.level, max:arithmeticMax(day,plan.level,topic)};
    if (day >= ARITHMETIC_RANGE_START_DAY && topic === 'multiplication') {
      if (plan.level === 'easy') range.factor = [1,12];
      if (plan.level === 'medium') range.factor = [1,100];
      if (plan.level === 'hard') {range.factor = [1,1000];range.secondFactor = [1,100];}
    }
    let exercise, fallback;
    for (let n = 0; n < 300; n++) {
      exercise = generator(pick, range);
      if (seen.has(exercise[0])) continue;
      fallback ??= exercise;
      if (!sibling.has(exercise[0])) { fallback=exercise; break; }
    }
    exercise=fallback??exercise;
    seen.add(exercise[0]);
    return exercise;
  });
}
