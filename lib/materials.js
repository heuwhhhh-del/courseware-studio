// Material types the app can make, mapped to Track 2 templates and Track 3 document types.
export const MATERIALS = {
  lesson_plan: {
    label: 'Lesson plan for the day (teacher)',
    template: 'Draaiboek',
    docType: 'Lesson plan',
    format: 'markdown',
    brief: 'A minute-by-minute lesson plan for the whole 240-minute day, for the instructor. Follow the week schedule exactly. Per block: time, activity, what the instructor does, what students do, materials, safety points. End with the homework (max 30 minutes) and a short check of the week goals.',
  },
  information_sheet: {
    label: 'Information sheet',
    template: 'A',
    docType: 'Information sheet',
    format: 'markdown',
    brief: 'Track 3 Document Type 1. Max one A4 page per topic. Order: title, one-sentence learning objective, central picture (VERIFIED_ASSET or AI_IMAGE placeholder) with caption, short action steps, optional TIP box, SAFETY box only when safety-critical.',
  },
  worked_example: {
    label: 'Worked example (Template A)',
    template: 'A',
    docType: 'Practical assignment',
    format: 'markdown',
    brief: 'Track 2 Template A. Task title, one measurable objective, hardware and PPE list, pre-flight safety check, numbered steps where every action has its own visible check ("Check: ..."), standard shutdown and cleanup.',
  },
  practical_assignment: {
    label: 'Practical assignment',
    template: 'A/B',
    docType: 'Practical assignment',
    format: 'markdown',
    brief: 'Track 3 Document Type 2. Title with duration in minutes, metadata block (objective, materials, PPE), 1-2 sentence intro, main steps each with a writing field "Write: ____" (Dutch: "Noteer: ____"), and a checkpoint table (Achieved / Partly / Not achieved).',
  },
  case_study: {
    label: 'Practical case study (Template B)',
    template: 'B',
    docType: 'Case study',
    format: 'markdown',
    brief: 'Track 2 Template B. Realistic SME scenario, task brief from a client or production manager, hard specifications (dimensions, mass, tolerances, target cycle time), mandatory preparation (work plan, program logic or movement track) before touching the robot, open execution, quality validation against the client requirements.',
  },
  troubleshooting: {
    label: 'Troubleshooting challenge (Template C)',
    template: 'C',
    docType: 'Troubleshooting',
    format: 'markdown',
    brief: 'Track 2 Template C. Factual symptom description without giving the solution, diagnostic sources (fault log, I/O monitor, schematic), then the four-stage cycle: hypothesis, measurements/log data, recovery action, prevention reflection. The instructor section names the planted fault and how to set it up.',
  },
  rubric: {
    label: 'Sign-off sheet / rubric (Template D)',
    template: 'D',
    docType: 'Assessment form',
    format: 'markdown',
    brief: 'Track 2 Template D. Safety knock-out criteria at the top, then a 3-point matrix (1 insufficient, 2 sufficient NLQF 3, 3 excellent NLQF 4) for the competencies of this week, then feedback space and sign-off.',
  },
  practice_exam: {
    label: 'Practice exam',
    template: 'C',
    docType: 'Test',
    format: 'markdown',
    brief: 'Track 3 Document Type 3. Cover block (name, student number, date, examiner, time, points). Short version of the real exam: 10 theory questions across the six domains, one find-the-error task, one mini case. Points on the right of every question. Answer key only in the instructor section.',
  },
  exam_theory: {
    label: 'Exam part 1: theory (30 min)',
    template: 'C',
    docType: 'Exam',
    format: 'markdown',
    brief: 'Track 2 Exam Component 1 in Track 3 Document Type 3 layout. Cover block, questions spread across all six knowledge domains, points shown per question, multiple choice with plausible wrong answers based on real student mistakes, plus a few short open questions. Answer key in the instructor section.',
  },
  exam_troubleshooting: {
    label: 'Exam part 2: find the fault (30 min)',
    template: 'C',
    docType: 'Exam',
    format: 'markdown',
    brief: 'Track 2 Exam Component 2. Pick faults from the four fault classes. Student sheet: symptom and task only. Instructor section: exact fault to plant, expected Level 3 vs Level 4 approach, scoring.',
  },
  exam_case: {
    label: 'Exam part 3: practical case (180 min)',
    template: 'B/D',
    docType: 'Exam',
    format: 'markdown',
    brief: 'Track 2 Exam Component 3. Use one of the seven case profiles (pick the one the user names, else profile 1). Industrial brief with specs, hardware and constraints, mandatory preparation check, final demonstration of a continuous cycle, oral explanation. Instructor section: knock-out criteria and the four-competency rubric with the Level 3/4 pass rules.',
  },
  quiz: {
    label: 'Self-marking quiz (digital)',
    template: 'Quiz',
    docType: 'Quiz',
    format: 'quiz',
    brief: 'A short self-marking check of this week for students: multiple choice, true/false and put-in-order questions with feedback per answer. Used in the digital notebook and as a printable quiz with answer key.',
  },
  slides: {
    label: 'Presentation (PowerPoint)',
    template: 'Slides',
    docType: 'Presentation',
    format: 'slides',
    brief: 'Slides for the theory blocks of this week. 8-14 slides. One idea per slide, max 5 short bullets, speaker notes for the instructor. Use visuals: VERIFIED_ASSET for real robot, screens and safety parts; AI_IMAGE only for concept diagrams.',
  },
};

export function listMaterials() {
  return Object.entries(MATERIALS).map(([id, m]) => ({ id, label: m.label, format: m.format }));
}
