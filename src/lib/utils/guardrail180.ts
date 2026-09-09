export type GuardrailKey180 = 'integrity' | 'safety' | 'compliance' | 'workplaceConduct'

export const GUARDRAIL_180_FIELDS: { key: GuardrailKey180; label: string; meaning: string }[] = [
  {
    key:     'integrity',
    label:   'Integrity',
    meaning: 'Honesty and accuracy in records, data and reporting; no misrepresentation.',
  },
  {
    key:     'safety',
    label:   'Safety',
    meaning: 'Following laboratory and workplace safety requirements at all times.',
  },
  {
    key:     'compliance',
    label:   'Compliance',
    meaning: 'Adhering to SOPs, accreditation and applicable regulatory requirements.',
  },
  {
    key:     'workplaceConduct',
    label:   'Workplace conduct',
    meaning: 'Respectful, professional behaviour; no harassment, no misconduct or breach of the code of conduct.',
  },
]

export const GUARDRAIL_180_EVIDENCE_NOTE =
  'Evidence: a written justification is required for every parameter before a rating is given. ' +
  'Assess the full six months (not one recent incident), do not penalise approved leave, and rate behaviour, not personality.'
