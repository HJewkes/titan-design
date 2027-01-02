import {
  takesRecommendation,
  type Answer,
  type Feedback,
  type Manifest,
  type Question,
  type StoryVariant,
} from '@titan-design/review-schema'

export { storyUrl, urlParamProblems } from '@titan-design/review-schema'

export function questionScope(question: Question, manifest: Manifest): 'variant' | 'round' {
  if (question.scope) return question.scope
  if (question.kind !== 'pick-one' && question.kind !== 'pick-many') return 'round'
  const keys = new Set(manifest.variants.map((v) => v.key))
  return question.options.some((o) => keys.has(o)) ? 'variant' : 'round'
}

/** The story with one more arg set, as a scale reference renders each candidate. */
export function withArg(variant: StoryVariant, arg: string, value: string | number | boolean) {
  return { ...variant, args: { ...variant.args, [arg]: value } }
}

function revisionProblems(question: Question, answer: Answer): string[] {
  if (!answer.revisionRequested) return []
  if (question.kind !== 'pick-one')
    return [`${question.id}: only a pick-one can request a revision`]
  if (!offersBuiltInRevision(question) && question.revisionOption === undefined)
    return [`${question.id}: this question offers no revision request`]
  if (answer.pick !== undefined) return [`${question.id}: a revision request is not a pick`]
  if (!(answer.comment ?? '').trim()) return [`${question.id}: a revision request needs a comment`]
  return []
}

/** The picked option's `after`, which an answer echoes; a revision request picks nothing. */
export function pickedAfter(question: Question, answer: Answer): string | undefined {
  if (question.kind !== 'pick-one' || answer.pick === undefined) return undefined
  return question.optionDetails?.[answer.pick]?.after
}

function seenProblems(question: Question, answer: Answer): string[] {
  if (!answer.recommendationSeen) return []
  if (!takesRecommendation(question) || !question.recommendation)
    return [`${question.id}: recommendationSeen on a question with no recommendation`]
  return isAnswered(question, answer) ? [] : [`${question.id}: recommendationSeen with no answer`]
}

/** Option notes, the echoed `after` and the seen tag must agree with the question and its answer. */
function packetProblems(question: Question, answer: Answer): string[] {
  const options =
    question.kind === 'pick-one' || question.kind === 'pick-many' ? question.options : []
  return [
    ...(answer.optionNotes ?? [])
      .filter((n) => !options.includes(n.option))
      .map((n) => `${question.id}: a note on "${n.option}", which is not an option`),
    ...(answer.after !== undefined && answer.after !== pickedAfter(question, answer)
      ? [`${question.id}: after is not the picked option's`]
      : []),
    ...seenProblems(question, answer),
  ]
}

/** A blind-ab answer names its own pairs once each, by position; only the server names engines. */
function blindProblems(question: Question, answer: Answer): string[] {
  if (!answer.pairs) return []
  if (question.kind !== 'blind-ab') return [`${question.id}: only a blind-ab question has pairs`]
  const ids = new Set(question.pairs.map((p) => p.id))
  const given = answer.pairs.map((p) => p.pair)
  return [
    ...given.filter((p) => !ids.has(p)).map((p) => `${question.id}: unknown pair ${p}`),
    ...given.filter((p, i) => given.indexOf(p) !== i).map((p) => `${question.id}: pair ${p} twice`),
    ...(answer.pairs.some((p) => p.engine !== undefined)
      ? [`${question.id}: engines are revealed by the server, never sent`]
      : []),
  ]
}

function answerProblems(question: Question, given: Answer | undefined, skipped: boolean) {
  if (!given) return question.required && !skipped ? [`${question.id}: required`] : []
  const answer = normalizeAnswer(question, given)
  const problems = [
    ...revisionProblems(question, answer),
    ...packetProblems(question, answer),
    ...blindProblems(question, answer),
  ]
  if (question.kind === 'pick-one' && answer.pick !== undefined) {
    if (!question.options.includes(answer.pick)) problems.push(`${question.id}: unknown option`)
  }
  if (question.kind === 'pick-many') {
    const unknown = (answer.picks ?? []).filter((p) => !question.options.includes(p))
    if (unknown.length) problems.push(`${question.id}: unknown options ${unknown}`)
  }
  if (question.kind === 'scale' && answer.value !== undefined) {
    if (answer.value < question.min || answer.value > question.max)
      problems.push(`${question.id}: value out of range`)
  }
  if (question.required && !skipped && !isAnswered(question, answer))
    problems.push(`${question.id}: required`)
  return problems
}

/** A required pick-one gets the built-in revision option unless the author listed their own. */
export function offersBuiltInRevision(question: Question): boolean {
  return question.kind === 'pick-one' && question.required === true && !question.revisionOption
}

/**
 * The one reading of whether a pick-one answer requests a revision: the round's own
 * `revisionOption` sent as a pick means the same as the built-in request. The page, the
 * validator and the stored feedback all read answers through here.
 */
export function normalizeAnswer(question: Question, answer: Answer): Answer {
  if (question.kind !== 'pick-one' || question.revisionOption === undefined) return answer
  if (answer.pick !== question.revisionOption) return answer
  const { pick: _pick, ...rest } = answer
  return { ...rest, revisionRequested: true, ...(rest.recommendation ? { agreed: false } : {}) }
}

/** Feedback as it is stored: every answer read through `normalizeAnswer`. */
export function normalizeFeedback(feedback: Feedback, manifest: Manifest): Feedback {
  const questions = new Map(manifest.questions.map((q) => [q.id, q]))
  return {
    ...feedback,
    answers: feedback.answers.map((a) => {
      const question = questions.get(a.questionId)
      return question ? normalizeAnswer(question, a) : a
    }),
  }
}

export function isAnswered(question: Question, given: Answer): boolean {
  const answer = normalizeAnswer(question, given)
  if (question.kind === 'pick-one')
    return answer.pick !== undefined || answer.revisionRequested === true
  if (question.kind === 'pick-many') return (answer.picks ?? []).length > 0
  if (question.kind === 'scale') return answer.value !== undefined
  if (question.kind === 'blind-ab') {
    const chosen = new Set(answer.pairs?.map((p) => p.pair))
    return question.pairs.every((p) => chosen.has(p.id))
  }
  return (answer.text ?? '').trim() !== ''
}

/** A partial submit must list exactly the questions it left unanswered, in manifest order. */
function unansweredProblems(feedback: Feedback, manifest: Manifest): string[] {
  const listed = feedback.unansweredQuestionIds
  if (!listed) return []
  const answers = new Map(feedback.answers.map((a) => [a.questionId, a]))
  const actual = manifest.questions
    .filter((q) => {
      const answer = answers.get(q.id)
      return !answer || !isAnswered(q, answer)
    })
    .map((q) => q.id)
  return listed.join(',') === actual.join(',')
    ? []
    : [
        `unansweredQuestionIds lists ${listed.join(', ')}; unanswered are ${actual.join(', ') || 'none'}`,
      ]
}

/** Feedback that parses can still disagree with its manifest; list every disagreement. */
export function feedbackProblems(feedback: Feedback, manifest: Manifest): string[] {
  const answers = new Map(feedback.answers.map((a) => [a.questionId, a]))
  const skipped = new Set(feedback.unansweredQuestionIds)
  const questionIds = new Set(manifest.questions.map((q) => q.id))
  const variantKeys = feedback.variants.map((v) => v.key).join(',')
  return [
    ...(feedback.unit !== manifest.unit || feedback.round !== manifest.round
      ? ['unit or round does not match the manifest']
      : []),
    ...(variantKeys !== manifest.variants.map((v) => v.key).join(',')
      ? ['variants do not match the manifest']
      : []),
    ...feedback.answers
      .filter((a) => !questionIds.has(a.questionId))
      .map((a) => `${a.questionId}: unknown`),
    ...manifest.questions.flatMap((q) => answerProblems(q, answers.get(q.id), skipped.has(q.id))),
    ...unansweredProblems(feedback, manifest),
  ]
}
